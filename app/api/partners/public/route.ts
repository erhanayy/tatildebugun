import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { partnerSettings } from "@/lib/db/schema";
import { PARTNER_CATALOG, PARTNER_KEYS, type PartnerKey } from "@/lib/partners/affiliate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db
      .select({
        partnerKey: partnerSettings.partnerKey,
        isEnabled: partnerSettings.isEnabled,
      })
      .from(partnerSettings);

    if (rows.length > 0) {
      const enabledPartners = rows
        .filter((r) => r.isEnabled && (PARTNER_KEYS as readonly string[]).includes(r.partnerKey))
        .map((r) => r.partnerKey as PartnerKey);

      return NextResponse.json(
        { enabledPartners },
        {
          headers: {
            "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
          },
        }
      );
    }
  } catch {
    // DB tablosu yoksa güvenli varsayılanlar
  }

  const defaults = PARTNER_KEYS.filter((k) => PARTNER_CATALOG[k].defaultEnabled);
  return NextResponse.json({ enabledPartners: defaults });
}

