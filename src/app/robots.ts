import type { MetadataRoute } from "next";

/**
 * Intentionally omits ADMIN_PATH_SEGMENT so crawlers/attackers cannot discover
 * the obfuscated admin URL via robots.txt.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/"],
      },
    ],
  };
}
