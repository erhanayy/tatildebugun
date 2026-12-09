import { NextRequest, NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { affiliateClicks, partnerSettings } from "@/lib/db/schema";
import {
  affiliateQuerySchema,
  appendSubIdToPartnerUrl,
  buildPartnerTargetUrl,
  extractViewerCountryCode,
  isAllowedPartnerUrl,
  isBotUserAgent,
  isTurkishAcceptLanguage,
  PARTNER_CATALOG,
  resolveSmartEsimPartner,
  type PartnerKey,
} from "@/lib/partners/affiliate";
import { generateClickSubId } from "@/lib/rewards/wallet";

export const dynamic = "force-dynamic";

export async function HEAD() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export async function GET(request: NextRequest) {
  // 0. Bot / Crawler / Prefetch Kalkanı:
  // Arama motoru ve scraper botlarının partner ID'lerimize sahte tıklama üretmesini kesin olarak engelle.
  const ua = request.headers.get("user-agent");
  const purpose = (
    request.headers.get("sec-purpose") ||
    request.headers.get("purpose") ||
    ""
  ).toLowerCase();
  if (isBotUserAgent(ua) || purpose.includes("prefetch") || purpose.includes("prerender")) {
    return NextResponse.json(
      { error: "Automated crawler or prefetch requests are not redirected" },
      {
        status: 403,
        headers: {
          "X-Robots-Tag": "noindex, nofollow",
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  }

  const sp = request.nextUrl.searchParams;
  const parsed = affiliateQuerySchema.safeParse({
    partner: sp.get("partner") ?? undefined,
    placement: sp.get("placement") ?? undefined,
    country: sp.get("country") || undefined,
    city: sp.get("city") || undefined,
    place: sp.get("place") || undefined,
    checkin: sp.get("checkin") || undefined,
    checkout: sp.get("checkout") || undefined,
    locale: sp.get("locale") || undefined,
    tz: sp.get("tz") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Geçersiz partner yönlendirme parametreleri" },
      { status: 400 }
    );
  }

  const query = parsed.data;
  const viewerCountry = extractViewerCountryCode(request.headers);
  let effectivePartner: PartnerKey = query.partner;

  // 1. Partner ayarını DB'den oku (eSIM için TR -> Yesim, yurtdışı -> Airalo akıllı yönlendirmesi)
  let isEnabled = PARTNER_CATALOG[effectivePartner].defaultEnabled;
  let cashbackEnabled = PARTNER_CATALOG[effectivePartner].defaultCashbackEnabled;
  let affiliateId = "";
  let customBaseUrl = "";

  try {
    const isEsimSmartRoute =
      (query.partner === "airalo" || query.partner === "yesim") &&
      query.placement !== "admin_test";

    if (isEsimSmartRoute) {
      const esimRows = await db
        .select()
        .from(partnerSettings)
        .where(inArray(partnerSettings.partnerKey, ["yesim", "airalo"]));

      const rowMap = new Map(esimRows.map((r) => [r.partnerKey, r]));
      const enabledEsimKeys: PartnerKey[] = [];
      for (const key of ["yesim", "airalo"] as const) {
        const row = rowMap.get(key);
        const active = row ? row.isEnabled : PARTNER_CATALOG[key].defaultEnabled;
        if (active) enabledEsimKeys.push(key);
      }

      const resolved = resolveSmartEsimPartner({
        enabledPartners: enabledEsimKeys,
        viewerCountry,
        timeZone: query.tz,
        acceptLanguageTr: isTurkishAcceptLanguage(request.headers),
        locale: query.locale,
      });

      if (!resolved) {
        isEnabled = false;
        cashbackEnabled = false;
      } else {
        effectivePartner = resolved;
        const chosen = rowMap.get(effectivePartner);
        isEnabled = chosen ? chosen.isEnabled : PARTNER_CATALOG[effectivePartner].defaultEnabled;
        cashbackEnabled = chosen
          ? chosen.cashbackEnabled
          : PARTNER_CATALOG[effectivePartner].defaultCashbackEnabled;
        affiliateId = chosen?.affiliateId || "";
        customBaseUrl = chosen?.customBaseUrl || "";
      }
    } else {
      const [row] = await db
        .select()
        .from(partnerSettings)
        .where(eq(partnerSettings.partnerKey, effectivePartner))
        .limit(1);

      if (row) {
        isEnabled = row.isEnabled;
        cashbackEnabled = row.cashbackEnabled;
        affiliateId = row.affiliateId;
        customBaseUrl = row.customBaseUrl;
      }
    }
  } catch (err) {
    console.warn("[partners/go] partner_settings okuma uyarısı:", err instanceof Error ? err.message : "unknown");
  }

  if (!isEnabled && query.placement !== "admin_test") {
    return NextResponse.redirect(new URL("/dashboard", request.url), { status: 302 });
  }

  let targetUrl = buildPartnerTargetUrl(
    { ...query, partner: effectivePartner },
    { affiliateId, customBaseUrl }
  );

  if (!isAllowedPartnerUrl(targetUrl)) {
    return NextResponse.json(
      { error: "Hedef alan adı güvenlik politikasına uygun değil" },
      { status: 400 }
    );
  }

  // 2. Oturum & Sıfır-PII sub_id üretimi (yalnızca giriş yapmış kullanıcı + cashback açık 5 partner)
  let userId: string | null = null;
  let subId: string | null = null;
  try {
    const session = await auth();
    userId = session?.user?.id || null;

    if (userId && cashbackEnabled && query.placement !== "admin_test") {
      const candidateSubId = generateClickSubId();
      const withSubId = appendSubIdToPartnerUrl(targetUrl, candidateSubId);
      if (withSubId !== targetUrl && isAllowedPartnerUrl(withSubId)) {
        targetUrl = withSubId;
        subId = candidateSubId;
      }
    }

    await db.insert(affiliateClicks).values({
      userId,
      partnerKey: effectivePartner,
      placement: query.placement,
      countryCode: query.country || null,
      cityName: query.city || null,
      placeName: query.place || null,
      locale: query.locale,
      subId,
    });
  } catch (err) {
    // Tıklama kaydı başarısız olsa bile kullanıcı yönlendirmesini engelleme
    console.warn("[partners/go] tıklama kayıt uyarısı:", err instanceof Error ? err.message : "unknown");
  }

  const res = NextResponse.redirect(targetUrl, { status: 302 });
  res.headers.set("Cache-Control", "no-store, max-age=0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

