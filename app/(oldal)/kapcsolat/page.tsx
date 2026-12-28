import type { Metadata } from "next";
import Link from "next/link";
import { FenySor } from "@/components/FenySor";
import { Minta } from "@/components/Minta";
import { marka } from "@/config/marka";
import { db } from "@/lib/db";
import { getOpening, getRules } from "@/lib/settings";
import { clock } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Kapcsolat", description: `Hívj minket: ${marka.telefon.kiirva}, vagy írj: ${marka.email}. Hétköznap délután és hétvégén dolgozunk.`,
  alternates: { canonical: "/kapcsolat" },
};
const napok = ["hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat", "vasárnap"];

export default async function Kapcsolat() {
  const d = await db();
  const [opening, rules] = [await getOpening(d), await getRules(d)];
  // Az egymást követő, azonos nyitvatartású napokat összevonja.
  const groups: { from: number; to: number; text: string }[] = [];
  for (const o of opening) {
    const text = o.open_min === null ? "zárva" : `${clock(o.open_min)}–${clock(o.close_min!)}`;
    const last = groups.at(-1);
    if (last?.text === text) last.to = o.weekday; else groups.push({ from: o.weekday, to: o.weekday, text });
  }
  const sorok = [
    { mi: "Telefon", szoveg: marka.telefon.kiirva, href: marka.telefon.link, fo: true },
    { mi: "E-mail", szoveg: marka.email, href: `mailto:${marka.email}` },
    { mi: `${marka.nev} Instagram`, szoveg: marka.instagram.nev, href: marka.instagram.url },
    { mi: `${marka.tars.nev} Instagram`, szoveg: marka.tars.instagram.nev, href: marka.tars.instagram.url },
  ];
  return (
    <div className="kapcsolat">
      <div className="kapcsolat-fej"><h1>Kapcsolat</h1><p>Ha bármi kérdésed van, hívj minket. Időpontot itt, az oldalon is foglalhatsz.</p></div>
      <FenySor className="fenysor kapcsolat-lista">
        {sorok.map((s) => (
          <a key={s.href} href={s.href} rel={s.href.startsWith("http") ? "noopener" : undefined} className={s.fo ? "fs-fo szam" : undefined}>
            <span className="fs-szo">{s.szoveg}</span> <span className="fs-mi">{s.mi}</span>
          </a>
        ))}
        <Link href="/idopontfoglalas"><span className="fs-szo">Időpontot foglalok</span></Link>
      </FenySor>
      <dl>
        <div><dt>Nyitvatartás {rules.hoursSample ? <Minta /> : null}</dt>
          {groups.map((g) => <dd key={g.from} className="szam">{g.from === g.to ? napok[g.from - 1] : g.to === g.from + 1 ? `${napok[g.from - 1]} és ${napok[g.to - 1]}` : `${napok[g.from - 1]}–${napok[g.to - 1]}`}: {g.text}</dd>)}</div>
        <div><dt>Cím</dt><dd>{marka.cim ?? <><Minta /> a tulajdonos adja meg</>}</dd></div>
      </dl>
    </div>
  );
}
