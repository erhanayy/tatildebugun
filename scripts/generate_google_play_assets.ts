import fs from "fs";
import path from "path";
import sharp from "sharp";

const OUT_DIR = path.resolve(process.cwd(), "store/google-play");
fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. 512x512 Google Play Hi-Res App Icon (non-transparent PNG, exact Google Play spec)
const icon512Svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#06b6d4" />
      <stop offset="55%" stop-color="#0ea5e9" />
      <stop offset="100%" stop-color="#2563eb" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)" />
  <g transform="translate(86, 86) scale(14.1667)" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4" />
    <path d="M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3" />
    <path d="M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35" />
    <path d="M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14" />
  </g>
</svg>`;

// 2. 1024x500 Google Play Feature Graphic (Banner)
const featureGraphicSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 500" width="1024" height="500">
  <defs>
    <linearGradient id="canvasBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#020617" />
      <stop offset="50%" stop-color="#0b1730" />
      <stop offset="100%" stop-color="#082f49" />
    </linearGradient>
    <radialGradient id="cyanGlow" cx="22%" cy="50%" r="45%">
      <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#020617" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="blueGlow" cx="82%" cy="30%" r="40%">
      <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.24" />
      <stop offset="100%" stop-color="#020617" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="logoGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#06b6d4" />
      <stop offset="100%" stop-color="#2563eb" />
    </linearGradient>
    <linearGradient id="routeLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#06b6d4" />
      <stop offset="50%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#10b981" />
    </linearGradient>
  </defs>

  <rect width="1024" height="500" fill="url(#canvasBg)" />
  <rect width="1024" height="500" fill="url(#cyanGlow)" />
  <rect width="1024" height="500" fill="url(#blueGlow)" />

  <!-- Subtle World Grid / Route Arcs -->
  <g opacity="0.22" stroke="#38bdf8" stroke-width="1" fill="none">
    <circle cx="770" cy="250" r="190" stroke-dasharray="6 8" />
    <circle cx="770" cy="250" r="130" stroke-dasharray="4 6" />
    <ellipse cx="770" cy="250" rx="190" ry="70" />
    <ellipse cx="770" cy="250" rx="80" ry="190" />
  </g>

  <!-- Stylized Travel Route Curve & Pins -->
  <path d="M 615 320 Q 705 160 795 230 T 935 165" fill="none" stroke="url(#routeLine)" stroke-width="4" stroke-dasharray="10 8" stroke-linecap="round" />
  <circle cx="615" cy="320" r="10" fill="#06b6d4" stroke="#ffffff" stroke-width="3" />
  <circle cx="795" cy="230" r="11" fill="#3b82f6" stroke="#ffffff" stroke-width="3" />
  <circle cx="935" cy="165" r="11" fill="#10b981" stroke="#ffffff" stroke-width="3" />

  <!-- Left Brand Emblem -->
  <rect x="76" y="128" width="112" height="112" rx="28" fill="url(#logoGrad)" />
  <g transform="translate(96, 148) scale(3)" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4" />
    <path d="M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3" />
    <path d="M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35" />
    <path d="M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14" />
  </g>

  <!-- Brand Wordmark & Tagline -->
  <text x="212" y="198" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="68" font-weight="900" fill="#ffffff" letter-spacing="-2">All<tspan fill="#22d3ee">TripX</tspan></text>
  <text x="214" y="234" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="22" font-weight="600" fill="#94a3b8">Global Travel Map &amp; Route Radar</text>

  <!-- Feature Pills -->
  <g font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="16" font-weight="700">
    <rect x="76" y="286" width="175" height="44" rx="14" fill="#0f172a" stroke="#06b6d4" stroke-opacity="0.5" stroke-width="1.5" />
    <text x="163" y="314" text-anchor="middle" fill="#67e8f9">213+ Countries</text>

    <rect x="267" y="286" width="180" height="44" rx="14" fill="#0f172a" stroke="#10b981" stroke-opacity="0.5" stroke-width="1.5" />
    <text x="357" y="314" text-anchor="middle" fill="#6ee7b7">Live GPS Check-in</text>

    <rect x="76" y="346" width="175" height="44" rx="14" fill="#0f172a" stroke="#a855f7" stroke-opacity="0.5" stroke-width="1.5" />
    <text x="163" y="374" text-anchor="middle" fill="#d8b4fe">Route Radar</text>

    <rect x="267" y="346" width="180" height="44" rx="14" fill="#0f172a" stroke="#f59e0b" stroke-opacity="0.5" stroke-width="1.5" />
    <text x="357" y="374" text-anchor="middle" fill="#fcd34d">Traveler Passport</text>
  </g>
</svg>`;

async function main() {
  await sharp(Buffer.from(icon512Svg))
    .flatten({ background: "#06b6d4" })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT_DIR, "app-icon-512x512.png"));

  await sharp(Buffer.from(featureGraphicSvg))
    .flatten({ background: "#020617" })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT_DIR, "feature-graphic-1024x500.png"));

  console.log("✅ Google Play assets generated in store/google-play/:");
  console.log("   - app-icon-512x512.png (512x512)");
  console.log("   - feature-graphic-1024x500.png (1024x500)");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

