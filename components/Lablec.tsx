import Link from "next/link";
import { marka } from "@/config/marka";

export function Lablec() {
  return (
    <footer className="lablec">
      <p>{marka.nev} és {marka.tars.nev}</p>
      <ul>
        <li><Link href="/idopontfoglalas">Időpontfoglalás</Link></li>
        <li><Link href="/kapcsolat">Kapcsolat</Link></li>
        <li><Link href="/adatkezeles">Adatkezelés</Link></li>
        <li><a href={marka.instagram.url} rel="noopener">{marka.instagram.nev}</a></li>
        <li><a href={marka.tars.instagram.url} rel="noopener">{marka.tars.instagram.nev}</a></li>
      </ul>
    </footer>
  );
}
