import http from "node:http";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const p = srv.address().port;
      srv.close(() => resolve(p));
    });
    srv.on("error", reject);
  });
}

const ROOT = process.cwd();
const STUDIO_DIR = path.join(ROOT, "marketing/videos/studio");
const ENCODER_SRC = path.join(STUDIO_DIR, "encode_mp4.swift");
const ENCODER_BIN = path.join(STUDIO_DIR, "encode_mp4");
const CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".json": "application/json; charset=utf-8",
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      const rel = decodeURIComponent(urlPath).replace(/^\/+/, "");
      const filePath = path.resolve(ROOT, rel);
      if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function ensureEncoderBinary() {
  const needsCompile =
    !fs.existsSync(ENCODER_BIN) ||
    fs.statSync(ENCODER_SRC).mtimeMs > fs.statSync(ENCODER_BIN).mtimeMs;
  if (needsCompile) {
    console.log("⚙️  Compiling Apple AVFoundation MP4 encoder (one-time)...");
    execFileSync("swiftc", ["-O", ENCODER_SRC, "-o", ENCODER_BIN], { stdio: "inherit" });
  }
}

/**
 * 100% DMCA-free, upbeat travel-marimba + soft synth groove + celebratory point-chime SFX
 */
function synthesizeTravelAudioWav(outPath, durationSec, chimeTimesSec) {
  const sampleRate = 48000;
  const numSamples = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  // Uplifting C-major / A-minor tropical travel progression (120 BPM -> 0.5s beat)
  const chords = [
    [261.63, 329.63, 392.0, 523.25], // Cmaj
    [196.0, 246.94, 293.66, 392.0],  // Gmaj
    [220.0, 261.63, 329.63, 440.0],  // Amin
    [174.61, 220.0, 261.63, 349.23], // Fmaj
  ];
  const arpNotes = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 783.99, 987.77, 783.99,
    523.25, 659.25, 880.0, 659.25,
    523.25, 698.46, 880.0, 1046.5,
  ];

  const beatDur = 0.5;
  const barDur = 2.0;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / barDur) % chords.length;
    const beatPos = (t % beatDur) / beatDur;
    const eighthIdx = Math.floor(t / (beatDur / 2)) % arpNotes.length;
    const eighthPos = (t % (beatDur / 2)) / (beatDur / 2);

    // 1) Warm pad chord
    const chord = chords[barIdx];
    let pad = 0;
    for (let c = 0; c < chord.length; c++) {
      pad += Math.sin(2 * Math.PI * chord[c] * t) * 0.032;
    }

    // 2) Tropical marimba arpeggio (plucky sine + 2nd harmonic)
    const noteFreq = arpNotes[eighthIdx];
    const pluckEnv = Math.exp(-eighthPos * 8.5) * Math.min(1, eighthPos * 40);
    const marimba =
      (Math.sin(2 * Math.PI * noteFreq * t) + 0.25 * Math.sin(4 * Math.PI * noteFreq * t)) *
      pluckEnv *
      0.11;

    // 3) Soft upbeat kick on beats 0 & 2
    const kickEnv = Math.exp(-beatPos * 14);
    const kickFreq = 52 + 85 * Math.exp(-beatPos * 22);
    const kick = Math.sin(2 * Math.PI * kickFreq * beatPos * beatDur) * kickEnv * 0.14;

    // 4) Gentle bass pulse
    const bassFreq = chord[0] * 0.5;
    const bassEnv = Math.exp(-beatPos * 3.5);
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * bassEnv * 0.08;

    // Fade in / out cleanly
    const fadeIn = Math.min(1, t / 0.4);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 0.8));
    const master = fadeIn * fadeOut;

    const pan = 0.15 * Math.sin(2 * Math.PI * 0.25 * t);
    left[i] = (pad + kick + bass + marimba * (1 - pan)) * master;
    right[i] = (pad + kick + bass + marimba * (1 + pan)) * master;
  }

  // 5) Crisp sparkling point chimes & star fanfare at exact event timestamps
  for (const ev of chimeTimesSec) {
    const startSample = Math.floor(ev.t * sampleRate);
    const freqs = ev.kind === "star" ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [880, 1174.66, 1318.5];
    const step = ev.kind === "star" ? 0.07 : 0.055;
    const dur = ev.kind === "star" ? 0.9 : 0.45;
    const amp = ev.kind === "star" ? 0.17 : 0.14;

    for (let k = 0; k < freqs.length; k++) {
      const f = freqs[k];
      const offset = startSample + Math.floor(k * step * sampleRate);
      const len = Math.floor(dur * sampleRate);
      for (let j = 0; j < len && offset + j < numSamples; j++) {
        const dt = j / sampleRate;
        const env = Math.exp(-dt * (ev.kind === "star" ? 4.2 : 8.0)) * Math.min(1, dt * 120);
        const s = (Math.sin(2 * Math.PI * f * dt) + 0.3 * Math.sin(4 * Math.PI * f * dt)) * env * amp;
        left[offset + j] += s;
        right[offset + j] += s;
      }
    }
  }

  // Encode 16-bit PCM stereo WAV
  const dataSize = numSamples * 4;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);

  let ptr = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-0.98, Math.min(0.98, left[i]));
    const r = Math.max(-0.98, Math.min(0.98, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), ptr);
    buf.writeInt16LE(Math.round(r * 32767), ptr + 2);
    ptr += 4;
  }

  fs.writeFileSync(outPath, buf);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve());
      this.ws.addEventListener("error", (e) => reject(e));
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.ws.close();
  }
}

async function waitForDevTools(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("Chrome DevTools did not start in time");
}

async function main() {
  const sceneRel = process.argv[2];
  const outMp4Rel = process.argv[3];
  const durationSec = Number(process.argv[4] || 18);
  const fps = Number(process.argv[5] || 30);

  if (!sceneRel || !outMp4Rel) {
    console.error("Usage: node render_reel.mjs <scene.html> <output.mp4> [durationSec=18] [fps=30]");
    process.exit(1);
  }

  ensureEncoderBinary();

  const outMp4Abs = path.resolve(ROOT, outMp4Rel);
  const outDir = path.dirname(outMp4Abs);
  const runTag = `${path.basename(outMp4Abs, ".mp4")}_${process.pid}`;
  const framesDir = path.join(outDir, `_tmp_frames_${runTag}`);
  const audioWav = path.join(outDir, `_tmp_audio_${runTag}.wav`);
  const chromeProfile = path.join(outDir, `_tmp_chrome_${runTag}`);
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.rmSync(chromeProfile, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(chromeProfile, { recursive: true });

  const { server, port } = await startStaticServer();
  const debugPort = await getFreePort();
  const sceneUrl = `http://127.0.0.1:${port}/${sceneRel.replace(/^\/+/, "")}`;

  console.log(`🎬 Starting Headless Chrome for ${sceneRel}...`);
  const chrome = spawn(
    CHROME_BIN,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      `--user-data-dir=${chromeProfile}`,
      `--remote-debugging-port=${debugPort}`,
      "--window-size=1080,1920",
      "--force-device-scale-factor=1",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  try {
    const wsUrl = await waitForDevTools(debugPort);
    const cdp = new CDPClient(wsUrl);
    await cdp.ready;

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1080,
      height: 1920,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await cdp.send("Page.navigate", { url: sceneUrl });

    // Wait for window.__REEL_READY === true
    const readyStart = Date.now();
    while (Date.now() - readyStart < 20000) {
      const check = await cdp.send("Runtime.evaluate", {
        expression: "Boolean(window.__REEL_READY)",
        returnByValue: true,
      });
      if (check?.result?.value === true) break;
      await new Promise((r) => setTimeout(r, 100));
    }

    // Read scene-declared chime timestamps if present
    const chimeEval = await cdp.send("Runtime.evaluate", {
      expression: "JSON.stringify(window.__REEL_CHIMES || [])",
      returnByValue: true,
    });
    const chimes = JSON.parse(chimeEval?.result?.value || "[]");

    const totalFrames = Math.round(durationSec * fps);
    console.log(`🖼️  Rendering ${totalFrames} crisp 1080×1920 frames (${durationSec}s @ ${fps}fps)...`);

    for (let f = 0; f < totalFrames; f++) {
      const t = f / fps;
      await cdp.send("Runtime.evaluate", {
        expression: `window.renderFrame(${t.toFixed(4)})`,
        awaitPromise: false,
      });
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "png",
        fromSurface: true,
        clip: { x: 0, y: 0, width: 1080, height: 1920, scale: 1 },
      });
      const frameName = `frame_${String(f).padStart(5, "0")}.png`;
      fs.writeFileSync(path.join(framesDir, frameName), Buffer.from(shot.data, "base64"));

      if ((f + 1) % 90 === 0 || f === totalFrames - 1) {
        console.log(`   → ${f + 1}/${totalFrames} frames rendered`);
      }
    }

    // Also save preview keyframes (for easy visual QC)
    const baseTag = path.basename(outMp4Abs, ".mp4");
    const previewDir = path.join(outDir, `preview-${baseTag}`);
    fs.mkdirSync(previewDir, { recursive: true });
    for (const sec of [1.8, 6.5, 11.5, 16.5]) {
      const idx = Math.min(totalFrames - 1, Math.round(sec * fps));
      fs.copyFileSync(
        path.join(framesDir, `frame_${String(idx).padStart(5, "0")}.png`),
        path.join(previewDir, `sec_${String(sec).replace(".", "_")}.png`)
      );
    }

    cdp.close();

    console.log("🎵 Synthesizing DMCA-free travel soundtrack & point chimes...");
    synthesizeTravelAudioWav(audioWav, durationSec, chimes);

    console.log("🎞️  Encoding H.264 + AAC 1080×1920 MP4...");
    execFileSync(ENCODER_BIN, [framesDir, audioWav, outMp4Abs, String(fps)], { stdio: "inherit" });

    const sizeMb = (fs.statSync(outMp4Abs).size / (1024 * 1024)).toFixed(2);
    console.log(`\n✅ DONE! ${outMp4Abs} (${sizeMb} MB)`);
  } finally {
    chrome.kill("SIGKILL");
    server.close();
    fs.rmSync(framesDir, { recursive: true, force: true });
    fs.rmSync(audioWav, { force: true });
    fs.rmSync(chromeProfile, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("❌ Render failed:", err);
  process.exit(1);
});

