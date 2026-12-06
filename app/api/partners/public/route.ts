import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { partnerSettings } from "@/lib/db/schema";
import {
  extractViewerCountryCode,
  PARTNER_CATALOG,
  PARTNER_KEYS,
  type PartnerKey,
} from "@/lib/partners/affiliate";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const viewerCountry = extractViewerCountryCode(request.headers);

  try {
    const rows = await db
      .select({
        partnerKey: partnerSettings.partnerKey,
        isEnabled: partnerSettings.isEnabled,
        cashbackEnabled: partnerSettings.cashbackEnabled,
      })
      .from(partnerSettings);

    if (rows.length > 0) {
      const enabledPartners = rows
        .filter((r) => r.isEnabled && (PARTNER_KEYS as readonly string[]).includes(r.partnerKey))
        .map((r) => r.partnerKey as PartnerKey);

      const cashbackPartners = rows
        .filter(
          (r) =>
            r.isEnabled &&
            r.cashbackEnabled &&
            (PARTNER_KEYS as readonly string[]).includes(r.partnerKey)
        )
        .map((r) => r.partnerKey as PartnerKey);

      return NextResponse.json(
        { enabledPartners, cashbackPartners, viewerCountry },
        {
          headers: {
            "Cache-Control": "private, max-age=60",
          },
        }
      );
    }
  } catch {
    // DB tablosu yoksa güvenli varsayılanlar
  }

  const defaults = PARTNER_KEYS.filter((k) => PARTNER_CATALOG[k].defaultEnabled);
  const defaultCashback = PARTNER_KEYS.filter(
    (k) => PARTNER_CATALOG[k].defaultEnabled && PARTNER_CATALOG[k].defaultCashbackEnabled
  );
  return NextResponse.json(
    { enabledPartners: defaults, cashbackPartners: defaultCashback, viewerCountry },
    {
      headers: {
        "Cache-Control": "private, max-age=60",
      },
    }
  );
}

