import Link from "next/link";
import { FoglalasSor } from "@/components/admin/FoglalasSor";
import { Uzenet, type Q } from "@/components/admin/Uzenet";
import { adminDb } from "@/lib/auth";
import { listBookings, listPending } from "@/lib/booking";
import { getClosedDays, getOpening } from "@/lib/settings";
import { addDays, clock, dayLabel, dayOf, isDay, toUtc, weekday } from "@/lib/time";

export default async function AdminNaptar({ searchParams }: { searchParams: Q }) {
  const d = await adminDb(), q = await searchParams;
  const today = dayOf(new Date());
  const day = typeof q.nap === "string" && isDay(q.nap) ? q.nap : today;
  const week = q.nezet === "het";
  const from = week ? addDays(day, 1 - weekday(day)) : day, count = week ? 7 : 1;
  const [bookings, pending, opening, closed] = [await listBookings(d, toUtc(from, 0), toUtc(addDays(from, count), 0)), await listPending(d), await getOpening(d), await getClosedDays(d, from)];
  const url = (nap: string, het = week) => `/admin?nap=${nap}${het ? "&nezet=het" : ""}`;
  const here = url(day);
  const days = Array.from({ length: count }, (_, i) => addDays(from, i));
  return (
    <>
      <Uzenet q={searchParams} />
      {pending.length ? (
        <section className="dontesre" aria-labelledby="dontesre">
          <h2 id="dontesre">Visszaigazolásra vár: {pending.length}</h2>
          {pending.map((b) => <FoglalasSor key={b.id} b={b} nap vissza={here} dontes />)}
        </section>
      ) : null}
      <section aria-labelledby="naptar">
        <div className="admin-naptarfej">
          <h1 id="naptar">{week ? `${dayLabel(from, true)} – ${dayLabel(addDays(from, 6), true)}` : dayLabel(day)}</h1>
          <div className="gombok">
            <Link className="gomb vonalas kicsi" href={url(addDays(day, -count))}>Előző</Link>
            <Link className="gomb vonalas kicsi" href={url(today)}>Ma</Link>
            <Link className="gomb vonalas kicsi" href={url(addDays(day, count))}>Következő</Link>
            <Link className="gomb vonalas kicsi" href={url(day, !week)}>{week ? "Napi nézet" : "Heti nézet"}</Link>
          </div>
        </div>
        <div className={week ? "het" : ""}>
          {days.map((x) => {
            const o = opening[weekday(x) - 1], shut = closed.find((c) => c.day === x);
            const list = bookings.filter((b) => dayOf(b.starts_at) === x);
            return (
              <div key={x} className={`admin-nap${x === today ? " admin-ma" : ""}`}>
                {week ? <h2><Link href={url(x, false)}>{dayLabel(x, true)}</Link></h2> : null}
                <p className="halk szam">{shut ? `Zárva${shut.reason ? `: ${shut.reason}` : ""}` : o.open_min === null ? "Zárva" : `Nyitva ${clock(o.open_min)}–${clock(o.close_min!)}`}</p>
                {list.length ? list.map((b) => <FoglalasSor key={b.id} b={b} vissza={here} />) : <p className="ures">Nincs foglalás.</p>}
                {!week ? <Link className="gomb" href={`/admin/uj?nap=${x}`}>Időpont felvétele erre a napra</Link> : null}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
