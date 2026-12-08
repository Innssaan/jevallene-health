import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jevallene Health",
    short_name: "Jevallene",
    description: "Latihan, makan, skincare, gaya, dan progres glow up dalam satu aplikasi.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0f19",
    theme_color: "#0a0f19",
    lang: "id",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Catat berat", url: "/progress?log=1" },
      { name: "Catat makanan", url: "/nutrition" },
      { name: "Mulai lari", url: "/running/live" },
    ],
  };
}
