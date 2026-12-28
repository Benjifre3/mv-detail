import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Kezeles } from "@/components/foglalas/Kezeles";
import { marka } from "@/config/marka";
import { getBooking } from "@/lib/booking";
import { db } from "@/lib/db";
import { readToken } from "@/lib/env";
import { priceText } from "@/lib/pricing";
import { dayLabel, dayOf, timeOf } from "@/lib/time";
import "@/components/foglalas/foglalas.css";

export const metadata: Metadata = { title: "A foglalásod", robots: { index: false, follow: false } };

export default async function Foglalas({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ uj?: string }> }) {
  const token = decodeURIComponent((await params).token);
  const id = readToken(token);
  const b = id ? await getBooking(await db(), id) : null;
  if (!b) notFound();
  const fresh = (await searchParams).uj === "1";
  const live = b.status === "pending" || b.status === "confirmed", future = b.starts_at > new Date();
  const [cim, szoveg] = {
    pending: [fresh ? "Megkaptuk a kérésedet" : "Visszaigazolásra vár", "Az időpontot fenntartjuk neked, de még nem végleges. E-mailt kapsz, amint visszaigazoltuk."],
    confirmed: ["Az időpontod végleges", "Várunk a megbeszélt időben. Előző nap emlékeztetőt küldünk."],
    declined: ["Ezt az időpontot nem tudjuk vállalni", "Válassz másikat, vagy hívj minket, és keresünk neked jót."],
    cancelled: ["Lemondtad ezt az időpontot", "Ha később újra jönnél, foglalj másikat."],
  }[b.status];
  return (
    <div className="foglalo foglalas-lap">
      <h1>{cim}</h1>
      <p className="foglalas-alcim">{szoveg}</p>
      <dl className="foglalas-adat">
        <div><dt>Időpont</dt><dd className={`szam${live ? "" : " athuzva"}`}>{dayLabel(dayOf(b.starts_at))}, {timeOf(b.starts_at)}<br />kész kb. {timeOf(b.ends_at)}</dd></div>
        <div><dt>Csomag</dt><dd>{b.package_name}{b.extras.map((e) => <span key={e.id}><br />{e.label}</span>)}</dd></div>
        <div><dt>Autó</dt><dd>{b.car}</dd></div>
        <div><dt>Ár</dt><dd className="szam">{priceText(b.price)}</dd></div>
      </dl>
      {live && future ? (
        <>
          <p><a href={`/foglalas/${token}/idopont.ics`}>Naptárba teszem</a></p>
          <Kezeles token={token} />
        </>
      ) : <div className="gombok"><Link className="gomb" href="/idopontfoglalas">Új időpontot foglalok</Link></div>}
      <p className="halk">Kérdésed van? Hívj: <a href={marka.telefon.link}>{marka.telefon.kiirva}</a></p>
    </div>
  );
}
