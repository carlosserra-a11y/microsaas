import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VoltaAí", short_name: "VoltaAí", start_url: "/app", display: "standalone", lang: "pt-BR",
    background_color: "#fbfaf7", theme_color: "#1f3b2d",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
