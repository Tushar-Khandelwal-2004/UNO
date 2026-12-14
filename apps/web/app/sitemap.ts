import type { MetadataRoute } from "next";
import { origin, pages } from "./seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.entries(pages).map(([path, page]) => ({
    url: origin + path, lastModified: page.updated,
  }));
}
