import Image from "next/image";
import Link from "next/link";
import type { Media, Work } from "@/lib/types";
import { roleLabel } from "@/lib/works";

export function Foto({ m, sizes = "100vw", priority, felirat }: { m: Media; sizes?: string; priority?: boolean; felirat?: boolean }) {
  return (
    <span className="foto">
      <Image src={`/media/${m.id}`} alt={m.alt} width={m.width} height={m.height} sizes={sizes} quality={80} priority={priority} />
      {felirat ? <span className="foto-felirat">{roleLabel[m.role]}</span> : null}
    </span>
  );
}

/** Jelölt helykitöltő: megmondja, milyen kép kerül ide. Sosem stock fotó. */
export function Helykitolto({ cim, mit, href }: { cim?: string; mit: string; href?: string }) {
  return (
    <div className="helykitolto">
      <p><span className="minta">MINTA</span></p>
      {cim ? <p className="helykitolto-cim">{href ? <Link href={href}>{cim}</Link> : cim}</p> : null}
      <p className="halk">{mit}</p>
    </div>
  );
}

/** Egy munka képsora a képernyő teljes szélességében: képpár egymás mellett, vagy egyetlen nagy kép. */
export function MunkaKep({ w, priority, par, href, cimNelkul }: { w: Work; /** Ha a cím úgyis ott áll a kép alatt */ cimNelkul?: boolean; priority?: boolean; /** Helykitöltőnél két fél: előtte és utána */ par?: boolean; href?: string }) {
  const before = w.media.find((m) => m.role === "elotte"), after = w.media.find((m) => m.role === "utana");
  if (before && after) return (
    <div className="kepsor kepsor-par">
      <Foto m={before} sizes="(min-width: 700px) 50vw, 100vw" priority={priority} felirat />
      <Foto m={after} sizes="(min-width: 700px) 50vw, 100vw" priority={priority} felirat />
    </div>
  );
  const one = after ?? w.media[0];
  if (one) return <div className="kepsor"><Foto m={one} priority={priority} /></div>;
  if (par) return (
    <div className="kepsor kepsor-par">
      <Helykitolto cim={w.title} mit="Ide a takarítás előtti fotó kerül." href={href} />
      <Helykitolto cim="Utána" mit="Ide a kész munka fotója kerül, ugyanabból a szögből." />
    </div>
  );
  return <Helykitolto cim={cimNelkul ? undefined : w.title} mit="Ide a saját fotónk kerül, eredeti felbontásban." href={href} />;
}
