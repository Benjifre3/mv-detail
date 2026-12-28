"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { athelyez, lemond } from "@/app/(oldal)/foglalas/[token]/actions";
import type { Day, Slot } from "@/lib/slots";
import { dayLabel } from "@/lib/time";
import { Naptar } from "./Naptar";

export function Kezeles({ token }: { token: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"" | "lemond" | "athelyez">("");
  const [days, setDays] = useState<Day[] | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const [n, setN] = useState(0);

  useEffect(() => {
    if (mode !== "athelyez") return;
    setDays(null);
    fetch(`/api/idopontok?token=${encodeURIComponent(token)}`).then(async (r) => {
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setDays(j.days); setSlot(null); setDay((j.days as Day[]).find((d) => d.status === "szabad")?.day ?? null);
    }).catch((e) => setError(e.message || "Most nem érjük el a naptárat."));
  }, [mode, token, n]);

  const run = (f: () => Promise<{ error?: string }>) => start(async () => {
    setError("");
    const r = await f();
    if (r.error) { setError(r.error); setN((x) => x + 1); return; }
    setMode(""); router.replace(`/foglalas/${token}`); router.refresh();
  });

  return (
    <div className="kezeles">
      {error ? <p className="hiba" role="alert">{error}</p> : null}
      {mode === "" ? (
        <div className="gombok">
          <button type="button" className="gomb vonalas" onClick={() => setMode("athelyez")}>Áthelyezem</button>
          <button type="button" className="gomb vonalas" onClick={() => setMode("lemond")}>Lemondom</button>
        </div>
      ) : mode === "lemond" ? (
        <div className="kezeles-kerdes">
          <h2>Biztosan lemondod?</h2><p>Az időpontod felszabadul, más is lefoglalhatja.</p>
          <div className="gombok">
            <button type="button" className="gomb" disabled={busy} onClick={() => run(() => lemond(token))}>{busy ? "Lemondás…" : "Lemondom"}</button>
            <button type="button" className="gomb vonalas" onClick={() => setMode("")}>Mégsem</button>
          </div>
        </div>
      ) : (
        <div className="kezeles-kerdes">
          <h2>Válassz új időpontot</h2>
          {days ? <Naptar key={n} days={days} day={day} slot={slot} onDay={(d) => { setDay(d); setSlot(null); }} onSlot={setSlot} /> : <p role="status">Nézzük a szabad időpontokat…</p>}
          <div className="gombok">
            <button type="button" className="gomb" disabled={!slot || busy} onClick={() => run(() => athelyez(token, slot!.at))}>
              {busy ? "Áthelyezés…" : slot && day ? `Áthelyezem: ${dayLabel(day, true)} ${slot.start}` : "Áthelyezem"}</button>
            <button type="button" className="gomb vonalas" onClick={() => setMode("")}>Mégsem</button>
          </div>
        </div>
      )}
    </div>
  );
}
