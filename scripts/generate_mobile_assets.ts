import fs from "fs";
import path from "path";
import sharp from "sharp";

const ASSETS_DIR = path.resolve(process.cwd(), "assets");
fs.mkdirSync(ASSETS_DIR, { recursive: true });

// 1. 1024x1024 Full-bleed App Icon (NO rounded corners — Apple/Google apply masks automatically)
const iconOnlySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="bg" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#06b6d4" />
      <stop offset="55%" stop-color="#0ea5e9" />
      <stop offset="100%" stop-color="#2563eb" />
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)" />
  <g transform="translate(172, 172) scale(28.3333)" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4" />
    <path d="M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3" />
    <path d="M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35" />
    <path d="M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14" />
  </g>
</svg>`;

// 2. Android Adaptive Icon Foreground (centered inside 66% safe zone)
const iconForegroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <g transform="translate(262, 262) scale(20.8333)" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4" />
    <path d="M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3" />
    <path d="M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35" />
    <path d="M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14" />
  </g>
</svg>`;

// 3. Android Adaptive Icon Background (AllTripX cyan-to-blue gradient)
const iconBackgroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="bg" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#06b6d4" />
      <stop offset="55%" stop-color="#0ea5e9" />
      <stop offset="100%" stop-color="#2563eb" />
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)" />
</svg>`;

// 4. 2732x2732 Splash Screen (Dark Navy #020617 + Centered AllTripX Emblem)
const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2732 2732" width="2732" height="2732">
  <defs>
    <radialGradient id="glow" cx="50%" cy="46%" r="45%">
      <stop offset="0%" stop-color="#0f2942" />
      <stop offset="100%" stop-color="#020617" />
    </radialGradient>
    <linearGradient id="badge" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#06b6d4" />
      <stop offset="100%" stop-color="#2563eb" />
    </linearGradient>
  </defs>
  <rect width="2732" height="2732" fill="url(#glow)" />
  <rect x="1126" y="1066" width="480" height="480" rx="116" fill="url(#badge)" />
  <g transform="translate(1206, 1146) scale(13.3333)" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4" />
    <path d="M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3" />
    <path d="M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35" />
    <path d="M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14" />
  </g>
</svg>`;

async function main() {
  await sharp(Buffer.from(iconOnlySvg))
    .png()
    .toFile(path.join(ASSETS_DIR, "icon-only.png"));

  await sharp(Buffer.from(iconForegroundSvg))
    .png()
    .toFile(path.join(ASSETS_DIR, "icon-foreground.png"));

  await sharp(Buffer.from(iconBackgroundSvg))
    .png()
    .toFile(path.join(ASSETS_DIR, "icon-background.png"));

  await sharp(Buffer.from(splashSvg))
    .png()
    .toFile(path.join(ASSETS_DIR, "splash.png"));

  await sharp(Buffer.from(splashSvg))
    .png()
    .toFile(path.join(ASSETS_DIR, "splash-dark.png"));

  console.log("✅ AllTripX mobile icons (1024x1024) & splash screens (2732x2732) generated in /assets.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

