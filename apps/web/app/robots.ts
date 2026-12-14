import type { MetadataRoute } from "next";
import { origin } from "./seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/room/", "/rooms/", "/api/", "/socket.io/", "/proof/"] },
    sitemap: origin + "/sitemap.xml",
  };
}
