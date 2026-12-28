import type { Sql } from "./db";
import type { Kind, Media, Work } from "./types";

export async function getWorks(sql: Sql, o: { kind?: Kind; featured?: boolean; slug?: string; id?: string; all?: boolean } = {}): Promise<Work[]> {
  const works = await sql.query<Omit<Work, "media">>(
    `SELECT w.*, p.name AS package_name FROM works w LEFT JOIN packages p ON p.id=w.package_id
     WHERE ($1::text IS NULL OR w.kind=$1) AND ($2::boolean IS NULL OR w.featured) AND ($3::text IS NULL OR w.slug=$3)
       AND ($4::uuid IS NULL OR w.id=$4) AND ($5::boolean OR w.published) ORDER BY w.sort, w.title`,
    [o.kind ?? null, o.featured ? true : null, o.slug ?? null, o.id ?? null, o.all ?? false]);
  if (!works.length) return [];
  const media = await sql.query<Media & { work_id: string }>(
    `SELECT id,work_id,role,alt,width,height FROM media WHERE work_id = ANY($1::uuid[]) ORDER BY CASE role WHEN 'elotte' THEN 0 WHEN 'utana' THEN 1 ELSE 2 END, sort`,
    [`{${works.map((w) => w.id).join(",")}}`]);
  return works.map((w) => ({ ...w, media: media.filter((m) => m.work_id === w.id) }));
}
export const roleLabel = { elotte: "Előtte", utana: "Utána", reszlet: "Részlet" } as const;
export const wantUrl = (w: Work) => `/idopontfoglalas?${new URLSearchParams({ ...(w.package_id ? { csomag: w.package_id } : {}), munka: w.slug })}`;
