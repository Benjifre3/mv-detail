import type { Metadata } from "next";
import Link from "next/link";
import { MunkaKep } from "@/components/Munka";
import { Minta } from "@/components/Minta";
import { db } from "@/lib/db";
import { kindLabel, type Kind } from "@/lib/types";
import { getWorks, wantUrl } from "@/lib/works";
import { marka } from "@/config/marka";

export const metadata: Metadata = {
  title: "Referenciák: előtte és utána",
  description: "Belső tisztítás, külső mosás és polírozás a saját munkáinkon, nagy képekben.",
  alternates: { canonical: "/referenciak" },
};

export default async function Referenciak({ searchParams }: { searchParams: Promise<{ szures?: string }> }) {
  const { szures } = await searchParams;
  const kind = szures && szures in kindLabel ? (szures as Kind) : undefined;
  const works = await getWorks(await db(), { kind });
  return (
    <>
      <div className="oldalfej"><h1>Referenciák</h1><p>Koppints egy munkára: ott látod, mi volt a gond, és melyik csomag készült.</p></div>
      <nav className="szuro" aria-label="Szűrés">
        <Link href="/referenciak" scroll={false} aria-current={kind ? undefined : "true"}>Mind</Link>
        {(Object.keys(kindLabel) as Kind[]).map((k) => (
          <Link key={k} href={`/referenciak?szures=${k}`} scroll={false} aria-current={kind === k ? "true" : undefined}>{kindLabel[k]}</Link>
        ))}
      </nav>
      {works.length ? (
        <ul className="reflista">
          {works.map((w, i) => (
            <li key={w.id} className="munka">
              <MunkaKep w={w} priority={i === 0} cimNelkul />
              <div className="munka-szoveg">
                <div><h2 className="cim-kicsi"><Link href={`/referenciak/${w.slug}`}>{w.title}</Link></h2>
                  <p className="halk">{kindLabel[w.kind]}{w.brand === "tars" ? `, ${marka.tars.nev}` : ""}</p></div>
                <p>{w.package_name ? <>Csomag: {w.package_name} {w.sample ? <Minta mit="A csomagot a tulajdonos erősíti meg" /> : null}</> : null}</p>
                <Link className="gomb vonalas" href={wantUrl(w)} aria-label={`Ilyet kérek: ${w.title}`}>Ilyet kérek</Link>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="oldalfej">Ebben a kategóriában még nincs feltöltött munka. <Link href="/referenciak">Mutasd az összeset</Link></p>}
    </>
  );
}
