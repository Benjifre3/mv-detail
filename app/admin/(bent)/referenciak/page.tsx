import Link from "next/link";
import { Kuld } from "@/components/admin/Kuld";
import { Uzenet, type Q } from "@/components/admin/Uzenet";
import { adminDb } from "@/lib/auth";
import { kindLabel } from "@/lib/types";
import { getWorks } from "@/lib/works";
import { mappaBeolvas } from "../../actions";

export default async function AdminReferenciak({ searchParams }: { searchParams: Q }) {
  const works = await getWorks(await adminDb(), { all: true });
  return (
    <>
      <Uzenet q={searchParams} />
      <h1>Referenciák</h1>
      <div className="gombok"><Link className="gomb" href="/admin/referenciak/uj">Új munka</Link>
        <details className="kerdes"><summary className="gomb vonalas">Mappa beolvasása</summary><form action={mappaBeolvas}><p>A content/referenciak mappa munkái felülírják az itt szerkesztett szövegeket és képeket. Biztos?</p><Kuld className="gomb kicsi" varakozik="Beolvasás…">Beolvasom</Kuld></form></details></div>
      <ul className="reflista-admin">{works.map((w) => (
        <li key={w.id}><Link href={`/admin/referenciak/${w.id}`}>
          <strong>{w.title}</strong>
          <span className="halk">{kindLabel[w.kind]}, {w.media.length ? `${w.media.length} kép` : "nincs kép"}{w.sample ? ", MINTA" : ""}{w.published ? "" : ", rejtve"}{w.featured ? ", főoldalon" : ""}</span></Link></li>
      ))}</ul>
    </>
  );
}
