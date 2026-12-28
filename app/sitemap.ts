import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { isLive, siteUrl } from "@/lib/env";
import { getWorks } from "@/lib/works";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isLive()) return [];
  const works = await getWorks(await db());
  return ["", "/referenciak", "/csomagok", "/idopontfoglalas", "/kapcsolat", ...works.map((w) => `/referenciak/${w.slug}`)].map((p) => ({ url: siteUrl() + p }));
}
