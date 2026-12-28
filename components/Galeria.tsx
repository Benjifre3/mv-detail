"use client";
import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import type { Media } from "@/lib/types";

const label = { elotte: "Előtte", utana: "Utána", reszlet: "Részlet" } as const;

/** Nagy képek, koppintásra teljes képernyőn. Lapozás ujjal (natív görgetés), nyilakkal és gombbal. */
export function Galeria({ kepek }: { kepek: Media[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const cel = useRef<number | null>(null); // gombbal vagy billentyűvel indított lapozás célja, amíg oda nem ér
  const [i, setI] = useState(0);
  const upright = kepek.every((m) => m.height > m.width) && kepek.length > 1;

  const go = useCallback((n: number, smooth = true) => {
    const t = track.current;
    if (!t) return;
    const to = Math.min(kepek.length - 1, Math.max(0, n));
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    cel.current = Math.abs(t.scrollLeft - to * t.clientWidth) < 4 ? null : to;
    t.scrollTo({ left: to * t.clientWidth, behavior: smooth && !calm ? "smooth" : "instant" });
    setI(to);
  }, [kepek.length]);

  return (
    <>
      <div className={`galeria${upright ? " galeria-allo" : ""}`}>
        {kepek.map((m, n) => (
          <button key={m.id} type="button" aria-label={`${label[m.role]}, megnyitás teljes képernyőn: ${m.alt}`}
            onClick={() => { dialog.current?.showModal(); go(n, false); }}>
            <span className="foto">
              <Image src={`/media/${m.id}`} alt={m.alt} width={m.width} height={m.height} quality={80} priority={n === 0}
                sizes={upright ? "(min-width: 700px) 50vw, 100vw" : "100vw"} />
              <span className="foto-felirat">{label[m.role]}</span>
            </span>
          </button>
        ))}
      </div>
      <dialog ref={dialog} className="nagykep" aria-label="Képek teljes képernyőn"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
          if (e.key === "Home") { e.preventDefault(); go(0); }
          if (e.key === "End") { e.preventDefault(); go(kepek.length - 1); }
        }}>
        <div className="nagykep-sor" ref={track} onPointerDown={() => { cel.current = null; }} onWheel={() => { cel.current = null; }} onScroll={(e) => {
          const t = e.currentTarget; const n = Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
          if (Math.abs(t.scrollLeft - n * t.clientWidth) >= 4) return;
          if (cel.current !== null && cel.current !== n) return; // az induló görgetés még a régi képnél jár
          cel.current = null; setI(n);
        }} onScrollEnd={(e) => { const t = e.currentTarget; cel.current = null; setI(Math.round(t.scrollLeft / Math.max(1, t.clientWidth))); }}>
          {kepek.map((m) => (
            <figure key={m.id}><Image src={`/media/${m.id}`} alt={m.alt} width={m.width} height={m.height} sizes="100vw" quality={80} loading="lazy" /></figure>
          ))}
        </div>
        <div className="nagykep-sav nagykep-fent">
          <p aria-live="polite">{label[kepek[i].role]}, {i + 1} / {kepek.length}</p>
          <button type="button" className="gomb vonalas kicsi" onClick={() => dialog.current?.close()} autoFocus>Bezárás</button>
        </div>
        {kepek.length > 1 ? (
          <div className="nagykep-sav nagykep-lent">
            <button type="button" className="gomb vonalas kicsi" disabled={i === 0} onClick={() => go(i - 1)}>Előző</button>
            <button type="button" className="gomb vonalas kicsi" disabled={i === kepek.length - 1} onClick={() => go(i + 1)}>Következő</button>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
