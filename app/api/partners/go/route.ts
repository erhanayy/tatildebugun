import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { affiliateClicks, partnerSettings } from "@/lib/db/schema";
import {
  affiliateQuerySchema,
  buildPartnerTargetUrl,
  isAllowedPartnerUrl,
  PARTNER_CATALOG,
} from "@/lib/partners/affiliate";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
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
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Geçersiz partner yönlendirme parametreleri" },
      { status: 400 }
    );
  }

  const query = parsed.data;

  // 1. Partner ayarını DB'den oku (tablo yoksa veya satır yoksa katalog varsayılanına düş)
  let isEnabled = PARTNER_CATALOG[query.partner].defaultEnabled;
  let affiliateId = "";
  let customBaseUrl = "";

  try {
    const [row] = await db
      .select()
      .from(partnerSettings)
      .where(eq(partnerSettings.partnerKey, query.partner))
      .limit(1);

    if (row) {
      isEnabled = row.isEnabled;
      affiliateId = row.affiliateId;
      customBaseUrl = row.customBaseUrl;
    }
  } catch (err) {
    console.warn("[partners/go] partner_settings okuma uyarısı:", err instanceof Error ? err.message : "unknown");
  }

  if (!isEnabled && query.placement !== "admin_test") {
    return NextResponse.redirect(new URL("/dashboard", request.url), { status: 302 });
  }

  const targetUrl = buildPartnerTargetUrl(query, { affiliateId, customBaseUrl });

  if (!isAllowedPartnerUrl(targetUrl)) {
    return NextResponse.json(
      { error: "Hedef alan adı güvenlik politikasına uygun değil" },
      { status: 400 }
    );
  }

  // 2. Tıklama kaydı (Sıfır PII: yalnızca opsiyonel userId + partner + şehir/mekan)
  try {
    const session = await auth();
    const userId = session?.user?.id || null;

    await db.insert(affiliateClicks).values({
      userId,
      partnerKey: query.partner,
      placement: query.placement,
      countryCode: query.country || null,
      cityName: query.city || null,
      placeName: query.place || null,
      locale: query.locale,
    });
  } catch (err) {
    // Tıklama kaydı başarısız olsa bile kullanıcı yönlendirmesini engelleme
    console.warn("[partners/go] tıklama kayıt uyarısı:", err instanceof Error ? err.message : "unknown");
  }

  const res = NextResponse.redirect(targetUrl, { status: 302 });
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

