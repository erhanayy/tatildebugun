"use client";

import React, { useState } from "react";
import { Check, Share2 } from "lucide-react";

interface ShareGuideButtonProps {
  title: string;
  text: string;
  url: string;
  isEn: boolean;
  className?: string;
}

export function ShareGuideButton({
  title,
  text,
  url,
  isEn,
  className = "",
}: ShareGuideButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const shareUrl =
      typeof window !== "undefined" && window.location.href ? window.location.href : url;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch (err) {
        // Kullanıcı paylaşım penceresini kapattıysa sessizce çık
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      // Kısıtlı tarayıcı ortamında sessiz geç
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={isEn ? `Share ${title}` : `${title} sayfasını paylaş`}
      className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-slate-200 hover:text-cyan-200 text-xs font-bold transition-colors cursor-pointer ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-emerald-300">{isEn ? "Link Copied" : "Link Kopyalandı"}</span>
        </>
      ) : (
        <>
          <Share2 className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{isEn ? "Share Guide" : "Rehberi Paylaş"}</span>
        </>
      )}
    </button>
  );
}

