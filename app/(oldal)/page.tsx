import Link from "next/link";
import { Arlista } from "@/components/Arlista";
import { Fenycso } from "@/components/Fenycso";
import { Minta } from "@/components/Minta";
import { MunkaKep } from "@/components/Munka";
import { NyitoKep, parMod } from "@/components/NyitoKep";
import { Polir } from "@/components/Polir";
import { TisztuloAuto } from "@/components/TisztuloAuto";
import { marka } from "@/config/marka";
import { availability } from "@/lib/booking";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/env";
import { ft } from "@/lib/pricing";
import { getPackages, getRules } from "@/lib/settings";
import { dayLabel } from "@/lib/time";
import { getWorks, wantUrl } from "@/lib/works";

export const dynamic = "force-dynamic";
export const metadata = {
  description: "Autók belső és külső tisztítása, kárpittisztítás, polírozás. Nézd meg a munkáinkat és az árakat, és foglalj időpontot a naptárból.",
  alternates: { canonical: "/" },
};

export default async function Fooldal() {
  const d = await db();
  const [csomagok, munkak, rules] = await Promise.all([getPackages(d), getWorks(d, { featured: true }), getRules(d)]);
  const min = Math.min(...csomagok.flatMap((p) => p.price ?? []));
  const rovid = Math.min(...csomagok.map((p) => p.duration_min));
  const szabad = (await availability(d, rovid)).find((x) => x.status === "szabad");
  const sajat = munkak.filter((w) => w.brand === "mv"), tars = munkak.filter((w) => w.brand === "tars");
  const [elso, ...tobbi] = sajat;

  // Csak valós adat kerül bele: cím, nyitvatartás és értékelés addig nem, amíg nincs meg.
  const schema = {
    "@context": "https://schema.org", "@type": "AutomotiveBusiness", name: marka.nev, slogan: marka.motto, url: siteUrl(),
    telephone: marka.telefon.link.slice(4), email: marka.email, image: `${siteUrl()}/opengraph-image`, sameAs: [marka.instagram.url, marka.tars.instagram.url],
    ...(marka.cim ? { address: marka.cim } : {}),
    makesOffer: csomagok.filter((p) => p.price !== null).map((p) => ({
      "@type": "Offer", price: p.price, priceCurrency: "HUF", itemOffered: { "@type": "Service", name: p.name, description: p.contents.join(", ") },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <TisztuloAuto>
        <h1>{marka.motto}</h1>
        <p>Belső és külső tisztítás, kárpittisztítás, polírozás. <span className="egyben">{ft(min)}-tól</span>, előre foglalt időpontra.</p>
        <div className="gombok" data-nyito-gombok>
          <Link className="gomb" href="/idopontfoglalas">Időpontot foglalok</Link>
          <a className="gomb vonalas csak-mobil" href={marka.telefon.link}>Hívás</a>
        </div>
      </TisztuloAuto>
      <Polir />

      <section className="munkak" aria-labelledby="munkak">
        <div className="szakaszcim"><h2 id="munkak">Autók, amiket mi takarítottunk ki</h2><Link href="/referenciak">Összes referencia</Link></div>
        <Fenycso kep={<NyitoKep />} elotte={parMod ? <NyitoKep role="elotte" /> : undefined} />
        <p className="fenycso-alairas">Egy BMW világos bőr belseje, tisztítás után. Húzd végig rajta a lámpát.</p>
        {elso ? (
          <article className="munka">
            <MunkaKep w={elso} />
            <div className="munka-szoveg">
              <h3><Link href={`/referenciak/${elso.slug}`}>{elso.title}</Link></h3>
              <p>{elso.problem}</p>
              <Link className="gomb vonalas" href={wantUrl(elso)}>Ilyet kérek</Link>
            </div>
          </article>
        ) : null}
        {tobbi.length ? (
          <div className="munka-lepcso">
            {tobbi.map((w, i) => (
              <article key={w.id} className="munka">
                <MunkaKep w={w} par={i % 2 === 0} href={`/referenciak/${w.slug}`} />
                {w.media.length ? <p className="munka-sor"><Link href={`/referenciak/${w.slug}`}>{w.title}</Link></p> : null}
              </article>
            ))}
          </div>
        ) : null}
      </section>

      <section className="arak" aria-labelledby="arak">
        <h2 id="arak">Mennyibe kerül</h2>
        <Arlista csomagok={csomagok} />
        <p className="halk arak-labjegyzet">Nagyobb autónál felár lehet, a pontos összeget foglalás közben látod. <Link href="/csomagok">Melyik csomag mikor elég?</Link></p>
      </section>

      <section className="tars" aria-labelledby="tars">
        <div className="tars-tabla">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={marka.tars.logo.src} alt={marka.tars.logo.alt} width={marka.tars.logo.width} height={marka.tars.logo.height} loading="lazy" />
          <h2 id="tars">Polírozás és külső munkák</h2>
          <p>Karcos vagy matt fényezés, egyedi kérés: ezeken az {marka.tars.nev} dolgozik. Megnézzük az autót, és munka előtt megmondjuk az árat.</p>
          <Link className="gomb tars-gomb" href="/idopontfoglalas?csomag=polirozas">Polírozást kérek</Link>
        </div>
        <div className="tars-kepek">
          {tars.map((w) => <Link key={w.id} href={`/referenciak/${w.slug}`} className="tars-munka"><MunkaKep w={w} /></Link>)}
        </div>
      </section>

      <section className="menet" aria-labelledby="menet">
        <h2 id="menet">Így foglalsz időpontot</h2>
        <ol>
          <li><h3>Csomagot választasz</h3><p>Látod az árát, és hogy kb. mennyi ideig tart.</p></li>
          <li><h3>Megadod az autót</h3><p>Típus és méret. Fotót is küldhetsz az állapotáról.</p></li>
          <li><h3>Kinézel egy napot</h3><p>{szabad
            ? <>A legközelebbi szabad nap most: <strong>{dayLabel(szabad.day)}</strong>. {rules.hoursSample ? <Minta mit="Mintanyitvatartás alapján számolva" /> : null}</>
            : <>Csak azokat a kezdéseket látod, amelyekbe a munka belefér.</>}</p></li>
          <li><h3>Visszaigazoljuk</h3><p>Addig fenntartjuk a helyet. A döntésünkről e-mailt kapsz.</p></li>
        </ol>
        <Link className="gomb" href="/idopontfoglalas">Időpontot foglalok</Link>
      </section>

      <section className="hivas" aria-labelledby="hivas">
        <h2 id="hivas">Kérdésed van?</h2>
        <a className="hivas-szam szam" href={marka.telefon.link}>{marka.telefon.kiirva}</a>
        <p><a href={`mailto:${marka.email}`}>{marka.email}</a></p>
      </section>
    </>
  );
}
