"use client";
import { useEffect, useRef } from "react";

const ELET = 460, SUGAR = 17;
// 8×8-as Bayer-mátrix: a halványodás egyre ritkább pontokból áll, nem átlátszóságból.
const BAYER = (() => {
  let m = [[0]];
  while (m.length < 8) { const n = m.length; m = Array.from({ length: n * 2 }, (_, y) => Array.from({ length: n * 2 }, (_, x) => m[y % n][x % n] * 4 + [[0, 2], [3, 1]][+(y >= n)][+(x >= n)])); }
  return m.map((r) => r.map((v) => (v + .5) / 64));
})();

/** Burgundi nyom az egér útján: finom raszter, közepén egy vékony, pontos vonallal. Érintőn és csökkentett mozgásnál nincs. */
export function Kurzor() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext("2d");
    if (!ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hex = getComputedStyle(document.documentElement).getPropertyValue("--burgundi").trim();
    const [cr, cg, cb] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    type P = { x: number; y: number; t: number };
    let pts: P[] = [], raf = 0, cell = 2, w = 0, h = 0, field = new Float32Array(0);
    let old: [number, number, number, number] | null = null;

    // Egy rasztercella mindig egész számú képernyőpont, ezért nagyított kijelzőn is éles.
    const size = () => {
      const dpr = devicePixelRatio || 1;
      cell = Math.max(2, Math.round(1.6 * dpr)) / dpr;
      w = Math.ceil(innerWidth / cell); h = Math.ceil(innerHeight / cell);
      canvas.width = w; canvas.height = h;
      canvas.style.width = `${w * cell}px`; canvas.style.height = `${h * cell}px`;
      field = new Float32Array(w * h); old = null;
    };

    const segment = (a: P, b: P, now: number, box: number[]) => {
      const la = 1 - (now - a.t) / ELET, lb = 1 - (now - b.t) / ELET;
      if (lb <= 0) return;
      const ax = a.x / cell, ay = a.y / cell, dx = b.x / cell - ax, dy = b.y / cell - ay, len = dx * dx + dy * dy, R = SUGAR / cell;
      const x0 = Math.max(0, Math.floor(Math.min(ax, ax + dx) - R)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, ax + dx) + R));
      const y0 = Math.max(0, Math.floor(Math.min(ay, ay + dy) - R)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, ay + dy) + R));
      if (x0 > x1 || y0 > y1) return;
      box[0] = Math.min(box[0], x0); box[1] = Math.min(box[1], y0); box[2] = Math.max(box[2], x1); box[3] = Math.max(box[3], y1);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + .5 - ax, py = y + .5 - ay, k = len ? Math.min(1, Math.max(0, (px * dx + py * dy) / len)) : 0;
        const life = la + (lb - la) * k;
        if (life <= 0) continue;
        const d = Math.hypot(px - dx * k, py - dy * k), r = R * (.25 + .75 * life);
        const v = d < .62 && life > .12 ? 1 + life : d < r ? life * .8 * (1 - (d / r) ** 1.5) : 0;
        const i = y * w + x;
        if (v > field[i]) field[i] = v;
      }
    };

    const frame = () => {
      const now = performance.now();
      while (pts.length > 1 && now - pts[1].t > ELET) pts.shift();
      if (old) ctx.clearRect(old[0], old[1], old[2] - old[0] + 1, old[3] - old[1] + 1);
      old = null;
      if (now - pts[pts.length - 1].t > ELET) { pts = []; raf = 0; canvas.hidden = true; return; }
      const box = [w, h, -1, -1];
      // Catmull–Rom: gyors mozdulatnál is íves marad a nyom, és minden mért ponton átmegy.
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[Math.max(0, i - 2)], p1 = pts[i - 1], p2 = pts[i], p3 = pts[Math.min(pts.length - 1, i + 1)];
        const n = Math.min(8, Math.max(1, Math.round(Math.hypot(p2.x - p1.x, p2.y - p1.y) / 10)));
        let from = p1;
        for (let s = 1; s <= n; s++) {
          const t = s / n, c = (k: "x" | "y") => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
          const to = { x: c("x"), y: c("y"), t: p1.t + (p2.t - p1.t) * t };
          segment(from, to, now, box); from = to;
        }
      }
      if (box[2] >= 0) {
        const bw = box[2] - box[0] + 1, bh = box[3] - box[1] + 1, img = ctx.createImageData(bw, bh);
        for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
          const gx = x + box[0], gy = y + box[1], i = gy * w + gx, v = field[i];
          field[i] = 0;
          if (v <= BAYER[gy & 7][gx & 7]) continue;
          const o = (y * bw + x) * 4, f = v > 1 ? .55 + .6 * (v - 1) : .5 + .5 * v;
          img.data[o] = Math.min(255, cr * f); img.data[o + 1] = cg * f; img.data[o + 2] = cb * f; img.data[o + 3] = 255;
        }
        ctx.putImageData(img, box[0], box[1]);
        old = [box[0], box[1], box[2], box[3]];
      }
      raf = requestAnimationFrame(frame);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || (canvas.parentElement !== document.body && !canvas.parentElement!.checkVisibility())) return;
      // Fehér felületen (M Glow tábla) sötétítve látszik, máshol világosítva: a szöveg így mindkét helyen a nyom fölött marad.
      canvas.classList.toggle("kurzor-feheren", !!(e.target as Element | null)?.closest?.(".tars-tabla"));
      const last = pts.at(-1), t = performance.now();
      const evs = e.getCoalescedEvents?.() ?? [], list = evs.length ? evs : [e];
      list.forEach((c, i) => {
        const p = pts.at(-1);
        if (p && Math.hypot(c.clientX - p.x, c.clientY - p.y) < 1) return;
        pts.push({ x: c.clientX, y: c.clientY, t: last && t - last.t < 60 ? last.t + ((t - last.t) * (i + 1)) / list.length : t });
      });
      if (!raf && pts.length) { canvas.hidden = false; raf = requestAnimationFrame(frame); }
    };
    // Ha az egér elhagyja az ablakot, a következő belépés ne húzzon vonalat a két pont között.
    const out = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } pts = []; if (old) ctx.clearRect(0, 0, w, h); old = null; canvas.hidden = true; };

    size();
    addEventListener("resize", size);
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", out);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", out); };
  }, []);
  return <canvas ref={ref} className="kurzor" aria-hidden hidden />;
}
