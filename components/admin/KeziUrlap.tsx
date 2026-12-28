"use client";
import { useActionState, useState } from "react";
import { keziFelvetel } from "@/app/admin/actions";
import { priceText, quote } from "@/lib/pricing";
import { duration } from "@/lib/time";
import type { Extra, Package, Size } from "@/lib/types";

export function KeziUrlap({ csomagok, meretek, extrak, nap }: { csomagok: Package[]; meretek: Size[]; extrak: Extra[]; nap: string }) {
  const [state, action, busy] = useActionState(keziFelvetel, {});
  const [v, setV] = useState({ csomag: csomagok[0]?.id ?? "", meret: meretek[0]?.id ?? "", extra: [] as string[], nap, ora: "", nev: "", telefon: "", auto: "", email: "", megjegyzes: "" });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const p = csomagok.find((x) => x.id === v.csomag), m = meretek.find((x) => x.id === v.meret);
  const q = p && m ? quote(p, m, extrak.filter((e) => v.extra.includes(e.id) && e.id !== p.id)) : null;
  return (
    <form action={action} className="admin-urlap">
      <div className="sor">
        <div className="mezo"><label htmlFor="csomag">Csomag</label><select id="csomag" name="csomag" value={v.csomag} onChange={set("csomag")}>{csomagok.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        <div className="mezo"><label htmlFor="meret">Méret</label><select id="meret" name="meret" value={v.meret} onChange={set("meret")}>{meretek.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></div>
      </div>
      {extrak.filter((e) => e.id !== v.csomag).map((e) => <label key={e.id} className="pipa"><input type="checkbox" name="extra" value={e.id} checked={v.extra.includes(e.id)} onChange={(x) => setV({ ...v, extra: x.target.checked ? [...v.extra, e.id] : v.extra.filter((i) => i !== e.id) })} />{e.label}</label>)}
      <div className="sor">
        <div className="mezo"><label htmlFor="nap">Nap</label><input id="nap" name="nap" type="date" value={v.nap} onChange={set("nap")} required /></div>
        <div className="mezo"><label htmlFor="ora">Kezdés</label><input id="ora" name="ora" type="time" step={300} value={v.ora} onChange={set("ora")} required /></div>
      </div>
      {q ? <p className="szam">Kb. {duration(q.minutes)}, {priceText(q.price)}</p> : null}
      <div className="sor">
        <div className="mezo"><label htmlFor="nev">Név</label><input id="nev" name="nev" value={v.nev} onChange={set("nev")} required /></div>
        <div className="mezo"><label htmlFor="telefon">Telefon</label><input id="telefon" name="telefon" type="tel" value={v.telefon} onChange={set("telefon")} required /></div>
      </div>
      <div className="sor">
        <div className="mezo"><label htmlFor="auto">Autó típusa</label><input id="auto" name="auto" value={v.auto} onChange={set("auto")} required /></div>
        <div className="mezo"><label htmlFor="email">E-mail (nem kötelező)</label><input id="email" name="email" type="email" value={v.email} onChange={set("email")} /></div>
      </div>
      <div className="mezo"><label htmlFor="megjegyzes">Megjegyzés</label><textarea id="megjegyzes" name="megjegyzes" value={v.megjegyzes} onChange={set("megjegyzes")} /></div>
      {state.hiba ? <p className="hiba" role="alert">{state.hiba}</p> : null}
      <button className="gomb" disabled={busy}>{busy ? "Felvétel…" : "Felveszem"}</button>
    </form>
  );
}
