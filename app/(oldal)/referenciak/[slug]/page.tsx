import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Galeria } from "@/components/Galeria";
import { Minta } from "@/components/Minta";
import { Helykitolto } from "@/components/Munka";
import { marka } from "@/config/marka";
import { db } from "@/lib/db";
import { listed, priceText } from "@/lib/pricing";
import { getPackages } from "@/lib/settings";
import { kindText } from "@/lib/types";
import { getWorks, wantUrl } from "@/lib/works";

type P = { params: Promise<{ slug: string }> };
const load = cache(async (slug: string) => (await getWorks(await db(), { slug }))[0]);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const w = await load((await params).slug);
  if (!w) return { title: "Nincs ilyen munka" };
  const description = w.problem || `${kindText(w.kind)} képekben: ${w.title}.`;
  return { title: `${w.title}, referencia`, description, alternates: { canonical: `/referenciak/${w.slug}` }, openGraph: { title: w.title, description, type: "article" } };
}

export default async function MunkaOldal({ params }: P) {
  const w = await load((await params).slug);
  if (!w) notFound();
  const d = await db();
  const all = await getWorks(d);
  const n = all.findIndex((x) => x.id === w.id);
  const pkg = (await getPackages(d)).find((p) => p.id === w.package_id);
  const missing = <><Minta mit="A tulajdonos írja meg" /> a tulajdonos adja meg</>;
  return (
    <article>
      <div className="oldalfej"><h1>{w.title}</h1></div>
      {w.media.length ? <Galeria kepek={w.media} /> : (
        <div className="kepsor-par kepsor">
          <Helykitolto cim="Előtte" mit="Ide a takarítás előtti fotó kerül, eredeti felbontásban." />
          <Helykitolto cim="Utána" mit="Ide ugyanaz a részlet kerül, ugyanabból a szögből, készen." />
        </div>
      )}
      <div className="adatlap">
        <dl>
          <div><dt>Autó</dt><dd>{w.car || missing} {w.car && w.sample ? <Minta mit="A típust a tulajdonos erősíti meg" /> : null}</dd></div>
          <div><dt>Csomag</dt><dd>{pkg ? <>{pkg.name}, {priceText(pkg.price)} {w.sample ? <Minta mit="A csomagot a tulajdonos erősíti meg" /> : null}</> : missing}</dd></div>
          <div><dt>Mi volt a probléma</dt><dd>{w.problem || missing}</dd></div>
          <div><dt>Mit csináltunk</dt><dd>{w.done || (pkg?.contents.length ? <>{listed(pkg.contents)} {w.sample ? <Minta mit="A csomag tartalma, a tulajdonos pontosítja" /> : null}</> : missing)}</dd></div>
          {w.brand === "tars" ? <div><dt>Ki dolgozott rajta</dt><dd>{marka.tars.nev}</dd></div> : null}
          {w.video_url ? <div><dt>Videó</dt><dd>{/\.(mp4|webm)$/i.test(w.video_url)
            ? <video src={w.video_url} controls preload="none" playsInline style={{ width: "100%" }} />
            : <a href={w.video_url} rel="noopener">Megnézem a videót</a>}</dd></div> : null}
        </dl>
        <div className="gombok"><Link className="gomb" href={wantUrl(w)}>Ilyet kérek</Link></div>
      </div>
      <nav className="lapozo" aria-label="További munkák">
        {n > 0 ? <Link href={`/referenciak/${all[n - 1].slug}`}>Előző: {all[n - 1].title}</Link> : null}
        {n < all.length - 1 ? <Link href={`/referenciak/${all[n + 1].slug}`}>Következő: {all[n + 1].title}</Link> : null}
      </nav>
    </article>
  );
}
