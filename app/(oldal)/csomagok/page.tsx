import type { Metadata } from "next";
import Link from "next/link";
import { Arlista } from "@/components/Arlista";
import { CsomagTabla } from "@/components/CsomagTabla";
import { Minta } from "@/components/Minta";
import { feladatok, oszlopok } from "@/config/osszehasonlitas";
import { db } from "@/lib/db";
import { ft, priceText } from "@/lib/pricing";
import { getPackages, getSizes } from "@/lib/settings";
import { duration } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Csomagok és árak",
  description: "Belső tisztítás, külső mosás, kárpittisztítás és polírozás árakkal. Megmutatjuk, melyik csomag mikor elég.",
  alternates: { canonical: "/csomagok" },
};

export default async function Csomagok() {
  const d = await db();
  const [csomagok, meretek] = [await getPackages(d), await getSizes(d)];
  const p = (id: string) => csomagok.find((x) => x.id === id);
  const cols = oszlopok.flatMap((id) => p(id) ?? []);
  const deluxe = p("premium-deluxe")?.price, kulso = p("kulso")?.price, full = p("full-detail")?.price;
  const sporol = deluxe && kulso && full ? deluxe + kulso - full : 0;
  const helyzetek: [string, string][] = [
    ["Por és morzsa van benne, folt nincs", "alap"],
    ["A rések és a szellőzők is porosak, a szőnyegek sárosak", "premium"],
    ["Foltos az ülés, vagy már szaga van a kárpitnak", "premium-deluxe"],
    ["Belül rendben van, kívül koszos", "kulso"],
    ["Kívül-belül kell, mert eladod, vagy vége a télnek", "full-detail"],
    ["Karcos vagy matt a fényezés", "polirozas"],
  ];
  return (
    <>
      <div className="oldalfej"><h1>Csomagok és árak</h1><p>Indulj ki abból, milyen állapotban van az autód.</p></div>
      <dl className="valaszto">
        {helyzetek.map(([mikor, id]) => { const c = p(id); return c ? (
          <div key={id}><dt>{mikor}</dt><dd><Link href={`/idopontfoglalas?csomag=${id}`}>{c.name}</Link><span className="szam">{priceText(c.price)}</span></dd></div>
        ) : null; })}
      </dl>
      <section className="tabla-szakasz" aria-labelledby="mi">
        <h2 id="mi">Mi van benne</h2>
        <CsomagTabla oszlopok={cols.map((c) => ({ id: c.id, nev: c.name, ar: priceText(c.price) }))}
          sorok={feladatok.map(([nev, hol]) => ({ nev, van: cols.map((c) => (hol as string[]).includes(c.id)) }))} />
        {sporol > 0 ? <p className="arak-labjegyzet">A Premium Full Detail {ft(sporol)}-tal olcsóbb, mint a Premium Deluxe és a külső tisztítás külön.</p> : null}
      </section>
      <section className="arak" aria-labelledby="lista">
        <h2 id="lista">Árak és időtartamok</h2>
        <Arlista csomagok={csomagok} />
      </section>
      <section className="arak" aria-labelledby="meret">
        <h2 id="meret">Felár az autó mérete szerint</h2>
        <dl className="valaszto" style={{ margin: "28px 0 96px" }}>
          {meretek.map((m) => (
            <div key={m.id}><dt>{m.label}<br /><span className="halk" style={{ fontSize: "1rem" }}>{m.examples}</span></dt>
              <dd className="szam">{m.extra_price ? `+${ft(m.extra_price)}` : "nincs felár"}{m.extra_min ? `, +${duration(m.extra_min)}` : ""} {m.sample ? <Minta mit="A felárat a tulajdonos adja meg" /> : null}</dd></div>
          ))}
        </dl>
      </section>
    </>
  );
}
