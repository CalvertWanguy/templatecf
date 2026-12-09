import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  const name = process.env.NEXT_PUBLIC_BRAND_NAME || "Nom Entreprise";
  return {
    id: "/fidelite/carte",
    name: `${name} · Carte fidélité`,
    short_name: name,
    start_url: "/fidelite/carte",
    scope: "/fidelite/",
    display: "standalone",
    background_color: "#fffaf5",
    theme_color: "#fffaf5",
    icons: [
      { src: "/images/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/images/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
