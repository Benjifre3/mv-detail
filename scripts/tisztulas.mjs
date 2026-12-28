// A tisztuló autó képei. Bemenet: a saját fotó, a körvonala és a content/tisztulas/beallitas.json.
// Kimenet: public/tisztulas/tiszta-* (eredeti autó + árnyék), koszos-* (ugyanaz, számított kosszal), sorrend.webp (mi mikor tisztul, milyen vastag a kosz).
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import sharp from "sharp";

const auto = JSON.parse(readFileSync("content/nyito-auto/beallitas.json", "utf8"));
const cfg = JSON.parse(readFileSync("content/tisztulas/beallitas.json", "utf8"));
const N = 2, K = cfg.kivagas, W = K.w * N, H = K.h * N, PX = W * H;
const FOTO = "content/nyito-auto/foto.png", W0 = 1276, H0 = 718;
const sima = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---- véletlen és zaj, mindig ugyanaz az eredmény ---- */
let mag = 20261228; const rnd = () => { mag = (mag + 0x6d2b79f5) | 0; let t = Math.imul(mag ^ (mag >>> 15), 1 | mag); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const hs = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const zaj = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(hs(X, Y, s), hs(X + 1, Y, s), u), mix(hs(X, Y + 1, s), hs(X + 1, Y + 1, s), u), v); };
const fbm = (x, y, s, o = 5) => { let r = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { r += a * zaj(x, y, s + i * 17); t += a; a *= .5; x = x * 2.03 + 11.3; y = y * 2.03 + 7.7; } return r / t; };

/* ---- maszkok a fotó koordinátáiban ---- */
const rajz = async (belso, blur = 0) => {
  let s = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${K.x} ${K.y} ${K.w} ${K.h}"><rect x="0" y="0" width="${W0}" height="${H0}"/>${belso}</svg>`)).removeAlpha();
  if (blur) s = s.blur(blur);
  return s.extractChannel(0).raw().toBuffer();
};
const ut = (d, fill = "#fff") => `<path d="${d}" fill="${fill}"/>`;
// Elmosás lebegőpontosan (három dobozszűrő): a sharp 16 bites elmosása pontatlan.
const elmos = (f32, sigma) => {
  let a = Float32Array.from(f32), b = new Float32Array(PX); const r = Math.max(1, Math.round(sigma));
  const ut1 = (be, ki, n, m, lep, sorlep) => { for (let j = 0; j < m; j++) { const o = j * sorlep; let sum = 0; for (let k = -r; k <= r; k++) sum += be[o + cl(k, 0, n - 1) * lep]; for (let i = 0; i < n; i++) { ki[o + i * lep] = sum / (2 * r + 1); sum += be[o + Math.min(n - 1, i + r + 1) * lep] - be[o + Math.max(0, i - r) * lep]; } } };
  for (let k = 0; k < 3; k++) { ut1(a, b, W, H, 1, W); ut1(b, a, H, W, W, 1); }
  return a;
};

const t = cfg.talaj, talajY = (x) => { const i = cl(t.findIndex((v) => v[0] >= x) < 0 ? t.length - 1 : t.findIndex((v) => v[0] >= x), 1, t.length - 1), [a, b] = [t[i - 1], t[i]]; return a[1] + ((b[1] - a[1]) * cl((x - a[0]) / (b[0] - a[0]))); };
// A küszöb alatti sötét sáv nem autó, hanem a régi padló árnyéka: ott az új árnyék veszi át.
const alj = "M262 446 290 452 330 462 420 508 531 560 556 578 560 700 200 700 200 470 232 450Z";
const forma = Uint8Array.from(await rajz(ut(auto.auto) + ut(alj, "#000"), .9));
const tompit = await rajz(ut(auto.tompit), 5);

/* ---- az autó a világos műhely fényében: ugyanazok a képpontok, kicsit megemelve ---- */
const nyers = await sharp(FOTO).removeAlpha().resize(W0 * N, H0 * N, { kernel: "lanczos3" }).sharpen({ sigma: 1, m1: .3, m2: 1.1 }).extract({ left: K.x * N, top: K.y * N, width: W, height: H }).raw().toBuffer();
const fenyel = (be, ki) => { for (let i = 0; i < PX; i++) {
  let r = be[i * 3] / 255, g = be[i * 3 + 1] / 255, b = be[i * 3 + 2] / 255;
  const l = .3 * r + .59 * g + .11 * b, q = tompit[i] / 255;
  r = mix(r, l * .3, q); g = mix(g, l * .3, q); b = mix(b, l * .34, q);
  const emel = (v, a) => cl(a + (1 - a) * Math.pow(v, .84) * 1.03);
  ki[i * 3] = emel(r, .012); ki[i * 3 + 1] = emel(g, .015); ki[i * 3 + 2] = emel(b, .02);
} return ki; };
const tiszta = fenyel(nyers, new Float32Array(PX * 3));
const fenyMap = new Float32Array(PX); for (let i = 0; i < PX; i++) fenyMap[i] = .3 * tiszta[i * 3] + .5 * tiszta[i * 3 + 1] + .35 * tiszta[i * 3 + 2];
const lagyFeny = await elmos(fenyMap, 16);
const csat = async (k, s) => { const f = new Float32Array(PX); for (let i = 0; i < PX; i++) f[i] = tiszta[i * 3 + k]; return elmos(f, s); };
const homaly = await Promise.all([0, 1, 2].map((k) => csat(k, 5)));

/* ---- részek ---- */
const nevek = cfg.mosasiSorrend, cimke = new Uint8Array(PX).fill(255);
const R = {}; for (const [n, d] of Object.entries(cfg.reszek)) R[n] = await rajz(ut(d), 1.2);
const elso = ["elsokerek", "hatsokerek", "tukor", "oldaluveg", "szelvedo", "lampa", "teto", "gepteto", "kuszob", "sarvedo"];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, fx = K.x + x / N, fy = K.y + y / N;
  // A részek határa kicsit szabálytalan, mint amikor kézzel mosnak.
  const j = cl(y + Math.round((fbm(fx / 9, fy / 9, 301, 3) - .5) * 16), 0, H - 1) * W + cl(x + Math.round((fbm(fx / 9, fy / 9, 317, 3) - .5) * 16), 0, W - 1);
  let n = elso.find((k) => R[k][k.endsWith("kerek") ? i : j] > 127);
  n ??= fy < 200 && fx > 320 && fx < 740 ? "teto" : fy < 322 && ((fx > 445 && fx < 508) || (fx > 680 && fy < 285)) ? "szelvedo" : fx < 311 + (fy > 380 ? (fy - 380) * .4 : 0) ? "hatso" : fx < 489 ? "ajto" : fx < 690 && fy > 322 ? "sarvedo" : fy < 330 && fx < 560 ? "ajto" : "lokos";
  cimke[i] = nevek.indexOf(n);
}

/* ---- kosz: por, sóhártya, sárfröccs, lefolyások, vízfoltok ---- */
const POR = [184, 174, 156], SAR = [136, 115, 88], SAR2 = [84, 69, 53];
// rész: [porfilm, a felület megvilágítása]
const alap = { teto: [.5, .98], oldaluveg: [.42, .78], tukor: [.45, .85], szelvedo: [.5, .86], hatso: [.44, .74], ajto: [.4, .66], gepteto: [.5, .95], sarvedo: [.42, .78], lampa: [.36, .9], lokos: [.46, .78], kuszob: [.72, .6], hatsokerek: [.54, .58], elsokerek: [.5, .66] };
const film0 = new Float32Array(PX), feny0 = new Float32Array(PX);
for (let i = 0; i < PX; i++) { const a = alap[nevek[cimke[i]]]; film0[i] = a[0]; feny0[i] = a[1]; }
const filmL = await elmos(film0, 3), fenyL = await elmos(feny0, 7);

// Vastagság: külön rétegben gyűjtjük a sárcseppeket (fedés és szín).
const sar = new Float32Array(PX), sarSzin = new Float32Array(PX), sarFeny = new Float32Array(PX);
const csepp = (fx, fy, r, nyul, szog, fed, szin) => { // fotó-koordináták
  const cx = (fx - K.x) * N, cy = (fy - K.y) * N, a = r * N * nyul, b = r * N, m = Math.ceil(a + 2), c = Math.cos(szog), s = Math.sin(szog), alak = rnd() * 100;
  for (let y = Math.max(0, Math.floor(cy - m)); y <= Math.min(H - 1, cy + m); y++) for (let x = Math.max(0, Math.floor(cx - m)); x <= Math.min(W - 1, cx + m); x++) {
    const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / a, v = (-dx * s + dy * c) / b;
    let d = Math.hypot(u, v); if (d > 1.4) continue;
    if (b > 2) d += (zaj(alak + u * 2.2, alak + v * 2.2, 5) - .5) * .7;
    const f = fed * (1 - sima(1 - Math.min(.7, 1 / b), 1.02, d)); if (f <= 0) continue;
    const i = y * W + x; if (f > sar[i]) { sarSzin[i] = szin; sarFeny[i] = b > 1.6 ? cl(-.5 * v - .2 * u, -1, 1) * Math.min(1, d) : 0; } sar[i] = 1 - (1 - sar[i]) * (1 - f);
  }
};
const meret = (min, max, k = 2.4) => min * Math.pow(1 - rnd() * (1 - Math.pow(max / min, 1 - k)), 1 / (1 - k));
const HATRA = [-.92, -.39];
// Az első kerék hátrafelé szórja a sarat az ajtó aljára és a küszöbre.
for (let i = 0; i < 9500; i++) {
  const u = -Math.log(1 - rnd()) * 95, v = Math.abs(gauss()) * (16 + u * .27) - 20, r = meret(.3, 2.6) * (1 - .4 * cl(u / 300));
  if (u > 330) continue;
  csepp(541 + HATRA[0] * u + gauss() * 3, 545 + HATRA[1] * u - v, r, 1 + rnd() * 1.3, Math.atan2(HATRA[1], HATRA[0]) + .35 + gauss() * .35, .45 + .5 * rnd(), rnd());
}
for (let i = 0; i < 2600; i++) { const a = -1.9 + gauss() * .8, d = 2 + -Math.log(1 - rnd()) * 13; csepp(230 + Math.cos(a) * (36 + d) * .75, 380 + Math.sin(a) * (66 + d), meret(.3, 1.9), 1 + rnd(), a, .4 + .5 * rnd(), rnd()); }
for (let i = 0; i < 2600; i++) csepp(196 + Math.abs(gauss()) * 24, 330 - Math.abs(gauss()) * 40 + gauss() * 8, meret(.3, 1.7), 1 + rnd() * .8, -1.2 + gauss() * .4, .35 + .5 * rnd(), rnd());
// Az első kerékjárat pereme és fölötte a sárvédő.
for (let i = 0; i < 2400; i++) { const a = -Math.PI * (.12 + .8 * rnd()), d = -Math.log(1 - rnd()) * 11; csepp(612 + Math.cos(a) * (84 + d), 508 + Math.sin(a) * (92 + d), meret(.3, 1.8), 1 + rnd() * .8, a, .35 + .5 * rnd(), rnd()); }
// Lökhárító: az előttünk járó kocsik fröccse, lent sűrűbb.
for (let i = 0; i < 9000; i++) { const fx = 690 + rnd() * 385, g = talajY(fx), v = Math.abs(gauss()) * 72; csepp(fx, g - v, meret(.28, 2.1, 2.7), 1 + rnd() * .6, -1.4 + gauss() * .5, .35 + .5 * rnd(), rnd()); }
// Oldal, motorháztető, szélvédő: elszórt pöttyök.
for (let i = 0; i < 5200; i++) { const fx = 200 + rnd() * 340, v = -Math.log(1 - rnd()) * 60; csepp(fx, talajY(fx) - 14 - v, meret(.28, 1.6, 2.8), 1 + rnd() * .7, -.6 + gauss() * .5, .3 + .5 * rnd(), rnd()); }
for (let i = 0; i < 3600; i++) csepp(500 + rnd() * 560, 270 + rnd() * 200, meret(.25, 1.15, 3), 1 + rnd() * .3, rnd() * 3, .22 + .4 * rnd(), .5 + rnd() * .5);
for (let i = 0; i < 1500; i++) csepp(330 + rnd() * 470, 165 + rnd() * 150, meret(.25, .95, 3), 1 + rnd() * .3, rnd() * 3, .2 + .35 * rnd(), .5 + rnd() * .5);

// Beszáradt esőcseppek: halvány porkarikák a vízszintes felületeken és az üvegen.
const karika = new Float32Array(PX);
for (let i = 0; i < 5200; i++) {
  const fx = 290 + rnd() * 760, fy = 165 + rnd() * 270, lap = fy < 330 ? .62 : .72, r = meret(.6, 2.6, 2.6) * N, cx = (fx - K.x) * N, cy = (fy - K.y) * N, e = .1 + .3 * rnd();
  for (let y = Math.max(0, Math.floor(cy - r - 1)); y <= Math.min(H - 1, cy + r + 1); y++) for (let x = Math.max(0, Math.floor(cx - r - 1)); x <= Math.min(W - 1, cx + r + 1); x++) {
    const d = Math.hypot(x - cx, (y - cy) / lap) / r; if (d > 1.15) continue;
    karika[y * W + x] += e * (sima(.62, .92, d) * (1 - sima(.95, 1.12, d)) - .55 * (1 - sima(.55, .85, d)));
  }
}

// Egyenként lefutó, elkeskenyedő vízcsíkok: ahol a víz lefolyt, vékonyabb a por, a széle világosabb.
const csik = new Float32Array(PX);
for (let i = 0; i < 520; i++) {
  const elol = rnd() < .45, fx = elol ? 690 + rnd() * 380 : 205 + rnd() * 420, g = talajY(fx), top = g - (elol ? 60 + rnd() * 110 : 90 + rnd() * 130), hossz = 18 + rnd() * rnd() * 130, sz = (.5 + 1.1 * rnd() * rnd()) * N, e = .06 + .3 * rnd() * rnd(), cs = rnd() * 90;
  for (let y = Math.max(0, Math.round((top - K.y) * N)); y < Math.min(H, (top + hossz - K.y) * N); y++) {
    const u = (y / N + K.y - top) / hossz, cx = (fx - K.x) * N + (zaj(cs, y / 46, 7) - .5) * 5, w = sz * (1 + .6 * u), er = e * sima(0, .2, u) * (1 - sima(.8, 1, u));
    for (let x = Math.max(0, Math.floor(cx - w * 2.4)); x <= Math.min(W - 1, cx + w * 2.4); x++) { const d = Math.abs(x - cx) / w; csik[y * W + x] += er * (-(1 - sima(.6, 1.1, d)) + .45 * sima(.9, 1.3, d) * (1 - sima(1.5, 2.3, d))); }
  }
}
const torles = await rajz(ut(cfg.torlonyom), 2.4), mely = await rajz(ut(cfg.melyedes) + ut(cfg.reszek.belso) + ut(cfg.rendszam, "#000"), 5);
const reszlet = elmos(fenyMap, 2.2), uveg = elmos(Float32Array.from(cimke, (c) => +(nevek[c] === "szelvedo" || nevek[c] === "oldaluveg")), 1);

const koszos = new Float32Array(PX * 3), vastag = new Float32Array(PX);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x; if (!forma[i]) continue;
  const fx = K.x + x / N, fy = K.y + y / N, nev = nevek[cimke[i]], h = talajY(fx) - fy;
  const fekvo = nev === "teto" || nev === "gepteto" || nev === "szelvedo", kerek = nev.endsWith("kerek"), G = mely[i] / 255;
  const gx = fx + 26 * fbm(fx / 40, fy / 34, 211, 3), gy = fy + 22 * fbm(fx / 37, fy / 30, 223, 3), nagy = fbm(gx / 120, gy / 74, 3), kozep = fbm(gx / 11 + gy / 60, gy / 9 - gx / 50, 31), finom = fbm(fx / 1.7, fy / 1.7, 57, 3), szemcse = hs(x, y, 99);
  let f = filmL[i];
  if (!fekvo && !kerek) f += .29 * sima(135, 10, h + (nagy - .5) * 70);
  f *= .56 + .66 * nagy + .22 * kozep;
  f *= .84 + .26 * finom + .08 * szemcse;
  if (!fekvo && !kerek) f *= 1 + cl(csik[i], -.42, .3) * .8;
  f *= 1 + ((fekvo ? fbm((fx + fy * .7) / 9, (fy - fx * .3) / 60, 71, 4) : fbm(fx / 7, fy / 70, 83, 4)) - .5) * .42;
  if (fekvo || nev === "oldaluveg") f += cl(karika[i], -.12, .24) * .42;
  // Az ablaktörlő nyoma: ahol járt, ott csak vékony, ívesen elkent hártya maradt.
  if (nev === "szelvedo") {
    const d = Math.hypot((fx - 640) / 1.5, fy - 330), T = (torles[i] / 255) * (.8 + .2 * fbm(d / 1.6, fx / 160, 12, 3));
    f = mix(f * 1.12, f * .26, T); sar[i] *= 1 - .9 * T;
  }
  if (nev === "lampa") f *= 1 - .5 * sima(.4, .8, reszlet[i]);
  f = cl(f * (1 - .3 * G), 0, .78);
  // Rászáradt sárkéreg a legalsó részen.
  const kereg = fekvo || nev === "oldaluveg" ? 0 : sima(.56, .74, fbm(fx / 6, fy / 5, 101) * .8 + .42 * sima(60, 0, h) - (kerek ? .14 : 0)) * sima(80, 18, h) * (kerek ? .3 : .46);
  const s = cl(sar[i] * (kerek ? .5 : 1) * (1 - .6 * G)), kr = kereg * (.6 + .6 * finom) * (1 - .7 * G);
  // A por a karosszéria fényét követi: a hajlatokban sötétebb, a fény felé néző részen világosabb.
  const L = fenyL[i] * (.62 + .46 * sima(0, .42, lagyFeny[i]) + .3 * sima(0, .3, reszlet[i])) * (1 - .42 * G) * mix(1, .8, uveg[i]);
  const tomor = 1 - (1 - f) * (1 - s) * (1 - kr);
  vastag[i] = cl(.5 * tomor + .4 * s + .4 * kr);
  for (let k = 0; k < 3; k++) {
    const c = tiszta[i * 3 + k];
    // A por elveszi a tükröződést: alatta tompább a fényezés.
    let v = mix(c, mix(homaly[k][i], c, .5) * .88, Math.min(1, f * 1.3));
    v = mix(v, (POR[k] / 255) * L * (.88 + .24 * kozep), f);
    v = mix(v, (mix(SAR2[k], SAR[k], .2 + .8 * finom) / 255) * (L + .1), kr);
    const szin = mix(SAR2[k], mix(SAR[k], POR[k], .5), sarSzin[i]) / 255;
    v = mix(v, szin * (L + .12) * (1 + .3 * sarFeny[i]), s);
    koszos[i * 3 + k] = cl(v);
  }
}

/* ---- csere: ha van content/tisztulas/koszos-kep.png (például Geminivel készült), az lép a számított kosz helyére, csak az autó körvonalán belül ---- */
const CSERE = ["png", "jpg", "jpeg", "webp"].map((e) => `content/tisztulas/koszos-kep.${e}`).find((f) => existsSync(f));
if (CSERE) {
  const m = await sharp(CSERE).metadata();
  if (Math.abs(m.width / m.height - W0 / H0) > .02) throw new Error(`A ${CSERE} képaránya más (${m.width}×${m.height}). A foto.png arányában kell: ${W0}×${H0}.`);
  const el = async (f) => { const g = await sharp(f).removeAlpha().resize(W0, H0, { fit: "fill" }).greyscale().blur(1.2).extractChannel(0).raw().toBuffer(), o = new Float32Array(W0 * H0); for (let y = 1; y < H0 - 1; y++) for (let x = 1; x < W0 - 1; x++) { const i = y * W0 + x; o[i] = Math.min(60, Math.hypot(g[i + 1] - g[i - 1], g[i + W0] - g[i - W0])); } return o; };
  // Negyedenként megkeressük, mennyit csúszott az autó az eredetihez képest.
  const a = await el(FOTO), b = await el(CSERE), hiba = [];
  for (const [nev, x0, y0, x1, y1] of [["bal hátsó", 210, 190, 430, 440], ["szélvédő", 440, 170, 800, 330], ["első kerék", 540, 400, 700, 620], ["orr", 700, 380, 1060, 600]]) {
    let jo = [-1, 0, 0]; const pont = (dx, dy) => { let sab = 0, sa = 0, sb = 0; for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const p = a[y * W0 + x], q = b[(y + dy) * W0 + x + dx]; sab += p * q; sa += p * p; sb += q * q; } return sab / Math.sqrt(sa * sb + 1); };
    for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) { const p = pont(dx, dy); if (p > jo[0]) jo = [p, dx, dy]; }
    console.log(`Illeszkedés, ${nev}: ${jo[1]}, ${jo[2]} képpont, egyezés ${jo[0].toFixed(2)}`);
    if (Math.hypot(jo[1], jo[2]) > 2.5 || jo[0] < .45) hiba.push(nev);
  }
  if (hiba.length) throw new Error(`A ${CSERE} nem fedi az eredeti autót itt: ${hiba.join(", ")}. Kérj új képet, vagy töröld a fájlt, és marad a számított kosz.`);
  const g = await sharp(CSERE).removeAlpha().resize(W0 * N, H0 * N, { fit: "fill", kernel: "lanczos3" }).extract({ left: K.x * N, top: K.y * N, width: W, height: H }).raw().toBuffer();
  fenyel(g, koszos); // ugyanaz a megvilágítás, mint a tiszta autón, különben tisztuláskor a fény is ugrana
  // A kosz vastagsága itt a képből jön: ahol a felület barnább lett (a piros nőtt a kékhez képest), ott több a sár, és később enged.
  const barna = new Float32Array(PX);
  for (let i = 0; i < PX; i++) if (forma[i]) barna[i] = Math.max(0, (koszos[i * 3] - koszos[i * 3 + 2]) - (tiszta[i * 3] - tiszta[i * 3 + 2]));
  const b2 = elmos(barna, 1.5), rend = Float32Array.from(b2.filter((_, i) => forma[i] > 200)).sort(), felso = rend[Math.floor(rend.length * .95)] || 1;
  for (let i = 0; i < PX; i++) vastag[i] = forma[i] ? cl(.2 + .75 * (b2[i] / felso)) : 0;
}

/* ---- mi mikor tisztul: részről részre, azon belül föntről lefelé, egyenletes területtel ---- */
const helyi = new Float32Array(PX);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, fx = K.x + x / N, fy = K.y + y / N, n = nevek[cimke[i]];
  const irany = { teto: fx + fy * .8, oldaluveg: fx * .8 + fy, szelvedo: fx * .55 + fy, gepteto: fx * .5 + fy, hatso: fy + fx * .35, lokos: fy + fx * .3, lampa: fx * .6 + fy, kuszob: fx + fy * .4, hatsokerek: fy, elsokerek: fy }[n] ?? fy + fx * .22;
  helyi[i] = irany + (fbm(fx / 26, fy / 20, 131) - .5) * 100 + (fbm(fx / 3.2, fy / 26, 151, 4) - .5) * 34;
}
const benn = []; for (let i = 0; i < PX; i++) if (forma[i] > 20) benn.push(i);
const ossz = benn.length, sor = new Float32Array(PX); let eddig = 0;
nevek.forEach((_, c) => {
  const p = benn.filter((i) => cimke[i] === c).sort((a, b) => helyi[a] - helyi[b]), ter = p.length / ossz, elo = c ? Math.min(.035, ter * .5) : 0;
  p.forEach((i, r) => { sor[i] = eddig - elo + (ter + elo) * (r / p.length); }); eddig += ter;
});
// Az ajtó és a sárvédő között a víz átfolyik: a sorrend itt fokozatosan vált, különben egyenes vágás látszana.
{
  const old = new Set(["hatso", "ajto", "sarvedo"].map((n) => nevek.indexOf(n))), be = Float32Array.from(cimke, (c, i) => +(old.has(c) && forma[i] > 20));
  const s2 = elmos(sor.map((v, i) => v * be[i]), 44), w2 = elmos(be, 44);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!be[i]) continue;
    const fx = K.x + x / N, fy = K.y + y / N, k = 1 - sima(28, 62, Math.abs(fx - 489 + (fbm(fx / 30, fy / 24, 401, 3) - .5) * 40));
    sor[i] = mix(sor[i], s2[i] / w2[i] + (fbm(fx / 14, fy / 34, 419, 4) - .5) * .14, k);
  }
}
for (let i = 0; i < PX; i++) if (forma[i] <= 20) sor[i] = 1;
const sorL = elmos(sor, 2.4), rang = new Float32Array(PX);
benn.sort((a, b) => sorL[a] - sorL[b]).forEach((i, r) => { rang[i] = r / ossz; });

/* ---- árnyék és halvány tükröződés a padlón ---- */
const folt = "M226 440 252 451 330 470 420 508 540 566 600 610 640 628 690 616 800 616 905 611 1000 570 1074 538 1060 470 900 430 500 380 260 380Z";
const arny = await Promise.all([[2.5, 0], [11, 3], [34, 10], [80, 22]].map(([s, dy]) => rajz(`<g transform="translate(0 ${dy})">${ut(folt)}</g>`, s * N)));
const kerekek = await rajz(`<ellipse cx="250" cy="449" rx="18" ry="4" fill="#fff"/><ellipse cx="652" cy="622" rx="38" ry="6" fill="#fff" transform="rotate(4 652 622)"/>`, 7);
const tuk = new Float32Array(PX * 3);
for (let x = 0; x < W; x++) { const g = Math.round((talajY(K.x + x / N) - K.y) * N); for (let y = Math.max(0, g); y < H; y++) { const j = (2 * g - y) * W + x; if (j >= 0 && forma[j] > 200) for (let k = 0; k < 3; k++) tuk[(y * W + x) * 3 + k] = tiszta[j * 3 + k] + .02; } }
const tukL = await Promise.all([0, 1, 2].map((k) => { const f = new Float32Array(PX); for (let i = 0; i < PX; i++) f[i] = tuk[i * 3 + k]; return elmos(f, 7); }));

const rgba = (src) => { // autó az árnyék fölött, átlátszó háttérrel
  const o = Buffer.alloc(PX * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, m = forma[i] / 255, fx = K.x + x / N, d = K.y + y / N - talajY(fx);
    let a = 1 - (1 - .8 * (arny[0][i] / 255)) * (1 - .5 * (arny[1][i] / 255)) * (1 - .3 * (arny[2][i] / 255)) * (1 - .16 * (arny[3][i] / 255)) * (1 - .8 * (kerekek[i] / 255));
    a *= Math.min(sima(0, 90, x), sima(W, W - 90, x), sima(H, H - 70, y), 1);
    const tr = d > 0 ? .3 * (1 - sima(0, 75, d)) : 0, S = [.05, .053, .06].map((c, k) => mix(c, cl(tukL[k][i] * 1.1), tr)), A = m + a * (1 - m);
    for (let k = 0; k < 3; k++) o[i * 4 + k] = Math.round(255 * cl(A ? (src[i * 3 + k] * m + S[k] * a * (1 - m)) / A : 0));
    o[i * 4 + 3] = Math.round(cl(A + (m ? 0 : (hs(x, y, 5) + hs(x, y, 6) - 1) * .006)) * 255); // finom szemcse, hogy az árnyék ne legyen csíkos
  }
  return o;
};

const ki = "public/tisztulas"; mkdirSync(ki, { recursive: true });
for (const f of readdirSync(ki)) if (/^(tiszta|koszos|sorrend)/.test(f)) rmSync(`${ki}/${f}`);
const raw = { raw: { width: W, height: H, channels: 4 } };
for (const [nev, adat] of [["tiszta", rgba(tiszta)], ["koszos", rgba(koszos)]]) for (const w of cfg.szelessegek) {
  const b = await sharp(adat, raw).resize({ width: w }).png().toBuffer();
  const q = nev === "tiszta" ? 60 : 58;
  await sharp(b).avif({ quality: w > 1500 ? q + 2 : q + 8, effort: 6 }).toFile(`${ki}/${nev}-${w}.avif`);
  await sharp(b).webp({ quality: w > 1500 ? 74 : 80, alphaQuality: 60, effort: 6 }).toFile(`${ki}/${nev}-${w}.webp`);
}
// Szürke kép, két fél egymás alatt: fent a sorrend (0 = elsőként tisztul), lent a kosz vastagsága.
const terkep = Buffer.alloc(PX * 2);
for (let i = 0; i < PX; i++) { terkep[i] = Math.round(255 * (forma[i] > 20 ? rang[i] : 1)); terkep[PX + i] = Math.round(255 * vastag[i]); }
const kicsi = (o) => sharp(terkep.subarray(o * PX, (o + 1) * PX), { raw: { width: W, height: H, channels: 1 } }).resize({ width: 680, kernel: "cubic" }).png().toBuffer();
const [fel, le] = await Promise.all([kicsi(0), kicsi(1)]), tH = (await sharp(fel).metadata()).height;
await sharp({ create: { width: 680, height: tH * 2, channels: 3, background: "#000" } }).composite([{ input: fel, left: 0, top: 0 }, { input: le, left: 0, top: tH }]).toColourspace("b-w").webp({ quality: 82, effort: 6 }).toFile(`${ki}/sorrend.webp`);
writeFileSync("content/tisztulas/kepek.json", JSON.stringify({ alt: cfg.alt, szelessegek: cfg.szelessegek, width: W, height: H, kosz: CSERE ? "kep" : "szamitott", valtozat: Date.now().toString(36) }, null, 2) + "\n");
console.log("Kész: public/tisztulas");
