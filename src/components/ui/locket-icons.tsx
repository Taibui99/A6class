import React from "react";

export function LocketCameraArtIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="3" y="7.5" width="22" height="15.5" rx="5" fill="#F472B6" />
      <path d="M9.5 7.5 11 4.8a1.4 1.4 0 0 1 1.2-.7h3.6a1.4 1.4 0 0 1 1.2.7l1.5 2.7H9.5Z" fill="#EC4899" />
      <circle cx="14" cy="15.2" r="5" fill="#FFFDF7" />
      <circle cx="14" cy="15.2" r="3.2" fill="#38BDF8" />
      <circle cx="12.9" cy="14.1" r="1" fill="#FFFFFF" />
      <circle cx="20.8" cy="11.2" r="1.2" fill="#FDE047" />
    </svg>
  );
}

export function LocketGridArtIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="9" height="9" rx="3" fill="#F472B6" />
      <rect x="15" y="4" width="9" height="9" rx="3" fill="#38BDF8" />
      <rect x="4" y="15" width="9" height="9" rx="3" fill="#FDE047" />
      <rect x="15" y="15" width="9" height="9" rx="3" fill="#FB7185" />
    </svg>
  );
}

export function LocketShareArtIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M14 4.5v12M14 4.5l-4.2 4.2M14 4.5l4.2 4.2"
        stroke="#38BDF8"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 14.5v5.8a2.7 2.7 0 0 0 2.7 2.7h9.6a2.7 2.7 0 0 0 2.7-2.7v-5.8"
        stroke="#F472B6"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="14" cy="4.5" r="1.5" fill="#FDE047" />
    </svg>
  );
}

export function LocketChatArtIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 11.5C4 7.36 7.58 4 12 4s8 3.36 8 7.5-3.58 7.5-8 7.5c-1.15 0-2.25-.22-3.25-.62L4.8 19.8l1-3.1C4.66 15.36 4 13.51 4 11.5Z"
        fill="#F472B6"
      />
      <circle cx="8.8" cy="11.5" r="1.2" fill="#FFFDF7" />
      <circle cx="12" cy="11.5" r="1.2" fill="#FDE047" />
      <circle cx="15.2" cy="11.5" r="1.2" fill="#BAE6FD" />
    </svg>
  );
}

export function LocketTrashArtIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5.5 7.5h13" stroke="#FB7185" strokeWidth="2" strokeLinecap="round" />
      <path d="M9.5 7.5V5.6c0-.6.5-1.1 1.1-1.1h2.8c.6 0 1.1.5 1.1 1.1v1.9" stroke="#F472B6" strokeWidth="1.8" />
      <path d="M7.2 7.5h9.6l-.8 10.6a1.8 1.8 0 0 1-1.8 1.7H9.8a1.8 1.8 0 0 1-1.8-1.7L7.2 7.5Z" fill="#FDA4AF" />
      <path d="M10.5 11v5.5M13.5 11v5.5" stroke="#881337" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function LocketGalleryArtIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="6" y="4" width="17" height="17" rx="4" transform="rotate(6 6 4)" fill="#38BDF8" fillOpacity="0.65" />
      <rect x="4" y="6.5" width="17" height="17" rx="4" fill="#FCE7F3" />
      <circle cx="9.5" cy="12" r="2.2" fill="#FBBF24" />
      <path d="m5.5 21 4.2-4.8a1 1 0 0 1 1.5 0l2.3 2.5 2.1-2.1a1 1 0 0 1 1.5.1L19.5 21H5.5Z" fill="#F472B6" />
    </svg>
  );
}

export function LocketFlipArtIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M21.5 11.5A8 8 0 0 0 7.2 9.2M6.5 16.5a8 8 0 0 0 14.3 2.3"
        stroke="#38BDF8"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="m19.5 6.8 2.4 4.8-4.9-.8" fill="#F472B6" />
      <path d="m8.5 21.2-2.4-4.8 4.9.8" fill="#FDE047" />
    </svg>
  );
}

export function LocketRecapArtIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="14" rx="4" fill="#F472B6" />
      <path d="m10 9.2 5.5 2.8-5.5 2.8V9.2Z" fill="#FFFDF7" />
      <circle cx="18.5" cy="6" r="2.2" fill="#FDE047" />
    </svg>
  );
}
