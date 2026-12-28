"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, type PointerEvent } from "react";
import { kepFeltolt } from "@/app/admin/actions";

type Box = { x: number; y: number; w: number; h: number };
/** Képfeltöltés kitakarással: ujjal vagy egérrel téglalapot húzol a rendszámra vagy az arcra, a szerver véglegesen elmossa. */
export function KepFeltolto({ id }: { id: string }) {
  const router = useRouter();
  const [file, setFile] = useState<{ f: File; url: string } | null>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [draft, setDraft] = useState<Box | null>(null);
  const [role, setRole] = useState("utana");
  const [alt, setAlt] = useState("");
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLDivElement>(null), from = useRef<{ x: number; y: number } | null>(null);
  const pos = (e: PointerEvent) => { const r = area.current!.getBoundingClientRect(); const c = (v: number) => Math.min(1, Math.max(0, v)); return { x: c((e.clientX - r.left) / r.width), y: c((e.clientY - r.top) / r.height) }; };
  const box = (a: { x: number; y: number }, b: { x: number; y: number }): Box => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
  const reset = () => { if (file) URL.revokeObjectURL(file.url); setFile(null); setBoxes([]); setAlt(""); setChecked(false); };

  return (
    <div className="admin-urlap">
      <h2>Kép feltöltése</h2>
      <div className="mezo"><label htmlFor="kep">Kép, JPG, PNG vagy WebP</label>
        <input id="kep" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; reset(); setError(""); if (f) setFile({ f, url: URL.createObjectURL(f) }); e.target.value = ""; }} /></div>
      {file ? (
        <>
          <p>Húzz téglalapot minden rendszámra és arcra. Mentéskor véglegesen elmossuk.</p>
          <div className="takaro" ref={area}
            onPointerDown={(e) => { e.preventDefault(); from.current = pos(e); area.current!.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { if (from.current) setDraft(box(from.current, pos(e))); }}
            onPointerUp={(e) => { if (from.current) { const b = box(from.current, pos(e)); if (b.w > 0.01 && b.h > 0.005) setBoxes([...boxes, b]); } from.current = null; setDraft(null); }}
            onPointerCancel={() => { from.current = null; setDraft(null); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={file.url} alt="A feltöltendő kép" draggable={false} />
            {[...boxes, ...(draft ? [draft] : [])].map((b, i) => <span key={i} style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }} />)}
          </div>
          {boxes.length ? <button type="button" className="gomb vonalas kicsi" onClick={() => setBoxes(boxes.slice(0, -1))}>Utolsó takarás törlése</button> : null}
          <div className="sor">
            <div className="mezo"><label htmlFor="role">Mit mutat</label><select id="role" value={role} onChange={(e) => setRole(e.target.value)}><option value="elotte">Előtte</option><option value="utana">Utána</option><option value="reszlet">Részlet</option></select></div>
            <div className="mezo"><label htmlFor="alt">Leírás vakoknak és keresőknek</label><input id="alt" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="például Octavia vezetőülés tisztítás után" /></div>
          </div>
          <label className="pipa"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} /><span>Megnéztem: nem maradt látható rendszám vagy arc.</span></label>
          <button type="button" className="gomb" disabled={busy || !checked} onClick={async () => {
            setBusy(true); setError("");
            const f = new FormData(); f.set("id", id); f.set("kep", file.f); f.set("role", role); f.set("alt", alt); f.set("takaras", JSON.stringify(boxes));
            const r = await kepFeltolt(f).catch(() => ({ hiba: "Nem sikerült feltölteni. Próbáld újra." }));
            setBusy(false);
            if (r.hiba) setError(r.hiba); else { reset(); router.refresh(); }
          }}>{busy ? "Feltöltés…" : "Feltöltöm"}</button>
        </>
      ) : null}
      {error ? <p className="hiba" role="alert">{error}</p> : null}
    </div>
  );
}
