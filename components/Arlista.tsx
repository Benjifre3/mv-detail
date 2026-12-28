import Link from "next/link";
import type { Package } from "@/lib/types";
import { listed, priceText } from "@/lib/pricing";
import { duration } from "@/lib/time";
import { Minta } from "./Minta";

/** A csomagok sorokban, mint egy műhely falán az árlista: név, tartalom, ár, saját gomb. */
export function Arlista({ csomagok }: { csomagok: Package[] }) {
  return (
    <ul className="arlista">
      {csomagok.map((p) => (
        <li key={p.id}>
          <h3>{p.name}</h3>
          <div className="arlista-tartalom">
            <p>{listed(p.contents)}</p>
            <p className="halk">{p.suits}</p>
          </div>
          <p className="arlista-ar szam">
            <strong className={p.price === null ? "arlista-szoveges" : undefined}>{priceText(p.price)}</strong>
            <span className="halk">kb. {duration(p.duration_min)} {p.duration_sample ? <Minta /> : null}</span>
          </p>
          <Link className="gomb vonalas" href={`/idopontfoglalas?csomag=${p.id}`} aria-label={`Ezt kérem: ${p.name}`}>Ezt kérem</Link>
        </li>
      ))}
    </ul>
  );
}
