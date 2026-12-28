import { notFound } from "next/navigation";
import { Kuld } from "@/components/admin/Kuld";
import { Uzenet, type Q } from "@/components/admin/Uzenet";
import { adminDb } from "@/lib/auth";
import { getBooking } from "@/lib/booking";
import { priceText } from "@/lib/pricing";
import { dayLabel, dayOf, duration, timeOf } from "@/lib/time";
import { statusLabel } from "@/lib/types";
import { athelyezAdmin, elutasit, lemondat, megjegyzesAdmin, visszaigazol } from "../../../actions";

export default async function AdminFoglalas({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Q }) {
  const d = await adminDb();
  const b = await getBooking(d, (await params).id);
  if (!b) notFound();
  const photos = await d.query<{ id: string }>("SELECT id FROM booking_photos WHERE booking_id=$1 ORDER BY sort", [b.id]);
  const mails = await d.query<{ id: string; at: Date; kind: string; recipient: string; error: string | null }>("SELECT id,at,kind,recipient,error FROM mail_log WHERE booking_id=$1 ORDER BY id DESC", [b.id]);
  const live = b.status === "pending" || b.status === "confirmed";
  const hidden = <><input type="hidden" name="id" value={b.id} /><input type="hidden" name="vissza" value={`/admin/foglalas/${b.id}`} /></>;
  return (
    <>
      <Uzenet q={searchParams} />
      <h1>{b.package_name}, {b.car}</h1>
      <p className={`allapot allapot-${b.status}`}>{statusLabel[b.status]}</p>
      <div className="gombok">
        <a className="gomb vonalas" href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}>Hívás: {b.phone}</a>
        {b.status === "pending" ? <form action={visszaigazol}>{hidden}<Kuld>Visszaigazolom</Kuld></form> : null}
        {live ? <details className="kerdes"><summary className="gomb vonalas">{b.status === "pending" ? "Elutasítás" : "Lemondás"}</summary>
          <form action={b.status === "pending" ? elutasit : lemondat}>{hidden}<p>{b.email ? "Levelet kap róla." : "Nincs e-mail címe, neked kell szólnod."} Biztos?</p><Kuld className="gomb kicsi">{b.status === "pending" ? "Elutasítom" : "Lemondom"}</Kuld></form></details> : null}
      </div>
      <dl className="tabla-dl">
        <div><dt>Időpont</dt><dd className="szam">{dayLabel(dayOf(b.starts_at))}, {timeOf(b.starts_at)}–{timeOf(b.ends_at)} ({duration((b.ends_at.getTime() - b.starts_at.getTime()) / 60000)})</dd></div>
        <div><dt>Ár</dt><dd>{priceText(b.price)}</dd></div>
        <div><dt>Méret</dt><dd>{b.size_label}</dd></div>
        {b.extras.length ? <div><dt>Kiegészítő</dt><dd>{b.extras.map((e) => e.label).join(", ")}</dd></div> : null}
        <div><dt>Név</dt><dd>{b.name}</dd></div>
        <div><dt>E-mail</dt><dd>{b.email ? <a href={`mailto:${b.email}`}>{b.email}</a> : "nincs"}</dd></div>
        <div><dt>Megjegyzés</dt><dd style={{ whiteSpace: "pre-line" }}>{b.note || "nincs"}</dd></div>
        <div><dt>Honnan jött</dt><dd>{b.source === "web" ? "weboldal" : "kézi felvétel"}</dd></div>
      </dl>
      {photos.length ? <div className="admin-fotok">{photos.map((p, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <a key={p.id} href={`/admin/foto/${p.id}`} target="_blank"><img src={`/admin/foto/${p.id}`} alt={`${i + 1}. fotó az autóról`} loading="lazy" /></a>))}</div> : null}
      {live ? (
        <form action={athelyezAdmin} className="admin-urlap">
          <h2>Áthelyezés</h2>
          {hidden}
          <div className="sor">
            <div className="mezo"><label htmlFor="nap">Nap</label><input id="nap" name="nap" type="date" defaultValue={dayOf(b.starts_at)} required /></div>
            <div className="mezo"><label htmlFor="ora">Kezdés</label><input id="ora" name="ora" type="time" step={300} defaultValue={timeOf(b.starts_at)} required /></div>
          </div>
          <p className="halk">Áthelyezéskor a foglalás visszaigazolt lesz, és az ügyfél levelet kap.</p>
          <Kuld className="gomb vonalas">Áthelyezem</Kuld>
        </form>
      ) : null}
      <form action={megjegyzesAdmin} className="admin-urlap">
        <div className="mezo"><label htmlFor="admin_note">Belső megjegyzés</label><p className="segit">Az ügyfél nem látja.</p><textarea id="admin_note" name="admin_note" defaultValue={b.admin_note} /></div>
        {hidden}<Kuld className="gomb vonalas">Mentés</Kuld>
      </form>
      {mails.length ? <section><h2>Levelek</h2><ul className="naplo szam">{mails.map((m) => <li key={m.id}>{dayLabel(dayOf(new Date(m.at)), true)} {timeOf(new Date(m.at))}, {m.recipient}: {m.error ? `nem ment el (${m.error})` : process.env.SMTP_URL ? "elküldve" : "fájlba mentve, nincs e-mail beállítva"}</li>)}</ul></section> : null}
    </>
  );
}
