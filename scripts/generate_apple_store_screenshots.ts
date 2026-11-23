import fs from "fs";
import path from "path";
import sharp from "sharp";

interface SlideSpec {
  src: string;
  out: string;
  badge: string;
  title: string;
  subtitle: string;
  accent: string;
}

const WIDTH = 1320;
const HEIGHT = 2868;

// Device outer bezel geometry (centered iPhone 16 Pro Max showcase)
const BEZEL_W = 1044;
const BEZEL_H = 2284;
const BEZEL_X = Math.round((WIDTH - BEZEL_W) / 2); // 138
const BEZEL_Y = 512;

const SCREEN_PAD = 18;
const SCREEN_W = BEZEL_W - SCREEN_PAD * 2; // 1008
const SCREEN_H = BEZEL_H - SCREEN_PAD * 2; // 2248
const SCREEN_X = BEZEL_X + SCREEN_PAD; // 156
const SCREEN_Y = BEZEL_Y + SCREEN_PAD; // 530
const SCREEN_RX = 88;

const IOS_STATUS_H = 108;
const IOS_HOME_H = 38;
const APP_TARGET_H = SCREEN_H - IOS_STATUS_H - IOS_HOME_H; // 2102

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildBackgroundSvg(spec: SlideSpec): Buffer {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#020617"/>
      <stop offset="45%" stop-color="#08152e"/>
      <stop offset="100%" stop-color="#020617"/>
    </linearGradient>
    <radialGradient id="glow1" cx="50%" cy="14%" r="55%">
      <stop offset="0%" stop-color="${spec.accent}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${spec.accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="50%" cy="82%" r="48%">
      <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#0ea5e9" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#475569"/>
      <stop offset="35%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>

  <!-- Canvas Background -->
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow1)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow2)"/>

  <!-- Top Badge Pill -->
  <rect x="${WIDTH / 2 - 170}" y="116" width="340" height="58" rx="29" fill="${spec.accent}" fill-opacity="0.14" stroke="${spec.accent}" stroke-opacity="0.45" stroke-width="2"/>
  <text x="${WIDTH / 2}" y="154" text-anchor="middle" fill="${spec.accent}" font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="3">${escapeXml(spec.badge)}</text>

  <!-- Main Headline -->
  <text x="${WIDTH / 2}" y="286" text-anchor="middle" fill="#f8fafc" font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif" font-size="82" font-weight="800" letter-spacing="-1.5">${escapeXml(spec.title)}</text>

  <!-- Subtitle -->
  <text x="${WIDTH / 2}" y="366" text-anchor="middle" fill="#94a3b8" font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif" font-size="40" font-weight="500">${escapeXml(spec.subtitle)}</text>

  <!-- Subtle Phone Shadow -->
  <rect x="${BEZEL_X - 10}" y="${BEZEL_Y + 14}" width="${BEZEL_W + 20}" height="${BEZEL_H + 10}" rx="112" fill="#000000" fill-opacity="0.55"/>

  <!-- iPhone 16 Pro Max Titanium Bezel -->
  <rect x="${BEZEL_X}" y="${BEZEL_Y}" width="${BEZEL_W}" height="${BEZEL_H}" rx="104" fill="url(#bezelGrad)" stroke="#64748b" stroke-opacity="0.55" stroke-width="3"/>
  <rect x="${BEZEL_X + 6}" y="${BEZEL_Y + 6}" width="${BEZEL_W - 12}" height="${BEZEL_H - 12}" rx="98" fill="#050914"/>
</svg>`;
  return Buffer.from(svg);
}

function buildIosChromeSvg(): Buffer {
  const diW = 264;
  const diH = 68;
  const diX = Math.round((SCREEN_W - diW) / 2);
  const diY = 22;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SCREEN_W}" height="${SCREEN_H}" viewBox="0 0 ${SCREEN_W} ${SCREEN_H}">
  <!-- Top iOS Status Bar Background -->
  <rect x="0" y="0" width="${SCREEN_W}" height="${IOS_STATUS_H}" fill="#091020"/>

  <!-- Time 9:41 -->
  <text x="92" y="70" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif" font-size="38" font-weight="700">9:41</text>

  <!-- Dynamic Island -->
  <rect x="${diX}" y="${diY}" width="${diW}" height="${diH}" rx="${diH / 2}" fill="#000000"/>
  <circle cx="${diX + diW - 44}" cy="${diY + diH / 2}" r="12" fill="#0c1324"/>
  <circle cx="${diX + diW - 44}" cy="${diY + diH / 2}" r="5" fill="#1e3a5f"/>

  <!-- Cellular Signal Bars -->
  <g fill="#ffffff" transform="translate(${SCREEN_W - 244}, 42)">
    <rect x="0" y="18" width="8" height="12" rx="2"/>
    <rect x="12" y="13" width="8" height="17" rx="2"/>
    <rect x="24" y="7" width="8" height="23" rx="2"/>
    <rect x="36" y="0" width="8" height="30" rx="2"/>
  </g>

  <!-- Wi-Fi Icon -->
  <g fill="none" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round" transform="translate(${SCREEN_W - 182}, 42)">
    <path d="M 2 10 Q 18 -3 34 10"/>
    <path d="M 8 18 Q 18 9 28 18"/>
    <circle cx="18" cy="26" r="3.2" fill="#ffffff" stroke="none"/>
  </g>

  <!-- 100% Battery Icon -->
  <g transform="translate(${SCREEN_W - 130}, 43)">
    <rect x="0" y="2" width="56" height="26" rx="7" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3"/>
    <rect x="5" y="7" width="46" height="16" rx="4" fill="#ffffff"/>
    <path d="M 60 10 L 60 20" stroke="#ffffff" stroke-opacity="0.55" stroke-width="4" stroke-linecap="round"/>
  </g>

  <!-- Bottom iOS Home Indicator Area -->
  <rect x="0" y="${SCREEN_H - IOS_HOME_H}" width="${SCREEN_W}" height="${IOS_HOME_H}" fill="#070d1c"/>
  <rect x="${Math.round((SCREEN_W - 336) / 2)}" y="${SCREEN_H - 22}" width="336" height="11" rx="5.5" fill="#ffffff" fill-opacity="0.82"/>
</svg>`;
  return Buffer.from(svg);
}

function buildScreenMaskSvg(): Buffer {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SCREEN_W}" height="${SCREEN_H}" viewBox="0 0 ${SCREEN_W} ${SCREEN_H}">
  <rect x="0" y="0" width="${SCREEN_W}" height="${SCREEN_H}" rx="${SCREEN_RX}" ry="${SCREEN_RX}" fill="#ffffff"/>
</svg>`;
  return Buffer.from(svg);
}

async function generateSlide(spec: SlideSpec) {
  const srcPath = path.resolve(spec.src);
  const outPath = path.resolve(spec.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  // 1. Crop pure AllTripX app content (strips Android status bar y<84 and Android gesture pill y>2340)
  const appCropped = await sharp(srcPath)
    .extract({ left: 0, top: 84, width: 1080, height: 2256 })
    .resize(SCREEN_W, APP_TARGET_H, { fit: "fill", kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  // 2. Assemble full iOS screen (iOS 9:41 status bar + pure AllTripX UI + iOS home indicator)
  const rawScreen = await sharp({
    create: {
      width: SCREEN_W,
      height: SCREEN_H,
      channels: 4,
      background: { r: 9, g: 16, b: 32, alpha: 1 },
    },
  })
    .composite([
      { input: appCropped, left: 0, top: IOS_STATUS_H },
      { input: buildIosChromeSvg(), left: 0, top: 0 },
    ])
    .png()
    .toBuffer();

  // 3. Apply iPhone rounded display corners
  const roundedScreen = await sharp(rawScreen)
    .composite([{ input: buildScreenMaskSvg(), blend: "dest-in" }])
    .png()
    .toBuffer();

  // 4. Composite onto 1320x2868 canvas & flatten to RGB (NO alpha — required by App Store Connect!)
  await sharp(buildBackgroundSvg(spec))
    .composite([{ input: roundedScreen, left: SCREEN_X, top: SCREEN_Y }])
    .flatten({ background: "#020617" })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(outPath);

  const meta = await sharp(outPath).metadata();
  console.log(
    `✅ ${spec.out} (${meta.width}x${meta.height}, channels=${meta.channels}, hasAlpha=${meta.hasAlpha})`
  );
}

async function main() {
  const slides: SlideSpec[] = [
    // English (en-US) — 4 pure EN showcase screenshots
    {
      src: "store/google-play/screenshots/en/01-world-map.png",
      out: "store/apple-app-store/screenshots/en/01-world-map.png",
      badge: "ALLTRIPX",
      title: "Map Your World",
      subtitle: "213+ Countries, Routes & Live GPS Check-in",
      accent: "#38bdf8",
    },
    {
      src: "store/google-play/screenshots/en/02-explore-feed.png",
      out: "store/apple-app-store/screenshots/en/02-explore-feed.png",
      badge: "EXPLORE FEED",
      title: "Share Every Journey",
      subtitle: "Discover routes & city check-ins worldwide",
      accent: "#34d399",
    },
    {
      src: "store/google-play/screenshots/en/03-route-radar.png",
      out: "store/apple-app-store/screenshots/en/03-route-radar.png",
      badge: "ROUTE RADAR",
      title: "Match With Friends",
      subtitle: "Get alerted when travel dates & cities overlap",
      accent: "#818cf8",
    },
    {
      src: "store/google-play/screenshots/en/05-passport.png",
      out: "store/apple-app-store/screenshots/en/04-passport.png",
      badge: "PASSPORT",
      title: "Track Your Explorer Rank",
      subtitle: "Country stars, badges & transparent points",
      accent: "#fbbf24",
    },

    // Turkish (tr) — 5 pure TR showcase screenshots
    {
      src: "store/google-play/screenshots/tr/01-harita.png",
      out: "store/apple-app-store/screenshots/tr/01-harita.png",
      badge: "ALLTRIPX",
      title: "Dünya Haritanı Oluştur",
      subtitle: "213+ Ülke, Rotalar ve Canlı GPS Check-in",
      accent: "#38bdf8",
    },
    {
      src: "store/google-play/screenshots/tr/02-kesfet.png",
      out: "store/apple-app-store/screenshots/tr/02-kesfet.png",
      badge: "KEŞFET AKIŞI",
      title: "Yolculuklarını Paylaş",
      subtitle: "Gezginlerin rotalarını ve anılarını keşfet",
      accent: "#34d399",
    },
    {
      src: "store/google-play/screenshots/tr/03-radar.png",
      out: "store/apple-app-store/screenshots/tr/03-radar.png",
      badge: "ROTA RADARI",
      title: "Gezginlerle Eşleş",
      subtitle: "Aynı şehir ve tarihteki dostlarını anında gör",
      accent: "#818cf8",
    },
    {
      src: "store/google-play/screenshots/tr/04-tatilde.png",
      out: "store/apple-app-store/screenshots/tr/04-tatilde.png",
      badge: "TATİLDEYİM",
      title: "Canlı Tatil Rehberin",
      subtitle: "İkonik mekanlar ve fotoğraftan GPS eşleştirme",
      accent: "#22d3ee",
    },
    {
      src: "store/google-play/screenshots/tr/05-pasaport.png",
      out: "store/apple-app-store/screenshots/tr/05-pasaport.png",
      badge: "PASAPORT",
      title: "Gezgin Rütbeni Yükselt",
      subtitle: "Ülke yıldızları, rozetler ve puan karnesi",
      accent: "#fbbf24",
    },
  ];

  for (const slide of slides) {
    await generateSlide(slide);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

