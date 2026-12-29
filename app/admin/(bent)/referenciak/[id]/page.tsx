import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KepFeltolto } from "@/components/admin/KepFeltolto";
import { Kuld } from "@/components/admin/Kuld";
import { Uzenet, type Q } from "@/components/admin/Uzenet";
import { marka } from "@/config/marka";
import { adminDb } from "@/lib/auth";
import { getPackages } from "@/lib/settings";
import { kepFelirat } from "@/lib/types";
import { getWorks } from "@/lib/works";
import { kepTorol, munkaMent, munkaTorol } from "../../../actions";

export default async function AdminMunka({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Q }) {
  const d = await adminDb(), { id } = await params, isNew = id === "uj";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const w = isNew ? undefined : (await getWorks(d, { id, all: true }))[0];
  if (!isNew && !w) notFound();
  const packages = await getPackages(d, true);
  return (
    <>
      <Uzenet q={searchParams} />
      <h1>{w?.title ?? "Új munka"}</h1>
      {w ? <p><Link href={`/referenciak/${w.slug}`}>Megnézem az oldalon</Link></p> : <p className="halk">Előbb mentsd el, utána tölthetsz fel képet.</p>}
      {w?.media.length ? <ul className="admin-kepek">{w.media.map((m) => (
        <li key={m.id}><Image src={`/media/${m.id}`} alt={m.alt} width={m.width} height={m.height} sizes="300px" quality={70} /><p>{kepFelirat(m)}</p>
          <details className="kerdes"><summary className="gomb vonalas kicsi">Törlés</summary><form action={kepTorol}><input type="hidden" name="id" value={w.id} /><input type="hidden" name="kepId" value={m.id} /><p>Végleg törlöd?</p><Kuld className="gomb kicsi">Törlöm</Kuld></form></details></li>
      ))}</ul> : null}
      {w ? <KepFeltolto id={w.id} /> : null}
      <form action={munkaMent} className="admin-urlap">
        <h2>Adatok</h2>
        <input type="hidden" name="id" value={w?.id ?? ""} />
        <div className="sor">
          <div className="mezo"><label htmlFor="title">Cím</label><input id="title" name="title" defaultValue={w?.title} required /></div>
          <div className="mezo"><label htmlFor="car">Autó típusa</label><input id="car" name="car" defaultValue={w?.car} /></div>
        </div>
        <div className="sor">
          <div className="mezo"><label htmlFor="kind">Kategória</label><select id="kind" name="kind" defaultValue={w?.kind ?? "belso"}><option value="belso">Belső</option><option value="kulso">Külső</option><option value="polirozas">Polírozás</option></select></div>
          <div className="mezo"><label htmlFor="package_id">Csomag</label><select id="package_id" name="package_id" defaultValue={w?.package_id ?? ""}><option value="">Nincs megadva</option>{packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div className="mezo"><label htmlFor="brand">Ki dolgozott rajta</label><select id="brand" name="brand" defaultValue={w?.brand ?? "mv"}><option value="mv">{marka.nev}</option><option value="tars">{marka.tars.nev}</option></select></div>
        </div>
        <div className="mezo"><label htmlFor="problem">Mi volt a probléma</label><textarea id="problem" name="problem" defaultValue={w?.problem} /></div>
        <div className="mezo"><label htmlFor="done">Mit csináltatok</label><textarea id="done" name="done" defaultValue={w?.done} /></div>
        <div className="sor">
          <div className="mezo"><label htmlFor="video_url">Videó linkje</label><input id="video_url" name="video_url" type="url" defaultValue={w?.video_url ?? ""} placeholder="https://www.instagram.com/reel/…" /></div>
          <div className="mezo"><label htmlFor="sort">Sorrend</label><input id="sort" name="sort" inputMode="numeric" defaultValue={w?.sort ?? 0} /></div>
        </div>
        <label className="pipa"><input type="checkbox" name="valos" value="1" defaultChecked={w ? !w.sample : true} />Az autó típusa és a csomag valós adat</label>
        <label className="pipa"><input type="checkbox" name="featured" value="1" defaultChecked={w?.featured} />Látszik a főoldalon</label>
        <label className="pipa"><input type="checkbox" name="published" value="1" defaultChecked={w?.published ?? true} />Nyilvános</label>
        <Kuld>Mentés</Kuld>
      </form>
      {w ? <details className="kerdes"><summary className="gomb vonalas">Munka törlése</summary><form action={munkaTorol}><input type="hidden" name="id" value={w.id} /><p>A munka és a képei végleg törlődnek.</p><Kuld className="gomb kicsi">Végleg törlöm</Kuld></form></details> : null}
    </>
  );
}
