import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PlayUNO", short_name: "PlayUNO", start_url: "/",
    theme_color: "#000000", background_color: "#000000", display: "standalone",
    icons: [192, 512].map(size => ({
      src: "/icon-" + size + ".png", sizes: size + "x" + size, type: "image/png", purpose: "any",
    })),
  };
}
