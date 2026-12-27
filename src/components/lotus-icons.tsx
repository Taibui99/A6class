import type { SVGProps } from "react";

export type LotusReactionType = "LIKE" | "LOVE" | "CELEBRATE" | "INSIGHTFUL";

/**
 * Rich, glossy 3D-style SVG reaction icons (full-bleed, bold & expressive
 * across iOS, Android, Windows & macOS — zero emoji font inconsistency).
 */
export function LotusReactionIcon({
  type,
  className = "size-6",
  ...rest
}: { type: LotusReactionType } & SVGProps<SVGSVGElement>) {
  if (type === "LIKE") {
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true" {...rest}>
        <defs>
          <radialGradient id="rxLikeBg" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </radialGradient>
          <linearGradient id="rxLikeShine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="16" r="15" fill="url(#rxLikeBg)" />
        <ellipse cx="16" cy="7.5" rx="9" ry="4" fill="url(#rxLikeShine)" />
        <rect x="7.5" y="14.5" width="4" height="9" rx="1.6" fill="#FFFFFF" />
        <path
          d="M13 23.2V14.2L15.9 8.8C16.3 8 17.3 7.7 18.1 8.2C18.6 8.6 18.8 9.2 18.6 9.8L17.6 13.2H22.2C23.5 13.2 24.4 14.4 24 15.7L22.6 21.3C22.3 22.4 21.3 23.2 20.1 23.2H13Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (type === "LOVE") {
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true" {...rest}>
        <defs>
          <radialGradient id="rxLoveBg" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="55%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#BE185D" />
          </radialGradient>
          <linearGradient id="rxLoveShine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="16" r="15" fill="url(#rxLoveBg)" />
        <ellipse cx="16" cy="7.5" rx="9" ry="4" fill="url(#rxLoveShine)" />
        <path
          d="M16 24.4C16 24.4 7.6 19.2 7.6 13.3C7.6 10.6 9.7 8.6 12.2 8.6C13.8 8.6 15.2 9.4 16 10.7C16.8 9.4 18.2 8.6 19.8 8.6C22.3 8.6 24.4 10.6 24.4 13.3C24.4 19.2 16 24.4 16 24.4Z"
          fill="#FFFFFF"
        />
        <path
          d="M11.2 11.4C10.5 11.8 10.1 12.6 10.2 13.4"
          stroke="#FCE7F3"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (type === "CELEBRATE") {
    return (
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true" {...rest}>
        <defs>
          <radialGradient id="rxHahaBg" cx="38%" cy="26%" r="74%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </radialGradient>
          <linearGradient id="rxHahaShine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="16" r="15" fill="url(#rxHahaBg)" />
        <ellipse cx="16" cy="7.2" rx="9" ry="3.8" fill="url(#rxHahaShine)" />
        <path d="M9.5 12.5C10.6 10.5 12.8 10.5 13.8 12.5" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M18.2 12.5C19.2 10.5 21.4 10.5 22.5 12.5" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M9 16.8H23C22.4 21.5 19.6 24.4 16 24.4C12.4 24.4 9.6 21.5 9 16.8Z"
          fill="#78350F"
        />
        <path d="M11.6 18.2H20.4C20 19.2 19.4 19.8 16 19.8C12.6 19.8 12 19.2 11.6 18.2Z" fill="#FFFFFF" />
        <path d="M12.2 22.2C13.3 20.9 18.7 20.9 19.8 22.2C18.8 23.6 17.5 24.2 16 24.2C14.5 24.2 13.2 23.6 12.2 22.2Z" fill="#FB7185" />
      </svg>
    );
  }

  // INSIGHTFUL (Cảm động / Buồn rưng rưng)
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true" {...rest}>
      <defs>
        <radialGradient id="rxSadBg" cx="38%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </radialGradient>
        <linearGradient id="rxSadShine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="15" fill="url(#rxSadBg)" />
      <ellipse cx="16" cy="7.2" rx="9" ry="3.8" fill="url(#rxSadShine)" />
      <path d="M9.6 11.2L13 10.2" stroke="#0C4A6E" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M22.4 11.2L19 10.2" stroke="#0C4A6E" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="11.6" cy="14.2" r="2.1" fill="#0C4A6E" />
      <circle cx="20.4" cy="14.2" r="2.1" fill="#0C4A6E" />
      <circle cx="10.9" cy="13.4" r="0.75" fill="#FFFFFF" />
      <circle cx="19.7" cy="13.4" r="0.75" fill="#FFFFFF" />
      <path d="M22.5 16.8C23.8 18.6 24 20.4 22.5 21.1C21 20.4 21.2 18.6 22.5 16.8Z" fill="#E0F2FE" />
      <path d="M12.2 21.8C13.6 19.6 18.4 19.6 19.8 21.8" stroke="#0C4A6E" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}
