import { ImageResponse } from "next/og";
import { getPublicTravelerProfile } from "@/lib/seo/public-profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "AllTripX Public Traveler Map Card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

interface OgProps {
  params: Promise<{ username: string }>;
}

export default async function TravelerOpenGraphImage({ params }: OgProps) {
  const { username } = await params;
  const profile = await getPublicTravelerProfile(username);

  const displayName = profile?.displayName || "AllTripX Explorer";
  const handle = profile?.username ? `@${profile.username}` : "";
  const countriesCount = profile?.countriesCount ?? 0;
  const citiesCount = profile?.citiesCount ?? 0;
  const worldPct = profile?.worldPercentage ?? 0;
  const score = profile?.travelerScore ?? 0;
  const stars = profile?.stars ?? 0;
  const topCountries = (profile?.countries || []).slice(0, 5);
  const displayUrl = profile?.username ? `alltripx.com/u/@${profile.username}` : "alltripx.com";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 60px",
          background: "linear-gradient(135deg, #020617 0%, #0b152a 55%, #042f2e 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
          border: "2px solid rgba(34, 211, 238, 0.25)",
        }}
      >
        {/* Üst Rozetler */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(6, 182, 212, 0.14)",
              border: "1.5px solid rgba(34, 211, 238, 0.45)",
              color: "#67e8f9",
              fontSize: "19px",
              fontWeight: 800,
            }}
          >
            ALLTRIPX · PUBLIC TRAVELER MAP
          </div>
          <div style={{ display: "flex", gap: "12px" }}>
            <div
              style={{
                display: "flex",
                padding: "10px 18px",
                borderRadius: "999px",
                background: "rgba(245, 158, 11, 0.16)",
                border: "1.5px solid rgba(251, 191, 36, 0.45)",
                color: "#fcd34d",
                fontSize: "18px",
                fontWeight: 800,
              }}
            >
              {stars > 0 ? `${stars} ★ Explorer` : "★ Explorer"}
            </div>
            <div
              style={{
                display: "flex",
                padding: "10px 18px",
                borderRadius: "999px",
                background: "rgba(16, 185, 129, 0.16)",
                border: "1.5px solid rgba(52, 211, 153, 0.4)",
                color: "#6ee7b7",
                fontSize: "18px",
                fontWeight: 800,
              }}
            >
              {worldPct}% of World
            </div>
          </div>
        </div>

        {/* Gezgin Adı */}
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div style={{ fontSize: "58px", fontWeight: 900, color: "#ffffff", lineHeight: 1.05 }}>
            {displayName}
          </div>
          {handle && (
            <div style={{ fontSize: "24px", fontWeight: 700, color: "#94a3b8" }}>{handle}</div>
          )}
        </div>

        {/* 4 KPI Kutusu */}
        <div style={{ display: "flex", gap: "20px" }}>
          {[
            { label: "COUNTRIES", value: String(countriesCount), color: "#22d3ee" },
            { label: "CITIES", value: String(citiesCount), color: "#34d399" },
            { label: "WORLD", value: `${worldPct}%`, color: "#a78bfa" },
            { label: "SCORE", value: score.toLocaleString("en-US"), color: "#fbbf24" },
          ].map((k) => (
            <div
              key={k.label}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "22px 16px",
                borderRadius: "24px",
                background: "rgba(15, 23, 42, 0.85)",
                border: "1.5px solid rgba(71, 85, 105, 0.8)",
                gap: "8px",
              }}
            >
              <div style={{ fontSize: "48px", fontWeight: 900, color: k.color, lineHeight: 1 }}>
                {k.value}
              </div>
              <div style={{ fontSize: "15px", fontWeight: 800, color: "#cbd5e1" }}>{k.label}</div>
            </div>
          ))}
        </div>

        {/* Alt Ülkeler & Tıklanabilir Link Bandı */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {topCountries.map((c) => (
              <div
                key={c.countryCode}
                style={{
                  display: "flex",
                  padding: "8px 16px",
                  borderRadius: "999px",
                  background: "rgba(15, 23, 42, 0.9)",
                  border: "1px solid rgba(71, 85, 105, 0.8)",
                  color: "#e2e8f0",
                  fontSize: "17px",
                  fontWeight: 700,
                }}
              >
                {c.countryNameEn || c.countryNameTr}
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              padding: "14px 28px",
              borderRadius: "999px",
              background: "linear-gradient(90deg, #22d3ee 0%, #34d399 100%)",
              color: "#020617",
              fontSize: "22px",
              fontWeight: 900,
              whiteSpace: "nowrap",
            }}
          >
            {displayUrl}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
