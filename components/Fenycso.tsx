"use client";
import { useEffect, useRef, useState } from "react";

/**
 * A vizsgálólámpa. A --x (0–100) a fénycső helye, tőle jobbra világos a kép.
 * Amikor a kép a képernyőre ér, a lámpa egyszer magától végigmegy, utána a látogatóé. JavaScript nélkül állókép.
 */
export function Fenycso({ kep, elotte }: { kep: React.ReactNode; elotte?: React.ReactNode }) {
  const box = useRef<HTMLElement>(null);
  const [value, setValue] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const [fazis, setFazis] = useState<"all" | "var" | "fut">("all");
  const start = useRef<{ x: number; moved: boolean } | null>(null);

  const current = () => parseFloat(getComputedStyle(box.current!).getPropertyValue("--x")) || 0;
  const set = (x: number) => {
    const v = Math.min(100, Math.max(0, x));
    const el = box.current!;
    el.style.animation = "none";
    el.style.setProperty("--x", String(v));
    setValue(Math.round(v));
    setTouched(true);
  };
  const at = (clientX: number) => { const r = box.current!.getBoundingClientRect(); return ((clientX - r.left) / r.width) * 100; };

  useEffect(() => {
    const el = box.current!;
    const done = () => setValue(Math.round(current()));
    el.addEventListener("animationend", done);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { done(); return () => el.removeEventListener("animationend", done); }
    setFazis("var");
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setFazis("fut"); o.disconnect(); } }, { threshold: .45 });
    o.observe(el);
    return () => { el.removeEventListener("animationend", done); o.disconnect(); };
  }, []);

  const lit = 100 - (value ?? 60);
  return (
    <section
      ref={box} className={`fenycso fenycso-${fazis}`} aria-label="Kitakarított autó lámpafényben"
      onPointerDown={(e) => {
        if (e.button !== 0 || (e.target as Element).closest("a, button:not(.fenycso-fogo)")) return;
        start.current = { x: e.clientX, moved: false };
        if (e.pointerType === "mouse") e.preventDefault();
        box.current!.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s) return;
        if (!s.moved && Math.abs(e.clientX - s.x) < 4) return;
        s.moved = true;
        set(at(e.clientX));
      }}
      onPointerUp={(e) => { if (start.current && !start.current.moved) set(at(e.clientX)); start.current = null; }}
      onPointerCancel={() => { start.current = null; }}
    >
      <div className="fenycso-kep">{kep}</div>
      {elotte ? <div className="fenycso-kep fenycso-elotte" aria-hidden>{elotte}</div> : null}
      <div className="fenycso-sotet" aria-hidden />
      <div className="fenycso-lampa">
        <div className="fenycso-cso" aria-hidden />
        <button
          type="button" role="slider" className="fenycso-fogo" aria-label="Vizsgálólámpa: húzd végig a képen"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={lit} aria-valuetext={`A kép ${lit} százaléka megvilágítva`}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 20 : 5;
            const to = { ArrowLeft: current() - step, ArrowDown: current() - step, ArrowRight: current() + step, ArrowUp: current() + step, Home: 0, End: 100, PageDown: current() - 20, PageUp: current() + 20 }[e.key];
            if (to === undefined) return;
            e.preventDefault(); set(to);
          }}
        ><span /><span /><span /></button>
        <span className="fenycso-sugo" hidden={touched} aria-hidden>Húzd a lámpát</span>
      </div>
    </section>
  );
}
