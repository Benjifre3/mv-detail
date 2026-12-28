"use client";
import { useEffect, useRef, useState } from "react";

type Oszlop = { id: string; nev: string; ar: string };
type Pont = { x: number; y: number };
const R = 7, CSEPP = 12, KAPCSOL = 40;

/** Két kör közti folyékony híd (metaball), SVG útvonalként. */
function hid(a: Pont, ra: number, b: Pont, rb: number) {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  if (d > KAPCSOL || d <= Math.abs(ra - rb) || rb < 1) return "";
  const u1 = d < ra + rb ? Math.acos((ra * ra + d * d - rb * rb) / (2 * ra * d)) : 0;
  const u2 = d < ra + rb ? Math.acos((rb * rb + d * d - ra * ra) / (2 * rb * d)) : 0;
  const ang = Math.atan2(b.y - a.y, b.x - a.x), spread = Math.acos((ra - rb) / d), v = .5;
  const on = (c: Pont, w: number, r: number) => ({ x: c.x + r * Math.cos(w), y: c.y + r * Math.sin(w) });
  const a1 = ang + u1 + (spread - u1) * v, a2 = ang - u1 - (spread - u1) * v;
  const a3 = ang + Math.PI - u2 - (Math.PI - u2 - spread) * v, a4 = ang - Math.PI + u2 + (Math.PI - u2 - spread) * v;
  const [p1, p2, p3, p4] = [on(a, a1, ra), on(a, a2, ra), on(b, a3, rb), on(b, a4, rb)];
  const k = Math.min(v * 2.4, Math.hypot(p1.x - p3.x, p1.y - p3.y) / (ra + rb)) * Math.min(1, (d * 2) / (ra + rb));
  const h = Math.PI / 2;
  const [h1, h2, h3, h4] = [on(p1, a1 - h, ra * k), on(p2, a2 + h, ra * k), on(p3, a3 + h, rb * k), on(p4, a4 - h, rb * k)];
  const s = (p: Pont) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  return `M${s(p1)}C${s(h1)} ${s(h3)} ${s(p3)}L${s(p4)}C${s(h4)} ${s(h2)} ${s(p2)}Z`;
}
const kor = (p: Pont, r: number) => `M${p.x - r} ${p.y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/** Összehasonlító táblázat: a kurzor sora és oszlopa kivilágosodik, és egy csepp ugrik pontról pontra. */
export function CsomagTabla({ oszlopok, sorok }: { oszlopok: Oszlop[]; sorok: { nev: string; van: boolean[] }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [hol, setHol] = useState<{ s: number; o: number } | null>(null);

  useEffect(() => {
    const el = box.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0, on = false, r = 0, dots: Pont[] = [];
    const to = { x: 0, y: 0 }, at = { x: 0, y: 0, vx: 0, vy: 0 };
    const measure = () => {
      const o = el.getBoundingClientRect();
      dots = [...el.querySelectorAll("tbody i")].map((i) => { const b = i.getBoundingClientRect(); return { x: b.left - o.left + b.width / 2, y: b.top - o.top + b.height / 2 }; });
    };
    const frame = (now: number) => {
      const dt = last ? Math.min(.032, Math.max(0, (now - last) / 1000)) : .016;
      last = now;
      for (const [p, v] of [["x", "vx"], ["y", "vy"]] as const) {
        at[v] += ((to[p] - at[p]) * 190 - at[v] * 17) * dt;
        at[p] += at[v] * dt;
      }
      r += ((on ? CSEPP : 0) - r) * Math.min(1, dt * 12);
      const done = !on && r < .3;
      path.current?.setAttribute("d", done ? "" : kor(at, r) + dots.map((d) => { const h = hid(d, R, at, r); return h && h + kor(d, R); }).join(""));
      const calm = on && Math.abs(r - CSEPP) < .05 && Math.hypot(at.vx, at.vy) < 1 && Math.hypot(to.x - at.x, to.y - at.y) < .2;
      raf = done || calm ? 0 : requestAnimationFrame(frame);
    };
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    const move = (e: PointerEvent) => {
      const cell = (e.target as Element).closest<HTMLTableCellElement>("td, th");
      const row = cell?.closest("tr");
      if (!cell || !row) return;
      const s = row.parentElement!.tagName === "TBODY" ? row.sectionRowIndex : -1, o = cell.cellIndex - 1;
      setHol((h) => (h?.s === s && h.o === o ? h : { s, o }));
      if (still) return;
      if (!on) measure();
      const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      const near = dots.reduce((m, d) => (Math.hypot(d.x - x, d.y - y) < Math.hypot(m.x - x, m.y - y) ? d : m), dots[0]);
      if (!near) return;
      // A csepp a ponthoz tapad, és csak egy kicsit húzódik a kurzor felé, így szöveget sosem takar.
      const far = Math.hypot(x - near.x, y - near.y) || 1, pull = Math.min(9, far * .22) / far;
      to.x = near.x + (x - near.x) * pull; to.y = near.y + (y - near.y) * pull;
      if (!on) { on = true; if (r < 1) Object.assign(at, { ...near, vx: 0, vy: 0 }); }
      run();
    };
    const leave = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; on = false; setHol(null); run(); };
    const outside = (e: PointerEvent) => { if (!el.contains(e.target as Node)) { on = false; setHol(null); run(); } };
    const resize = new ResizeObserver(() => { measure(); on = false; run(); });
    resize.observe(el);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    el.addEventListener("pointerleave", leave);
    document.addEventListener("pointerdown", outside);
    return () => {
      cancelAnimationFrame(raf); resize.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);

  const oszl = (o: number) => (hol?.o === o ? "vil" : undefined);
  return (
    <div className="tabla-keret" ref={box}>
      <table className={`tabla${hol ? " tabla-el" : ""}`}>
        <thead><tr><td />{oszlopok.map((c, o) => <th key={c.id} scope="col" className={oszl(o)}><span>{c.nev}</span></th>)}</tr></thead>
        <tbody>{sorok.map((sor, s) => (
          <tr key={sor.nev} className={hol?.s === s ? "vil" : undefined}><th scope="row">{sor.nev}</th>{sor.van.map((van, o) => (
            <td key={oszlopok[o].id} className={oszl(o)}>{van ? <><i aria-hidden /><span className="csak-olvaso">benne van</span></> : <span className="csak-olvaso">nincs benne</span>}</td>
          ))}</tr>
        ))}</tbody>
        <tfoot><tr><th scope="row">Ár</th>{oszlopok.map((c, o) => <td key={c.id} className={`szam ${oszl(o) ?? ""}`}>{c.ar}</td>)}</tr></tfoot>
      </table>
      <svg className="tabla-csepp" aria-hidden focusable="false"><path ref={path} /></svg>
    </div>
  );
}
