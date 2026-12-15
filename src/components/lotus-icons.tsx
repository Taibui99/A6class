import type { SVGProps } from "react";

export type LotusReactionType = "LIKE" | "LOVE" | "CELEBRATE" | "INSIGHTFUL";

/**
 * Custom-drawn, cross-platform SVG reaction icons so every device
 * (iOS, Android, Windows, macOS) renders identical glossy Lotus-Pastel visuals.
 */
export function LotusReactionIcon({
  type,
  className = "size-4",
  ...rest
}: { type: LotusReactionType } & SVGProps<SVGSVGElement>) {
  if (type === "LIKE") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...rest}>
        <circle cx="12" cy="12" r="10.5" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.2" />
        <path
          d="M9.5 11.2V17H6.8C6.35 17 6 16.65 6 16.2V11.8C6 11.35 6.35 11 6.8 11H9.5V11.2Z"
          fill="#0284C7"
        />
        <path
          d="M10.5 16.8V10.6L12.6 6.7C12.9 6.15 13.6 6 14.05 6.4C14.35 6.65 14.45 7.05 14.35 7.45L13.7 9.8H16.85C17.65 9.8 18.2 10.55 18 11.35L17.05 15.55C16.85 16.3 16.15 16.8 15.4 16.8H10.5Z"
          fill="#38BDF8"
        />
        <path d="M12.9 7.8L12.3 9.7" stroke="#E0F2FE" strokeWidth="1" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === "LOVE") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...rest}>
        <circle cx="12" cy="12" r="10.5" fill="#FCE7F3" stroke="#F9A8D4" strokeWidth="1.2" />
        <path
          d="M12 17.6C12 17.6 6.5 14.1 6.5 10.2C6.5 8.45 7.9 7.2 9.5 7.2C10.55 7.2 11.45 7.75 12 8.55C12.55 7.75 13.45 7.2 14.5 7.2C16.1 7.2 17.5 8.45 17.5 10.2C17.5 14.1 12 17.6 12 17.6Z"
          fill="#EC4899"
        />
        <path
          d="M8.8 9.2C8.35 9.5 8.15 10 8.2 10.5"
          stroke="#FBCFE8"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (type === "CELEBRATE") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...rest}>
        <circle cx="12" cy="12" r="10.5" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="1.2" />
        <path d="M7.8 10.2C8.3 9.4 9.3 9.4 9.8 10.2" stroke="#92400E" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M14.2 10.2C14.7 9.4 15.7 9.4 16.2 10.2" stroke="#92400E" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="7.4" cy="12.2" r="1.1" fill="#FB7185" fillOpacity="0.65" />
        <circle cx="16.6" cy="12.2" r="1.1" fill="#FB7185" fillOpacity="0.65" />
        <path
          d="M8.4 13.2H15.6C15.3 15.6 13.8 17 12 17C10.2 17 8.7 15.6 8.4 13.2Z"
          fill="#B45309"
        />
        <path d="M10.1 15.8C10.7 15.2 13.3 15.2 13.9 15.8C13.3 16.4 12.7 16.7 12 16.7C11.3 16.7 10.7 16.4 10.1 15.8Z" fill="#FB7185" />
      </svg>
    );
  }

  // INSIGHTFUL (Cảm động / Rưng rưng)
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...rest}>
      <circle cx="12" cy="12" r="10.5" fill="#E0F2FE" stroke="#93C5FD" strokeWidth="1.2" />
      <circle cx="9.2" cy="10.5" r="1.25" fill="#1E3A8A" />
      <circle cx="14.8" cy="10.5" r="1.25" fill="#1E3A8A" />
      <circle cx="8.8" cy="10.1" r="0.4" fill="#FFFFFF" />
      <circle cx="14.4" cy="10.1" r="0.4" fill="#FFFFFF" />
      <path d="M15.8 12.3C16.5 13.3 16.6 14.3 15.8 14.7C15 14.3 15.1 13.3 15.8 12.3Z" fill="#38BDF8" />
      <path d="M9.6 15.4C10.4 14.5 13.6 14.5 14.4 15.4" stroke="#1E3A8A" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
