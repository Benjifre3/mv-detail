import type { MetadataRoute } from "next";
import { isLive, siteUrl } from "@/lib/env";
export const dynamic = "force-dynamic";
/** Élesítés előtt a noindex fejléc tart távol: azt a robotnak látnia kell, ezért itt nem tiltjuk le. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/admin", "/api/", "/foglalas/"] }, ...(isLive() ? { sitemap: `${siteUrl()}/sitemap.xml` } : {}) };
}
