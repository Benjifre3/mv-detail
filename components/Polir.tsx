"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import info from "@/content/tisztulas/gepteto.json";
import "./tisztulas.css";

const ut = (nev: string, ext: string) => info.szelessegek.map((w) => `/tisztulas/gepteto-${nev}-${w}.${ext}?v=${info.valtozat} ${w}w`).join(", ");
const SIZES = "(min-width: 900px) min(56vw, 940px), 100vw";

/** Polírozás: a nyitókép alsó szélére felcsúszó motorháztető, húzható fénycsővel. Balra karcos, jobbra polírozott. */
export function Polir({ children }: { children?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), fogva = useRef<{ x: number; mozgott: boolean } | null>(null);
  const [x, setX] = useState(50), [hozzaert, setHozzaert] = useState(false);
  const tesz = (v: number) => { setX(Math.min(100, Math.max(0, v))); setHozzaert(true); };
  const hol = (cx: number) => { const r = box.current!.getBoundingClientRect(); return ((cx - r.left) / r.width) * 100; };
  const kep = (nev: "karcos" | "polirozott", alt: string) => (
    <picture>
      <source type="image/avif" srcSet={ut(nev, "avif")} sizes={SIZES} />
      <img src={`/tisztulas/gepteto-${nev}-1000.webp?v=${info.valtozat}`} srcSet={ut(nev, "webp")} sizes={SIZES} alt={alt} width={info.width} height={info.height} loading="lazy" decoding="async" draggable={false} />
    </picture>
  );
  const karcos = Math.round(x);
  return (
    <section className="polir" aria-labelledby="polir">
      <div
        ref={box} className="polir-kep" style={{ "--p": x } as React.CSSProperties}
        onPointerDown={(e) => { if (e.button !== 0) return; fogva.current = { x: e.clientX, mozgott: false }; if (e.pointerType === "mouse") e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const f = fogva.current; if (!f || (!f.mozgott && Math.abs(e.clientX - f.x) < 4)) return; f.mozgott = true; tesz(hol(e.clientX)); }}
        onPointerUp={(e) => { if (fogva.current && !fogva.current.mozgott) tesz(hol(e.clientX)); fogva.current = null; }}
        onPointerCancel={() => { fogva.current = null; }}
      >
        {kep("polirozott", `${info.alt}: a bal oldalán köröket rajzoló karcok, a jobb oldalán tiszta tükröződés`)}
        <div className="polir-karcos" aria-hidden>{kep("karcos", "")}</div>
        <span className="polir-cimke bal" style={{ visibility: x < 16 ? "hidden" : undefined }}>Karcos</span>
        <span className="polir-cimke jobb" style={{ visibility: x > 80 ? "hidden" : undefined }}>Polírozott</span>
        {info.forras === "foto" ? null : <span className="polir-illusztracio">Illusztráció</span>}
        <div className="polir-lampa">
          <div className="polir-cso" aria-hidden />
          <button
            type="button" role="slider" className="polir-fogo" aria-label="Fénycső: húzd végig a motorháztetőn" aria-orientation="horizontal"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={karcos} aria-valuetext={`A kép bal ${karcos} százaléka karcos, a többi polírozott`}
            onKeyDown={(e) => {
              const l = e.shiftKey ? 20 : 5, hova = { ArrowLeft: x - l, ArrowDown: x - l, ArrowRight: x + l, ArrowUp: x + l, Home: 0, End: 100, PageDown: x - 20, PageUp: x + 20 }[e.key];
              if (hova === undefined) return; e.preventDefault(); tesz(hova);
            }}
          ><span /><span /><span /></button>
          <span className="polir-sugo" hidden={hozzaert} aria-hidden>Húzd a lámpát</span>
        </div>
      </div>
      <div className="polir-szoveg">
        {children ?? (
          <>
            <h2 id="polir">A karc a lámpa alatt látszik meg</h2>
            <p>Mosásnál, törlésnél apró karcok kerülnek a lakkba, és köröket rajzolnak a fény köré. Polírozással ezeket az M Glow szedi ki.</p>
            <p>Előbb megnézzük az autót, és még a munka előtt megmondjuk az árat.</p>
            <Link className="gomb" href="/idopontfoglalas?csomag=polirozas">Polírozást kérek</Link>
          </>
        )}
      </div>
    </section>
  );
}
