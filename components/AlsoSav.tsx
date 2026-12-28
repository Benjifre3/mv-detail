"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { marka } from "@/config/marka";

/** Rögzített mobil sáv. A foglalásnál és a foglalás kezelőlapján nincs, és a nyitóképen sem, amíg ugyanez a két gomb ott látszik. */
export function AlsoSav() {
  const path = usePathname();
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    const el = document.querySelector("[data-nyito-gombok]");
    if (!el) { setCovered(false); return; }
    const o = new IntersectionObserver(([e]) => setCovered(e.isIntersecting));
    o.observe(el);
    return () => o.disconnect();
  }, [path]);
  if (path.startsWith("/idopontfoglalas") || path.startsWith("/foglalas")) return null;
  return (
    <nav aria-label="Hívás és foglalás" className={`alsosav${covered ? " alsosav-rejtve" : ""}`}>
      <a className="gomb vonalas" href={marka.telefon.link}>Hívás</a>
      <Link className="gomb" href="/idopontfoglalas">Időpontot foglalok</Link>
    </nav>
  );
}
