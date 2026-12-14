import { ImageResponse } from "next/og";

export const alt = "AllTripX — Map Your World, Free City Guides & Traveler Passport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 68px",
          background: "linear-gradient(135deg, #020617 0%, #0b152a 55%, #042f2e 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
          border: "2px solid rgba(34, 211, 238, 0.25)",
        }}
      >
        {/* Üst Rozet */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(6, 182, 212, 0.14)",
              border: "1.5px solid rgba(34, 211, 238, 0.45)",
              color: "#67e8f9",
              fontSize: "20px",
              fontWeight: 800,
              letterSpacing: "1px",
            }}
          >
            <span>ALLTRIPX · INTERACTIVE TRAVEL MAP</span>
          </div>
          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: "999px",
              background: "rgba(16, 185, 129, 0.14)",
              border: "1.5px solid rgba(52, 211, 153, 0.4)",
              color: "#6ee7b7",
              fontSize: "18px",
              fontWeight: 800,
            }}
          >
            169+ Cities · 5,100+ Landmarks
          </div>
        </div>

        {/* Orta Başlık */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 900,
              lineHeight: 1.08,
              color: "#ffffff",
              letterSpacing: "-1.5px",
            }}
          >
            Map Your World. Explore & Compete.
          </div>
          <div style={{ fontSize: "27px", fontWeight: 600, color: "#94a3b8", lineHeight: 1.35 }}>
            Interactive world travel map, free city & museum guides, live GPS check-ins and shareable traveler passports.
          </div>
        </div>

        {/* Alt Bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "14px" }}>
            {[
              { label: "Check-in +100 P", color: "#34d399" },
              { label: "Smart Routes", color: "#38bdf8" },
              { label: "Explorer League", color: "#fbbf24" },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  padding: "10px 18px",
                  borderRadius: "14px",
                  background: "rgba(15, 23, 42, 0.85)",
                  border: "1px solid rgba(71, 85, 105, 0.8)",
                  color: item.color,
                  fontSize: "19px",
                  fontWeight: 800,
                }}
              >
                {item.label}
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              padding: "14px 32px",
              borderRadius: "999px",
              background: "linear-gradient(90deg, #22d3ee 0%, #34d399 100%)",
              color: "#020617",
              fontSize: "24px",
              fontWeight: 900,
            }}
          >
            alltripx.com
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
