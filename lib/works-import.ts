import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { Sql } from "./db";
import { normalizeImage, type Box } from "./images";

const box = z.tuple([z.number(), z.number(), z.number(), z.number()]);
const file = z.object({
  cim: z.string(), auto: z.string().default(""), kategoria: z.enum(["belso", "kulso", "polirozas"]),
  csomag: z.string().nullable().default(null), marka: z.enum(["mv", "tars"]).default("mv"),
  problema: z.string().default(""), munka: z.string().default(""), video: z.string().nullable().default(null),
  minta: z.boolean().default(true), kiemelt: z.boolean().default(false), sorrend: z.number().default(0),
  /** Kép neve -> leírás vakoknak és keresőknek */
  leirasok: z.record(z.string(), z.string()).default({}),
  /** Kép neve -> kitakarandó téglalapok (rendszám, arc): [x, y, szélesség, magasság], 0 és 1 közötti arányban */
  takaras: z.record(z.string(), z.array(box)).default({}),
  /** Azok a képek, amelyek nem valódi állapotot mutatnak. A feliratukban ott áll, hogy illusztráció. */
  illusztracio: z.array(z.string()).default([]),
});

export const worksDir = () => path.join(process.cwd(), "content", "referenciak");

/**
 * Beolvassa a content/referenciak mappát. Almappánként egy munka: adatok.json és képek
 * (elotte-1.jpg, utana-1.jpg, reszlet-1.jpg). Ha a mappában van kép, lecseréli a munka addigi képeit.
 */
export async function importWorks(sql: Sql): Promise<{ works: number; images: number }> {
  let works = 0, images = 0;
  const dirs = await readdir(worksDir(), { withFileTypes: true }).catch(() => []);
  for (const d of dirs.filter((x) => x.isDirectory())) {
    const dir = path.join(worksDir(), d.name);
    const raw = await readFile(path.join(dir, "adatok.json"), "utf8").catch(() => null);
    if (!raw) continue;
    const f = file.parse(JSON.parse(raw));
    const [{ id }] = await sql.query<{ id: string }>(
      `INSERT INTO works (slug,title,car,kind,package_id,brand,problem,done,video_url,sample,featured,sort)
       VALUES ($1,$2,$3,$4,(SELECT id FROM packages WHERE id=$5),$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (slug) DO UPDATE SET title=$2,car=$3,kind=$4,package_id=EXCLUDED.package_id,brand=$6,problem=$7,done=$8,
         video_url=$9,sample=$10,featured=$11,sort=$12 RETURNING id`,
      [d.name, f.cim, f.auto, f.kategoria, f.csomag, f.marka, f.problema, f.munka, f.video, f.minta, f.kiemelt, f.sorrend]);
    works++;

    const pics = (await readdir(dir)).filter((n) => /^(elotte|utana|reszlet)[-_ ]?\d*\.(jpe?g|png|webp)$/i.test(n)).sort();
    if (!pics.length) continue;
    await sql.query("DELETE FROM media WHERE work_id=$1", [id]);
    for (const [i, name] of pics.entries()) {
      const role = /^elotte/i.test(name) ? "elotte" : /^utana/i.test(name) ? "utana" : "reszlet";
      const masks: Box[] = (f.takaras[name] ?? []).map(([x, y, w, h]) => ({ x, y, w, h }));
      const img = await normalizeImage(await readFile(path.join(dir, name)), 2880, 88, masks);
      const alt = f.leirasok[name] ?? `${f.cim}, ${role === "elotte" ? "előtte" : role === "utana" ? "utána" : "részlet"}`;
      await sql.query("INSERT INTO media (work_id,role,alt,width,height,data,sort,illustration) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
        [id, role, alt, img.width, img.height, img.data, i, f.illusztracio.includes(name)]);
      images++;
    }
  }
  return { works, images };
}
