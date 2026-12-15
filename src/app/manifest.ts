import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "A6Class — Ngôi nhà số Lớp 12A6",
    short_name: "A6Class",
    description: "Nền tảng quản lý lớp học, thi đua và điểm rèn luyện Lớp 12A6",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#FFFBFD",
    theme_color: "#F472B6",
    icons: [
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
