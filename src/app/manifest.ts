import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jevallene Gym",
    short_name: "Jevallene",
    description: "Workout, lari, nutrisi, dan progres berat badan dalam satu aplikasi.",
    start_url: "/",
    display: "standalone",
    background_color: "#08080a",
    theme_color: "#08080a",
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
