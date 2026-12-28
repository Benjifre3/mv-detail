import Link from "next/link";
export default function NotFound() {
  return <div className="oldalfej"><h1>Ez az oldal nem található</h1><p>Lehet, hogy elírtad a címet, vagy a link már nem él.</p><div className="gombok"><Link className="gomb" href="/">Főoldal</Link><Link className="gomb vonalas" href="/idopontfoglalas">Időpontot foglalok</Link></div></div>;
}
