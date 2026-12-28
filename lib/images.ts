import sharp from "sharp";

export type Box = { x: number; y: number; w: number; h: number };
const ALLOWED = new Set(["jpeg", "png", "webp"]);
export class ImageError extends Error {}

/**
 * Feltöltött kép ellenőrzése és újrakódolása. A fájl tényleges tartalmát nézi, nem a nevét.
 * Az újrakódolás eldobja a metaadatokat is, köztük a telefon GPS-helyét.
 */
export async function normalizeImage(input: Buffer, maxEdge: number, quality: number, masks: Box[] = []) {
  let meta;
  try { meta = await sharp(input, { limitInputPixels: 80_000_000 }).metadata(); }
  catch { throw new ImageError("A fájl nem olvasható képként."); }
  if (!meta.format || !ALLOWED.has(meta.format)) throw new ImageError("Csak JPG, PNG vagy WebP kép tölthető fel.");

  const base = await sharp(input, { limitInputPixels: 80_000_000 })
    .rotate().resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#0A0A0B" }).png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
  const { width, height } = base.info;

  // A kijelölt részeket (rendszám, arc) durva kockákra bontja: a mentett képből nem állítható vissza.
  const overlays = [];
  for (const m of masks) {
    const left = Math.max(0, Math.floor(m.x * width)), top = Math.max(0, Math.floor(m.y * height));
    const w = Math.min(width - left, Math.ceil(m.w * width)), h = Math.min(height - top, Math.ceil(m.h * height));
    if (w < 2 || h < 2) continue;
    const cut = await sharp(base.data).extract({ left, top, width: w, height: h }).toBuffer();
    const tiny = await sharp(cut).resize(Math.min(5, w), Math.min(3, h), { fit: "fill" }).toBuffer();
    overlays.push({ input: await sharp(tiny).resize(w, h, { fit: "fill", kernel: "cubic" }).blur(Math.max(1, w / 16)).toBuffer(), left, top });
  }
  const data = await sharp(base.data).composite(overlays).webp({ quality }).toBuffer();
  return { data, width, height };
}
