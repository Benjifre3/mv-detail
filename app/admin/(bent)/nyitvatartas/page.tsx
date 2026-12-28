import { Kuld } from "@/components/admin/Kuld";
import { Uzenet, type Q } from "@/components/admin/Uzenet";
import { adminDb } from "@/lib/auth";
import { getClosedDays, getOpening, getRules } from "@/lib/settings";
import { clock, dayLabel, dayOf } from "@/lib/time";
import { nyitvatartasMent, zartNapFelvesz, zartNapTorol } from "../../actions";

const napok = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"];
export default async function Nyitvatartas({ searchParams }: { searchParams: Q }) {
  const d = await adminDb();
  const [opening, rules, closed] = [await getOpening(d), await getRules(d), await getClosedDays(d, dayOf(new Date()))];
  const ev = dayOf(new Date()).slice(0, 4);
  const num = (name: string, label: string, value: number, hint: string) => (
    <div className="mezo"><label htmlFor={name}>{label}</label><p className="segit">{hint}</p><input id={name} name={name} inputMode="numeric" defaultValue={value} required /></div>
  );
  return (
    <>
      <Uzenet q={searchParams} />
      <h1>Nyitvatartás és zárt napok</h1>
      <form action={nyitvatartasMent} className="admin-urlap">
        <h2>Heti nyitvatartás</h2>
        {opening.map((o) => (
          <fieldset key={o.weekday} className="napsor">
            <legend>{napok[o.weekday - 1]}</legend>
            <input name={`nyit${o.weekday}`} type="time" aria-label="Nyitás" defaultValue={o.open_min === null ? "09:00" : clock(o.open_min)} />
            <input name={`zar${o.weekday}`} type="time" aria-label="Zárás" defaultValue={o.close_min === null ? "18:00" : clock(o.close_min)} />
            <label className="pipa"><input type="checkbox" name={`zarva${o.weekday}`} value="1" defaultChecked={o.open_min === null} />Zárva</label>
          </fieldset>
        ))}
        <label className="pipa"><input type="checkbox" name="valosOra" value="1" defaultChecked={!rules.hoursSample} /><span>Ez a valós nyitvatartás. A MINTA jelölés lekerül az oldalról.</span></label>
        <h2>Foglalási szabályok</h2>
        {num("bufferMin", "Szünet két autó között (perc)", rules.bufferMin, "Ennyi idő marad ki minden munka után.")}
        {num("stepMin", "Kezdések sűrűsége (perc)", rules.stepMin, "30 percnél 14:00, 14:30, 15:00 és így tovább.")}
        {num("leadHours", "Legkorábbi foglalás (óra)", rules.leadHours, "Ennyi órával előre kell foglalni.")}
        {num("horizonDays", "Meddig foglalható előre (nap)", rules.horizonDays, "A naptár eddig mutat szabad napokat.")}
        <label className="pipa"><input type="checkbox" name="valosSzabaly" value="1" defaultChecked={!rules.rulesSample} /><span>Ezek a szabályok véglegesek.</span></label>
        <Kuld>Mentés</Kuld>
      </form>
      <section className="admin-urlap">
        <h2>Zárt napok</h2>
        <form action={zartNapFelvesz} className="admin-urlap">
          <div className="sor">
            <div className="mezo"><label htmlFor="tol">Ettől a naptól</label><input id="tol" name="tol" type="date" required /></div>
            <div className="mezo"><label htmlFor="ig">Eddig (nem kötelező)</label><input id="ig" name="ig" type="date" /></div>
            <div className="mezo"><label htmlFor="ok">Miért (csak neked)</label><input id="ok" name="ok" placeholder="például szabadság" /></div>
          </div>
          <Kuld className="gomb vonalas">Lezárom</Kuld>
        </form>
        {closed.length ? <ul className="zartlista">{closed.map((c) => (
          <li key={c.day}><span>{c.day.slice(0, 4) === ev ? "" : `${c.day.slice(0, 4)}. `}{dayLabel(c.day)}{c.reason ? `: ${c.reason}` : ""}</span><form action={zartNapTorol}><input type="hidden" name="nap" value={c.day} /><Kuld className="gomb vonalas kicsi">Újra nyitom</Kuld></form></li>
        ))}</ul> : <p className="halk">Nincs zárt nap felvéve.</p>}
      </section>
    </>
  );
}
