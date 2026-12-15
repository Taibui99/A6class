import type { NextConfig } from "next";

/** Slug cũ tiếng Việt -> slug tiếng Anh. Giữ cho link đã lưu vẫn chạy. */
const LEGACY_SLUGS: Record<string, string> = {
  "bang-dieu-khien": "dashboard",
  "thi-dua": "competition",
  "nhan-tin": "messages",
  "cau-hoi": "help",
  "ho-so": "profile",
};

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: SECURITY_HEADERS,
      },
    ];
  },
  async redirects() {
    return Object.entries(LEGACY_SLUGS).map(([from, to]) => ({
      source: `/${from}`,
      destination: `/${to}`,
      permanent: true,
    }));
  },
};

export default nextConfig;
