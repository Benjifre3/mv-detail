// Számított motorháztető a polírozás csúszkájához: egy G80-as M3 domború géptetejére emlékeztető, saját modell, fekete fényezéssel, műhelylámpák alatt.
// Kétszer készül el, képpontra azonos beállításból: karcosan és polírozva. Nem fotó, és nem ügyfél autója.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const W = +(process.env.SZ ?? 1600), H = Math.round(W * .75), AA = +(process.env.AA ?? 3);
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sima = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
let mag = 88; const rnd = () => { mag = (mag + 0x6d2b79f5) | 0; let t = Math.imul(mag ^ (mag >>> 15), 1 | mag); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ---- alak, méterben: x jobbra, y az orrtól a szélvédő felé, z fel ---- */
const HATSO = 1.12;
const orr = (x) => .015 + .42 * Math.pow(Math.abs(x), 2.4);            // a géptető elülső éle: középen kijjebb ér
const el = (y) => .665 + .075 * sima(0, 1.1, y) - .05 * sima(.32, 0, y); // oldalsó él
const borda = (y) => .215 + .30 * Math.pow(cl(y, 0, 1.3), .92);          // a két nagy borda: hátrafelé széttart
const belso = (y) => .075 + .13 * cl(y, 0, 1.3);
const alak = (x, y) => {
  const a = Math.abs(x);
  let z = .985 - .175 * Math.exp(-Math.max(y, -.05) / .36) + .035 * y - .1 * a * a - .16 * a * a * a * a;
  const b = borda(y), k = sima(-.03, .09, y);
  z += .017 * k * sima(b + .075, b - .02, a) + .0022 * k * Math.exp(-(((a - b + .02) / .02) ** 2));      // kiemelt közép, éles taréjjal
  z -= .006 * sima(belso(y) + .05, belso(y) - .03, a) * sima(0, .3, y);                             // sekély középső vájat
  z -= .5 * Math.max(0, a - .74) ** 1.7;                                                           // a sárvédő leesése
  if (y < .07) z -= 1.5 * (.07 - y) ** 1.5;                                                         // az orr lehajlása
  return z;
};
const res = (x, y) => { // előjeles távolság a géptető körüli hézagtól
  const a = Math.abs(x); return Math.min(el(y) - a, y - orr(x), HATSO - .05 * a * a - y);
};
const magas = (x, y) => { const d = Math.min(el(y) - Math.abs(x), y - orr(x)); return alak(x, y) - .012 * Math.exp(-((d / .0032) ** 2)); };
const normal = (x, y) => { const e = .0009; return norm([magas(x - e, y) - magas(x + e, y), magas(x, y - e) - magas(x, y + e), 2 * e]); };

/* ---- kamera ---- */
const SZEM = [.09, -.86, 2.2], CEL = [.012, .458, .9], FOV = 32.2;
const eF = norm([CEL[0] - SZEM[0], CEL[1] - SZEM[1], CEL[2] - SZEM[2]]), eR = norm(cross(eF, [0, 0, 1])), eU = cross(eR, eF), tan = Math.tan((FOV * Math.PI) / 360);
const sugar = (px, py) => { const u = ((px / W) * 2 - 1) * tan * (W / H), v = (1 - (py / H) * 2) * tan; return norm([0, 1, 2].map((k) => eF[k] + eR[k] * u + eU[k] * v)); };
const vetit = (p) => { const d = [p[0] - SZEM[0], p[1] - SZEM[1], p[2] - SZEM[2]], z = dot(d, eF); return [((dot(d, eR) / z / tan / (W / H)) + 1) * .5 * W, (1 - dot(d, eU) / z / tan) * .5 * H]; };

/* ---- műhely: mennyezeti lámpák, hosszanti csövek, sötét falak ---- */
const PLAFON = 3.05;
const lampak = [[-.72, 2.15, .3, .06], [.72, 2.15, .3, .06], [-.72, 3.35, .3, .06], [.72, 3.35, .3, .06], [-.72, 5, .3, .07], [.72, 5, .3, .07]].map(([x, y, w, h]) => ({ x, y, w, h, e: 62 }));
lampak.push({ x: -2.3, y: 2.6, w: .05, h: 1.5, e: 40 }, { x: 2.3, y: 2.6, w: .05, h: 1.5, e: 40 });
const doboz = (px, py, l, puha) => sima(l.w + puha, l.w - puha, Math.abs(px - l.x)) * sima(l.h + puha, l.h - puha, Math.abs(py - l.y));
const kornyezet = (o, d, puha = .008) => {
  let c = [0, 0, 0];
  if (d[2] > .02) {
    const t = (PLAFON - o[2]) / d[2], x = o[0] + d[0] * t, y = o[1] + d[1] * t;
    if (Math.abs(x) < 4.2 && y < 7.5) {
      let e = 0; for (const l of lampak) e += l.e * doboz(x, y, l, puha);
      const ger = .5 + .5 * sima(.1, .16, Math.abs(((y + 40.3) % 1.2) - .6)), derul = lampak.reduce((s, l) => s + Math.exp(-((x - l.x) ** 2 + (y - l.y) ** 2) / .35), 0);
      const a = (.09 + .5 * derul) * ger; return [a * .95 + e, a + e, a * 1.06 + e * 1.02];
    }
  }
  const tx = d[0] ? ((d[0] > 0 ? 4.2 : -4.2) - o[0]) / d[0] : 1e9, ty = d[1] > 0 ? (7.5 - o[1]) / d[1] : 1e9, t = Math.min(tx, ty), z = o[2] + d[2] * t;
  const f = .02 + .2 * sima(.8, 3, z) * (ty < tx ? .8 : 1); c = [f * .92, f * .97, f * 1.08];
  if (ty < tx) { const x = o[0] + d[0] * t; if (z > .2 && z < 2.6 && x > -1.7 && x < 1.7) { const s = .55 + .45 * sima(.06, .12, Math.abs(((x + 9) % .85) - .42)); c = [.62 * s, .7 * s, .85 * s]; } } // kapu
  return c;
};

/* ---- metszés: először durván, aztán felezéssel ---- */
const metsz = (d) => {
  let t = (SZEM[2] - 1.06) / -d[2], e = t; const lep = .006;
  for (let i = 0; i < 520; i++) { const x = SZEM[0] + d[0] * t, y = SZEM[1] + d[1] * t, z = SZEM[2] + d[2] * t; if (z < magas(x, y)) { let a = e, b = t; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (SZEM[2] + d[2] * m < magas(SZEM[0] + d[0] * m, SZEM[1] + d[1] * m)) b = m; else a = m; } return b; } e = t; t += lep; }
  return -1;
};
const vese = (x, y) => { // a két hűtőrács teteje az orron
  const a = Math.abs(x) - .128, b = y + .165, r = .045, dx = Math.abs(a) - .102 + r, dy = Math.abs(b) - .14 + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
};

const tukor = new Float32Array(W * H * 3), koz = new Float32Array(W * H * 3), lakk = new Float32Array(W * H);
for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
  const A = [0, 0, 0], B = [0, 0, 0]; let fed = 0;
  for (let s = 0; s < AA * AA; s++) {
    const d = sugar(px + ((s % AA) + .5) / AA, py + (Math.floor(s / AA) + .5) / AA), t = metsz(d); if (t < 0) continue;
    const p = [SZEM[0] + d[0] * t, SZEM[1] + d[1] * t, 0]; p[2] = magas(p[0], p[1]);
    const n = normal(p[0], p[1]), c = -dot(d, n), rf = [0, 1, 2].map((k) => d[k] + 2 * c * n[k]), F = .042 + .958 * Math.pow(1 - cl(c), 5), g = res(p[0], p[1]);
    let e = kornyezet(p, rf, .008), al = [0, 0, 0], f = F, lk = 1;
    const v = vese(p[0], p[1]);
    if (v < .012 && p[1] < orr(p[0]) - .002) { // rács: fényes fekete keret, benne sötét lamellák
      lk = 0; if (v > 0) { f = F * .5; al = [.012, .0125, .014]; } else { const l = Math.abs((((p[1] + 9) / .021) % 1) - .5); f = .012 + .05 * sima(.34, .46, l); al = [.002, .002, .0025]; if (l < .3) f = .002; e = e.map((q) => Math.min(q, 9)); }
    } else if (p[1] > HATSO - .05 * p[0] * p[0] + .004) { lk = 0; f = .015; e = e.map((q) => Math.min(q, .3)); al = [.003, .0031, .0034]; } // a szélvédő alatti műanyag
    else { // fekete metál: a lámpák körül hideg derengés a lakk alól
      let m = 0; for (const l of lampak) { const L = norm([l.x - p[0], l.y - p[1], PLAFON - p[2]]), hv = norm([L[0] - d[0], L[1] - d[1], L[2] - d[2]]), k = dot(n, hv); m += (l.e / 62) * (Math.pow(k, 130) * .02 + Math.pow(k, 16) * .0028); }
      al = [.0022 + m * .42, .0026 + m * .55, .004 + m];
      const hez = Math.exp(-((g / .0042) ** 2)); if (hez > .05) e = e.map((q) => Math.min(q, 1.2)); f *= 1 - .96 * hez; al = al.map((q) => q * (1 - hez)); if (hez > .5) lk = 0;
    }
    for (let k = 0; k < 3; k++) { A[k] += Math.min(e[k] * f, 6); B[k] += al[k]; } fed += lk;
  }
  const i = py * W + px, q = AA * AA; lakk[i] = fed / q; for (let k = 0; k < 3; k++) { tukor[i * 3 + k] = A[k] / q; koz[i * 3 + k] = B[k] / q; }
}

/* ---- karcok: egy hajszálkarc csak ott villan, ahol merőleges a szem és a lámpa felezőirányára, ezért látszanak köröknek a fény körül ---- */
const S = 2, SW = W * S, SH = H * S, karc = new Float32Array(SW * SH);
const rak = (x, y, v) => { x = x * S - .5; y = y * S - .5; const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y; if (X < 0 || Y < 0 || X >= SW - 1 || Y >= SH - 1) return; const i = Y * SW + X; karc[i] += v * (1 - a) * (1 - b); karc[i + 1] += v * a * (1 - b); karc[i + SW] += v * (1 - a) * b; karc[i + SW + 1] += v * a * b; };
const huz = (x, y, ir, hossz, gorb, ero, szor) => {
  const lep = .0011 * (1600 / W), n = Math.ceil(hossz / lep);
  for (let i = 0; i < n; i++) {
    const c = Math.cos(ir), s = Math.sin(ir); x += c * lep; y += s * lep; ir += gorb * lep;
    if (res(x, y) < .005 && res(x, y) > -.003) continue; if (y > HATSO || (y < orr(x) && vese(x, y) < .014) || y < -.3) continue;
    const z = magas(x, y), nr = normal(x, y), T = norm([c, s, (magas(x + c * .001, y + s * .001) - z) / .001]), V = norm([SZEM[0] - x, SZEM[1] - y, SZEM[2] - z]);
    let f = 0;
    for (const l of lampak) {
      const hoss = l.h > 1 ? [-1, -.5, 0, .5, 1] : [0];
      for (const o of hoss) { const L = norm([l.x - x, l.y + o * l.h - y, PLAFON - z]), hv = norm([L[0] + V[0], L[1] + V[1], L[2] + V[2]]), th = dot(T, hv) / .021, q = 1 - dot(nr, hv); f += (l.e / 62 / hoss.length) * Math.exp(-th * th) * (Math.exp(-q / .006) + .2 * Math.exp(-q / .032) + .014 * Math.exp(-q / .14)); }
    }
    if (f < 1e-4) continue;
    const u = i / n, pr = vetit([x, y, z]); rak(pr[0], pr[1], ero * szor * f * Math.min(1, u * 8, (1 - u) * 8));
  }
};
const DB = +(process.env.KARC ?? 420000);
for (let i = 0; i < DB; i++) huz(-.95 + 1.9 * rnd(), -.1 + 1.25 * rnd(), rnd() * 6.283, .018 + .06 * rnd() * rnd() + .02 * rnd(), gauss() * 8, .035 + .42 * rnd() ** 7, .55);
// Néhány mélyebb, egyenesebb karc: ezek távolabbról is látszanak.
for (let i = 0; i < 260; i++) huz(-.8 + 1.6 * rnd(), 1.1 * rnd(), rnd() * 6.283, .03 + .16 * rnd() * rnd(), gauss() * 2.5, .5 + 1.1 * rnd(), .8);

const lagyit = (f, s, ch) => { // dobozszűrős elmosás
  let a = Float32Array.from(f), b = new Float32Array(f.length); const r = Math.max(1, Math.round(s));
  for (let q = 0; q < 3; q++) {
    for (let y = 0; y < H; y++) for (let k = 0; k < ch; k++) { let m = 0; for (let x = -r; x <= r; x++) m += a[(y * W + cl(x, 0, W - 1)) * ch + k]; for (let x = 0; x < W; x++) { b[(y * W + x) * ch + k] = m / (2 * r + 1); m += a[(y * W + Math.min(W - 1, x + r + 1)) * ch + k] - a[(y * W + Math.max(0, x - r)) * ch + k]; } }
    for (let x = 0; x < W; x++) for (let k = 0; k < ch; k++) { let m = 0; for (let y = -r; y <= r; y++) m += b[(cl(y, 0, H - 1) * W + x) * ch + k]; for (let y = 0; y < H; y++) { a[(y * W + x) * ch + k] = m / (2 * r + 1); m += b[(Math.min(H - 1, y + r + 1) * W + x) * ch + k] - b[(Math.max(0, y - r) * W + x) * ch + k]; } }
  } return a;
};
const m = W / 1600, szem = new Float32Array(W * H).map(() => gauss());
const fatyol = lagyit(tukor, 9 * m, 3), fatyol2 = lagyit(tukor, 34 * m, 3), kd = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) v += karc[(y * S + b) * SW + x * S + a]; kd[y * W + x] = v / (S * S); }
const kep = (karcos) => {
  const lin = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) { const l = lakk[i], k0 = karcos ? kd[i] * l : 0;
    for (let k = 0; k < 3; k++) { const sz = [.92, .97, 1.05][k]; lin[i * 3 + k] = karcos ? tukor[i * 3 + k] * mix(1, .8, l) + (fatyol[i * 3 + k] * .1 + fatyol2[i * 3 + k] * .075) * l + koz[i * 3 + k] * 1.25 + k0 * sz * +(process.env.KE ?? 1.6) : tukor[i * 3 + k] + koz[i * 3 + k]; } }
  const fel = lagyit(lin.map((v) => Math.max(0, v - .7)), 14 * m, 3), nagy = lagyit(lin.map((v) => Math.max(0, v - .7)), 60 * m, 3), o = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, r = Math.hypot(x / W - .5, (y / H - .5) * .8), vig = 1 - .55 * sima(.3, .72, r);
    for (let k = 0; k < 3; k++) { let v = (lin[i * 3 + k] + .1 * fel[i * 3 + k] + .07 * nagy[i * 3 + k]) * vig * 2.1 - .0035; v = Math.max(0, v); v = (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14); v = Math.pow(cl(v), 1 / 2.2) + szem[i] * .007; o[i * 3 + k] = Math.round(255 * cl(v)); } }
  return o;
};
const ki = process.env.KI ?? "public/tisztulas"; mkdirSync(ki, { recursive: true });
if (process.env.KI) for (const k of [0, 1]) await sharp(kep(k), { raw: { width: W, height: H, channels: 3 } }).png().toFile(`${ki}/g${k}.png`);
else {
  for (const f of readdirSync(ki)) if (f.startsWith("gepteto")) rmSync(`${ki}/${f}`);
  const mer = [640, 1000, 1600];
  for (const [n, k] of [["karcos", 1], ["polirozott", 0]]) { const b = await sharp(kep(k), { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
    for (const w of mer) { const r = await sharp(b).resize({ width: w }).toBuffer(); await sharp(r).avif({ quality: k ? 56 : 62, effort: 6 }).toFile(`${ki}/gepteto-${n}-${w}.avif`); await sharp(r).webp({ quality: k ? 74 : 82 }).toFile(`${ki}/gepteto-${n}-${w}.webp`); } }
  writeFileSync("content/tisztulas/gepteto.json", JSON.stringify({ alt: "Fekete motorháztető műhelylámpák alatt", szelessegek: mer, width: W, height: H, forras: "szamitott", valtozat: Date.now().toString(36) }, null, 2) + "\n");
}
console.log("Kész: motorháztető");
