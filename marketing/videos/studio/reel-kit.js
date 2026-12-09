/**
 * AllTripX Reel Studio — Shared Broadcast Kit for Alex & Celine Episodes
 * Supports bilingual TR & EN via ?lang=tr | ?lang=en
 */
window.ReelKit = (function () {
  const W = 1080;
  const H = 1920;

  function clamp(v, min = 0, max = 1) { return Math.max(min, Math.min(max, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t), 3); }
  function easeOutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1;
    const x = clamp(t);
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function getLang() {
    const params = new URLSearchParams(window.location.search);
    return params.get("lang") === "en" ? "en" : "tr";
  }

  function loadImg(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawBackdrop(ctx, auraColor = "rgba(6, 182, 212, 0.22)") {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#050b18");
    bg.addColorStop(0.5, "#09172e");
    bg.addColorStop(1, "#040812");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const aura = ctx.createRadialGradient(W / 2, 740, 80, W / 2, 740, 680);
    aura.addColorStop(0, auraColor);
    aura.addColorStop(1, "rgba(6, 182, 212, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);
  }

  function drawTopHUD(ctx, logo, rightBadgeText, rightBadgeAccent = "#34d399") {
    ctx.save();
    // Sol üst marka rozeti
    roundRectPath(ctx, 44, 58, 260, 74, 24);
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();

    if (logo) ctx.drawImage(logo, 58, 69, 52, 52);
    ctx.font = "900 33px -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("All", 122, 95);
    const allW = ctx.measureText("All").width;
    ctx.fillStyle = "#22d3ee";
    ctx.fillText("TripX", 122 + allW, 95);

    // Sağ üst dinamik durum hapı
    ctx.font = "900 28px -apple-system, sans-serif";
    const tw = ctx.measureText(rightBadgeText).width;
    const bw = Math.max(300, Math.min(540, tw + 64));
    roundRectPath(ctx, W - bw - 44, 58, bw, 74, 24);
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fill();
    ctx.strokeStyle = rightBadgeAccent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = rightBadgeAccent;
    ctx.fillText(rightBadgeText, W - bw / 2 - 44, 95);
    ctx.restore();
  }

  function drawHeadline(ctx, line1, line2, accent = "#22d3ee") {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 54px -apple-system, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(2, 6, 23, 0.9)";
    ctx.shadowBlur = 16;
    ctx.fillText(line1, W / 2, 202);

    ctx.shadowBlur = 0;
    ctx.font = "900 29px -apple-system, sans-serif";
    const tw = ctx.measureText(line2).width;
    roundRectPath(ctx, W / 2 - tw / 2 - 26, 248, tw + 52, 50, 25);
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillText(line2, W / 2, 273);
    ctx.restore();
  }

  function drawDialogueBubble(ctx, t, activeDlg) {
    if (!activeDlg) return;
    const dt = t - activeDlg.start;
    const remain = activeDlg.end - t;
    const popIn = easeOutBack(clamp(dt / 0.26));
    const fadeOut = remain < 0.16 ? clamp(remain / 0.16) : 1;

    const isAlex = activeDlg.speaker === "alex";
    const speakerLabel = isAlex ? "🌴 Alex" : "🌴 Celine";
    const accent = isAlex ? "#38bdf8" : "#34d399";
    const bgFill = isAlex ? "rgba(12, 34, 64, 0.96)" : "rgba(6, 46, 48, 0.96)";

    const bx = 54;
    const bw = W - 108;
    const bh = activeDlg.lines.length > 1 ? 148 : 118;
    const by = 1326 - bh;
    const tailX = isAlex ? 275 : W - 275;

    ctx.save();
    ctx.globalAlpha = clamp(fadeOut);
    ctx.translate(W / 2, by + bh / 2);
    ctx.scale(lerp(0.88, 1, popIn), lerp(0.88, 1, popIn));
    ctx.translate(-W / 2, -(by + bh / 2));

    ctx.shadowColor = isAlex ? "rgba(56, 189, 248, 0.35)" : "rgba(52, 211, 153, 0.35)";
    ctx.shadowBlur = 24;
    roundRectPath(ctx, bx, by, bw, bh, 32);
    ctx.fillStyle = bgFill;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Kuyruk
    ctx.beginPath();
    ctx.moveTo(tailX - 22, by + bh - 2);
    ctx.lineTo(tailX, by + bh + 24);
    ctx.lineTo(tailX + 22, by + bh - 2);
    ctx.closePath();
    ctx.fillStyle = bgFill;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tailX - 22, by + bh);
    ctx.lineTo(tailX, by + bh + 24);
    ctx.lineTo(tailX + 22, by + bh);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Konuşmacı etiketi
    const tagX = isAlex ? bx + 26 : bx + bw - 196;
    roundRectPath(ctx, tagX, by - 20, 170, 38, 19);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.font = "900 22px -apple-system, sans-serif";
    ctx.fillStyle = "#041320";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(speakerLabel, tagX + 85, by - 1);

    ctx.font = "800 32px -apple-system, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (activeDlg.lines.length === 1) {
      ctx.fillText(activeDlg.lines[0], W / 2, by + bh / 2 + 6);
    } else {
      ctx.fillText(activeDlg.lines[0], W / 2, by + bh / 2 - 18);
      ctx.fillText(activeDlg.lines[1], W / 2, by + bh / 2 + 28);
    }
    ctx.restore();
  }

  function drawMascots(ctx, t, assets, activeDlg, celebrate = false, bottomFooterText = "") {
    if (!assets.male || !assets.female) return;
    const intro = easeOutBack(clamp(t / 0.8));
    const alexSpeaking = activeDlg?.speaker === "alex";
    const celineSpeaking = activeDlg?.speaker === "celine";

    const bounceAlex = celebrate
      ? Math.abs(Math.sin(t * 10)) * 28
      : alexSpeaking
      ? Math.abs(Math.sin(t * 7.5)) * 16
      : Math.sin(t * 2.5) * 4;
    const bounceCeline = celebrate
      ? Math.abs(Math.sin(t * 10 + 0.8)) * 28
      : celineSpeaking
      ? Math.abs(Math.sin(t * 7.5)) * 16
      : Math.sin(t * 2.5 + 1.2) * 4;

    const scaleAlex = alexSpeaking ? 1.05 : 0.96;
    const scaleCeline = celineSpeaking ? 1.05 : 0.96;
    const tiltAlex = alexSpeaking ? Math.sin(t * 6) * 0.032 : 0;
    const tiltCeline = celineSpeaking ? Math.sin(t * 6) * 0.032 : 0;

    const size = 342;
    const baseY = 1362;
    const leftX = lerp(-240, 104, intro);
    const rightX = lerp(W + 240, W - size - 104, intro);

    // Alex
    ctx.save();
    ctx.translate(leftX + size / 2, baseY + size / 2 - bounceAlex);
    ctx.rotate(tiltAlex);
    ctx.scale(scaleAlex, scaleAlex);
    if (alexSpeaking) {
      ctx.shadowColor = "rgba(56, 189, 248, 0.45)";
      ctx.shadowBlur = 26;
    } else {
      ctx.globalAlpha = 0.86;
    }
    ctx.drawImage(assets.male, -size / 2, -size / 2, size, size * (900 / 800));
    ctx.restore();

    // Celine
    ctx.save();
    ctx.translate(rightX + size / 2, baseY + size / 2 - bounceCeline);
    ctx.rotate(tiltCeline);
    ctx.scale(scaleCeline, scaleCeline);
    if (celineSpeaking) {
      ctx.shadowColor = "rgba(52, 211, 153, 0.45)";
      ctx.shadowBlur = 26;
    } else {
      ctx.globalAlpha = 0.86;
    }
    ctx.drawImage(assets.female, -size / 2, -size / 2, size, size * (900 / 800));
    ctx.restore();

    // Name pills
    ctx.save();
    roundRectPath(ctx, leftX + size / 2 - 74, 1726, 148, 38, 19);
    ctx.fillStyle = alexSpeaking ? "#0ea5e9" : "rgba(15, 23, 42, 0.9)";
    ctx.fill();
    ctx.strokeStyle = alexSpeaking ? "#bae6fd" : "rgba(148,163,184,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "900 22px -apple-system, sans-serif";
    ctx.fillStyle = alexSpeaking ? "#041320" : "#e2e8f0";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Alex", leftX + size / 2, 1745);

    roundRectPath(ctx, rightX + size / 2 - 74, 1726, 148, 38, 19);
    ctx.fillStyle = celineSpeaking ? "#10b981" : "rgba(15, 23, 42, 0.9)";
    ctx.fill();
    ctx.strokeStyle = celineSpeaking ? "#a7f3d0" : "rgba(148,163,184,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = celineSpeaking ? "#022c22" : "#e2e8f0";
    ctx.fillText("Celine", rightX + size / 2, 1745);
    ctx.restore();

    // Optional bottom footer strip
    if (bottomFooterText) {
      ctx.save();
      roundRectPath(ctx, 64, 1784, W - 128, 86, 26);
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = "800 26px -apple-system, sans-serif";
      ctx.fillStyle = "#e2e8f0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(bottomFooterText, W / 2, 1827);
      ctx.restore();
    }
  }

  function drawOutroCard(ctx, t, startT, logo, subtitle1, subtitle2, ctaHint) {
    if (t < startT) return;
    const p = easeOutCubic((t - startT) / 0.45);
    ctx.save();
    ctx.globalAlpha = p;

    roundRectPath(ctx, 74, 346, W - 148, 760, 44);
    const bg = ctx.createLinearGradient(74, 346, W - 74, 1106);
    bg.addColorStop(0, "rgba(12, 27, 51, 0.97)");
    bg.addColorStop(1, "rgba(6, 15, 32, 0.98)");
    ctx.fillStyle = bg;
    ctx.shadowColor = "rgba(6, 182, 212, 0.42)";
    ctx.shadowBlur = 42;
    ctx.fill();
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (logo) ctx.drawImage(logo, W / 2 - 72, 404, 144, 144);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 74px -apple-system, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("AllTripX", W / 2, 614);

    ctx.font = "800 32px -apple-system, sans-serif";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText(subtitle1, W / 2, 684);
    ctx.fillText(subtitle2, W / 2, 738);

    const pulse = 1 + Math.sin((t - startT) * 8) * 0.025;
    ctx.save();
    ctx.translate(W / 2, 872);
    ctx.scale(pulse, pulse);
    roundRectPath(ctx, -330, -56, 660, 112, 32);
    const btnG = ctx.createLinearGradient(-330, 0, 330, 0);
    btnG.addColorStop(0, "#06b6d4");
    btnG.addColorStop(1, "#10b981");
    ctx.fillStyle = btnG;
    ctx.fill();
    ctx.fillStyle = "#042f2e";
    ctx.font = "900 42px -apple-system, sans-serif";
    ctx.fillText("🌍 alltripx.com  ·  @alltripx", 0, 2);
    ctx.restore();

    ctx.font = "800 28px -apple-system, sans-serif";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(ctaHint, W / 2, 996);
    ctx.restore();
  }

  return {
    W,
    H,
    clamp,
    lerp,
    easeOutCubic,
    easeOutBack,
    getLang,
    loadImg,
    roundRectPath,
    drawBackdrop,
    drawTopHUD,
    drawHeadline,
    drawDialogueBubble,
    drawMascots,
    drawOutroCard,
  };
})();

