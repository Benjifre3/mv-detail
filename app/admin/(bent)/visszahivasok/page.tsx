import { Kuld } from "@/components/admin/Kuld";
import { adminDb } from "@/lib/auth";
import { dayLabel, dayOf, timeOf } from "@/lib/time";
import { visszahivva } from "../../actions";

export default async function Visszahivasok() {
  const d = await adminDb();
  const list = await d.query<{ id: string; created_at: Date; name: string; phone: string; note: string; done: boolean }>("SELECT * FROM callbacks ORDER BY done, created_at DESC LIMIT 100");
  return (
    <>
      <h1>Visszahívások</h1>
      {list.length ? list.map((c) => (
        <article key={c.id} className={`hivassor${c.done ? " hivassor-kesz" : ""}`}>
          <div><p><strong>{c.name}</strong></p><p>{c.note || "Nem írt megjegyzést."}</p><p className="halk szam">{dayLabel(dayOf(new Date(c.created_at)), true)} {timeOf(new Date(c.created_at))}</p></div>
          <div className="gombok"><a className="gomb kicsi" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>{c.phone}</a>
            <form action={visszahivva}><input type="hidden" name="id" value={c.id} /><Kuld className="gomb vonalas kicsi">{c.done ? "Mégsem kész" : "Felhívtam"}</Kuld></form></div>
        </article>
      )) : <p className="ures">Most senki nem vár visszahívásra.</p>}
    </>
  );
}
