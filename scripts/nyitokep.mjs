// A nyitókép elkészítése: két kivágás, több méret, AVIF és WebP.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const cfg = JSON.parse(readFileSync("content/nyitokep/beallitas.json", "utf8"));
rmSync("public/nyitokep", { recursive: true, force: true });
mkdirSync("public/nyitokep", { recursive: true });

const sizes = { allo: [640, 900, 1290], fekvo: [1080, 1600, 2560] };
const roles = cfg.mod === "par" ? ["utana", "elotte"] : ["utana"];
const out = { mod: cfg.mod, alt: cfg.alt, kepek: {}, valtozat: Date.now().toString(36) };

for (const role of roles) {
  const src = await sharp(readFileSync(`content/nyitokep/${role}.jpg`)).rotate().toBuffer({ resolveWithObject: true });
  for (const cut of ["allo", "fekvo"]) {
    const c = cfg[cut], { width: W, height: H } = src.info;
    const area = { left: Math.round(c.x * W), top: Math.round(c.y * H), width: Math.floor(c.w * W), height: Math.floor(c.h * H) };
    area.width = Math.min(area.width, W - area.left); area.height = Math.min(area.height, H - area.top);
    // Kis forrásnál legfeljebb 1,8-szoros nagyítás: ennél több már csak fájlméret.
    const widths = sizes[cut].filter((w, i) => i === 0 || w <= area.width * 1.8);
    for (const w of widths) {
      let img = sharp(src.data).extract(area).resize({ width: w, kernel: "lanczos3" });
      if (w > area.width) img = img.sharpen({ sigma: 1.1, m1: 0.4, m2: 1.6 });
      const buf = await img.toBuffer();
      await sharp(buf).avif({ quality: 52, effort: 6 }).toFile(`public/nyitokep/${role}-${cut}-${w}.avif`);
      await sharp(buf).webp({ quality: 74 }).toFile(`public/nyitokep/${role}-${cut}-${w}.webp`);
    }
    out.kepek[`${role}-${cut}`] = { widths, width: area.width, height: area.height };
    if (widths.at(-1) < sizes[cut].at(-1)) console.warn(`${role} (${cut}): a forrás csak ${area.width} px széles, nagyobb eredeti kellene.`);
  }
}
writeFileSync("config/nyitokep.json", JSON.stringify(out, null, 2) + "\n");
console.log("Kész:", JSON.stringify(out.kepek));
