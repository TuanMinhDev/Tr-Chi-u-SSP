import type { MetadataRoute } from "next";

/** Cài ra màn hình chính điện thoại như một app */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trà Chiều SSP",
    short_name: "Trà Chiều",
    description: "Chụp hoá đơn — chia tiền — quét QR chuyển khoản",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf6f1",
    theme_color: "#faf6f1",
    lang: "vi",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
