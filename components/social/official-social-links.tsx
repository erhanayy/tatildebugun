"use client";

import React from "react";
import {
  ALLTRIPX_OFFICIAL_SOCIALS,
  type OfficialSocialKey,
} from "@/lib/constants/social";

function SocialBrandIcon({ platform, className = "w-4 h-4" }: { platform: OfficialSocialKey; className?: string }) {
  switch (platform) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.56 9.38.56 9.38.56s7.5 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
  }
}

const PLATFORM_STYLE: Record<OfficialSocialKey, string> = {
  instagram: "hover:border-pink-400/50 hover:text-pink-300 hover:bg-pink-500/10",
  youtube: "hover:border-rose-400/50 hover:text-rose-300 hover:bg-rose-500/10",
  facebook: "hover:border-blue-400/50 hover:text-blue-300 hover:bg-blue-500/10",
  x: "hover:border-slate-400/60 hover:text-white hover:bg-slate-800/80",
};

interface OfficialSocialLinksProps {
  isEn: boolean;
  variant?: "footer" | "compact" | "banner";
  className?: string;
}

export function OfficialSocialLinks({
  isEn,
  variant = "footer",
  className = "",
}: OfficialSocialLinksProps) {
  if (variant === "banner") {
    return (
      <div
        className={`rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${className}`}
      >
        <div className="space-y-0.5">
          <div className="text-xs font-extrabold text-white">
            {isEn ? "Follow @alltripx Official Channels" : "Resmi @alltripx Kanallarımızı Takip Et"}
          </div>
          <p className="text-[11px] text-slate-400">
            {isEn
              ? "City route reels, traveler spotlights & new features."
              : "Şehir yürüyüş rotaları, haftanın gezginleri ve yeni özellikler."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ALLTRIPX_OFFICIAL_SOCIALS.map((ch) => (
            <a
              key={ch.key}
              href={ch.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isEn ? ch.ariaLabelEn : ch.ariaLabelTr}
              className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs font-bold transition-colors ${PLATFORM_STYLE[ch.key]}`}
            >
              <SocialBrandIcon platform={ch.key} className="w-4 h-4 shrink-0" />
              <span>{ch.name}</span>
            </a>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
        <span className="text-[11px] font-bold text-slate-400 mr-1">
          {isEn ? "Follow @alltripx:" : "@alltripx:"}
        </span>
        {ALLTRIPX_OFFICIAL_SOCIALS.map((ch) => (
          <a
            key={ch.key}
            href={ch.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isEn ? ch.ariaLabelEn : ch.ariaLabelTr}
            className={`inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800 text-slate-300 text-[11px] font-bold transition-colors ${PLATFORM_STYLE[ch.key]}`}
          >
            <SocialBrandIcon platform={ch.key} className="w-3.5 h-3.5 shrink-0" />
            <span>{ch.name}</span>
          </a>
        ))}
      </div>
    );
  }

  // Footer variant (mobil-first, min 44px dokunma hedefi, sıfır yatay kaydırma)
  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
      <span className="text-[11px] font-bold text-slate-400 mr-1">
        {isEn ? "Follow @alltripx:" : "Bizi Takip Et:"}
      </span>
      {ALLTRIPX_OFFICIAL_SOCIALS.map((ch) => (
        <a
          key={ch.key}
          href={ch.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={isEn ? ch.ariaLabelEn : ch.ariaLabelTr}
          className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-bold transition-colors ${PLATFORM_STYLE[ch.key]}`}
        >
          <SocialBrandIcon platform={ch.key} className="w-3.5 h-3.5 shrink-0" />
          <span>{ch.name}</span>
        </a>
      ))}
    </div>
  );
}

