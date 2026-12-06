import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { syncTravelpayoutsRewards } from "@/lib/rewards/travelpayouts-sync";

export const dynamic = "force-dynamic";

function isValidCronSecret(request: NextRequest): boolean {
  const expected = process.env.REWARD_SYNC_CRON_SECRET?.trim() || "";
  if (!expected) return false;

  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerSecret = request.headers.get("x-cron-secret")?.trim() || "";
  const candidate = bearer || headerSecret;

  if (!candidate || candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(expected));
}

export async function POST(request: NextRequest) {
  if (!isValidCronSecret(request)) {
    return NextResponse.json({ error: "Yetkisiz cron isteği" }, { status: 401 });
  }

  try {
    const result = await syncTravelpayoutsRewards("cron");
    return NextResponse.json(result, { status: result.success ? 200 : 500 });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Travelpayouts senkronizasyon hatası",
      },
      { status: 500 }
    );
  }
}

