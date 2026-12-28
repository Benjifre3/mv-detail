import { Kuld } from "@/components/admin/Kuld";
import { Uzenet, type Q } from "@/components/admin/Uzenet";
import { adminDb } from "@/lib/auth";
import { priceText } from "@/lib/pricing";
import { getExtras, getPackages, getSizes } from "@/lib/settings";
import { duration } from "@/lib/time";
import type { Package } from "@/lib/types";
import { csomagMent, kiegeszitoMent, meretMent } from "../../actions";

function CsomagUrlap({ p }: { p?: Package }) {
  const k = p?.id ?? "uj";
  return (
    <form action={csomagMent} className="admin-urlap">
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <div className="sor">
        <div className="mezo"><label htmlFor={`n${k}`}>Név</label><input id={`n${k}`} name="name" defaultValue={p?.name} required /></div>
        <div className="mezo"><label htmlFor={`a${k}`}>Ár (Ft)</label><input id={`a${k}`} name="price" inputMode="numeric" defaultValue={p?.price ?? ""} placeholder="üresen: egyeztetés után" /></div>
        <div className="mezo"><label htmlFor={`i${k}`}>Időtartam (perc)</label><input id={`i${k}`} name="duration_min" inputMode="numeric" defaultValue={p?.duration_min ?? 60} required /></div>
      </div>
      <div className="mezo"><label htmlFor={`t${k}`}>Tartalom, soronként egy</label><textarea id={`t${k}`} name="contents" rows={5} defaultValue={p?.contents.join("\n")} /></div>
      <div className="mezo"><label htmlFor={`m${k}`}>Mikor elég</label><textarea id={`m${k}`} name="suits" rows={2} defaultValue={p?.suits} /></div>
      <label className="pipa"><input type="checkbox" name="valos" value="1" defaultChecked={p ? !p.duration_sample : false} /><span>Az időtartam valós, lekerülhet róla a MINTA jelölés.</span></label>
      <label className="pipa"><input type="checkbox" name="active" value="1" defaultChecked={p?.active ?? true} />Foglalható, látszik az oldalon</label>
      <Kuld>Mentés</Kuld>
    </form>
  );
}
export default async function AdminCsomagok({ searchParams }: { searchParams: Q }) {
  const d = await adminDb();
  const [packages, sizes, extras] = [await getPackages(d, true), await getSizes(d), await getExtras(d)];
  return (
    <>
      <Uzenet q={searchParams} />
      <h1>Csomagok, árak, időtartamok</h1>
      {packages.map((p) => (
        <details key={p.id} className="lenyilo"><summary><strong>{p.name}</strong><span className="szam">{priceText(p.price)}, {duration(p.duration_min)}{p.active ? "" : ", rejtve"}</span></summary><CsomagUrlap p={p} /></details>
      ))}
      <details className="lenyilo"><summary><strong>Új csomag</strong></summary><CsomagUrlap /></details>
      <h2>Autóméretek</h2>
      {sizes.map((m) => (
        <details key={m.id} className="lenyilo"><summary><strong>{m.label}</strong><span className="szam">+{priceText(m.extra_price)}, +{duration(m.extra_min)}</span></summary>
          <form action={meretMent} className="admin-urlap"><input type="hidden" name="id" value={m.id} />
            <div className="sor">
              <div className="mezo"><label htmlFor={`l${m.id}`}>Név</label><input id={`l${m.id}`} name="label" defaultValue={m.label} /></div>
              <div className="mezo"><label htmlFor={`f${m.id}`}>Felár (Ft)</label><input id={`f${m.id}`} name="extra_price" inputMode="numeric" defaultValue={m.extra_price} /></div>
              <div className="mezo"><label htmlFor={`p${m.id}`}>Plusz idő (perc)</label><input id={`p${m.id}`} name="extra_min" inputMode="numeric" defaultValue={m.extra_min} /></div>
            </div>
            <div className="mezo"><label htmlFor={`e${m.id}`}>Példák</label><input id={`e${m.id}`} name="examples" defaultValue={m.examples} /></div>
            <label className="pipa"><input type="checkbox" name="valos" value="1" defaultChecked={!m.sample} />Valós adat</label><Kuld>Mentés</Kuld></form></details>
      ))}
      <h2>Kiegészítők</h2>
      {extras.map((e) => (
        <details key={e.id} className="lenyilo"><summary><strong>{e.label}</strong><span className="szam">+{duration(e.extra_min)}</span></summary>
          <form action={kiegeszitoMent} className="admin-urlap"><input type="hidden" name="id" value={e.id} />
            <div className="sor">
              <div className="mezo"><label htmlFor={`x${e.id}`}>Név</label><input id={`x${e.id}`} name="label" defaultValue={e.label} /></div>
              <div className="mezo"><label htmlFor={`y${e.id}`}>Plusz idő (perc)</label><input id={`y${e.id}`} name="extra_min" inputMode="numeric" defaultValue={e.extra_min} /></div>
            </div>
            <div className="mezo"><label htmlFor={`z${e.id}`}>Mit írjon meg az ügyfél</label><input id={`z${e.id}`} name="hint" defaultValue={e.hint} /></div>
            <label className="pipa"><input type="checkbox" name="valos" value="1" defaultChecked={!e.sample} />Valós adat</label><Kuld>Mentés</Kuld></form></details>
      ))}
    </>
  );
}
