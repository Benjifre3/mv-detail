// A számított motorháztető cseréje saját fotóra vagy Geminivel készült képre.
// Kell hozzá: content/tisztulas/gepteto-karcos.(png|jpg|webp) és gepteto-polirozott.(png|jpg|webp), azonos beállításból.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";
const sajat = process.argv.includes("--foto"), ki = "public/tisztulas", W = 1600, H = 1200, mer = [640, 1000, 1600];
const keres = (n) => ["png", "jpg", "jpeg", "webp"].map((e) => `content/tisztulas/gepteto-${n}.${e}`).find((f) => existsSync(f));
const par = ["karcos", "polirozott"].map((n) => [n, keres(n)]);
for (const [n, f] of par) if (!f) throw new Error(`Hiányzik: content/tisztulas/gepteto-${n}.png (vagy jpg, webp)`);
// Az EXIF szerinti elforgatás az első lépés, hogy a méretek és a kivágás is az álló képre vonatkozzanak.
const forras = await Promise.all(par.map(([, f]) => sharp(f).rotate().removeAlpha().png({ compressionLevel: 1 }).toBuffer()));
const [a, b] = await Promise.all(forras.map((k) => sharp(k).metadata()));
if (Math.abs(a.width / a.height - b.width / b.height) > .01) throw new Error("A két kép képaránya nem egyezik, így a csúszka két fele elcsúszna.");
// Kivágás (0 és 1 között) és a karcok erősítése a content/tisztulas/gepteto-beallitas.json fájlból. Saját fotóra egyik sem vonatkozik.
const B = "content/tisztulas/gepteto-beallitas.json", cfg = !sajat && existsSync(B) ? JSON.parse(readFileSync(B, "utf8")) : {}, v = cfg.kivagas ?? { x: 0, y: 0, w: 1, h: 1 }, ero = cfg.karcErosites ?? 1;
const nyers = await Promise.all(forras.map((k, i) => { const m = [a, b][i]; return sharp(k).extract({ left: Math.round(m.width * v.x), top: Math.round(m.height * v.y), width: Math.round(m.width * v.w), height: Math.round(m.height * v.h) }).resize(W, H, { fit: "cover" }).raw().toBuffer(); }));
// A karc az, amiben a két kép eltér: ezt a különbséget nagyítjuk, a fények és az élek a helyükön maradnak.
if (ero !== 1) for (let i = 0; i < nyers[0].length; i++) { const d = nyers[0][i] - nyers[1][i]; nyers[0][i] = Math.max(0, Math.min(255, Math.round(nyers[1][i] + d * (d > 0 ? ero : 1)))); }
const kepek = await Promise.all(par.map(async ([n], i) => [n, await sharp(nyers[i], { raw: { width: W, height: H, channels: 3 } }).png().toBuffer()]));
for (const f of readdirSync(ki)) if (f.startsWith("gepteto")) rmSync(`${ki}/${f}`);
for (const [n, k] of kepek) for (const w of mer) { const r = await sharp(k).resize({ width: w }).toBuffer(); await sharp(r).avif({ quality: 58, effort: 6 }).toFile(`${ki}/gepteto-${n}-${w}.avif`); await sharp(r).webp({ quality: 80 }).toFile(`${ki}/gepteto-${n}-${w}.webp`); }
writeFileSync("content/tisztulas/gepteto.json", JSON.stringify({ alt: sajat ? "Motorháztető műhelylámpák alatt" : "Fekete BMW M3 motorházteteje műhelylámpák alatt", szelessegek: mer, width: W, height: H, forras: sajat ? "foto" : "mi", valtozat: Date.now().toString(36) }, null, 2) + "\n");
console.log("Kész. Nézd meg az oldalon, hogy a két fél pontosan fedi-e egymást.");
