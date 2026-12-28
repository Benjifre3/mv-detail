import Link from "next/link";
import { priceText } from "@/lib/pricing";
import { dayLabel, dayOf, timeOf } from "@/lib/time";
import { statusLabel, type Booking } from "@/lib/types";
import { elutasit, visszaigazol } from "@/app/admin/actions";
import { Kuld } from "./Kuld";

export function FoglalasSor({ b, nap, vissza, dontes }: { b: Booking; nap?: boolean; vissza: string; dontes?: boolean }) {
  return (
    <article className={`fsor fsor-${b.status}`}>
      <Link href={`/admin/foglalas/${b.id}`} className="fsor-link">
        <p className="fsor-ido szam">{nap ? `${dayLabel(dayOf(b.starts_at), true)} ` : ""}{timeOf(b.starts_at)}–{timeOf(b.ends_at)}</p>
        <p className="fsor-cim">{b.package_name}</p>
        <p>{b.car}</p>
        <p className="halk">{b.name}{b.photo_count ? `, ${b.photo_count} fotó` : ""}</p>
        <p className="fsor-allapot">{statusLabel[b.status]}</p>
      </Link>
      {dontes ? (
        <div className="fsor-gombok">
          <p className="szam">{priceText(b.price)}</p>
          <a className="gomb vonalas kicsi" href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}>Hívás</a>
          <details className="kerdes"><summary className="gomb vonalas kicsi">Elutasítás</summary>
            <form action={elutasit}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="vissza" value={vissza} /><p>Levelet kap róla. Biztos?</p><Kuld className="gomb kicsi">Elutasítom</Kuld></form></details>
          <form action={visszaigazol}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="vissza" value={vissza} /><Kuld className="gomb kicsi">Visszaigazolom</Kuld></form>
        </div>
      ) : null}
    </article>
  );
}
