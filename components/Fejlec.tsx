"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { marka } from "@/config/marka";
import { FenySor } from "./FenySor";
import { Kurzor } from "./Kurzor";

const pontok = [["/referenciak", "Referenciák"], ["/csomagok", "Csomagok és árak"], ["/kapcsolat", "Kapcsolat"]] as const;

export function Fejlec() {
  const path = usePathname();
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => { if (menu.current?.matches(":popover-open")) menu.current.hidePopover(); }, [path]);
  const links = pontok.map(([href, label]) => (
    <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}><span className="fs-szo">{label}</span></Link>
  ));
  return (
    <header className={`fejlec${path === "/" ? " fejlec-kepen" : ""}`}>
      <Link href="/" className="fejlec-logo" aria-label={`${marka.nev}, főoldal`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={marka.logo.src} alt={marka.logo.alt} width={marka.logo.width} height={marka.logo.height} />
      </Link>
      <FenySor as="nav" className="fejlec-nav" aria-label="Fő menü">
        {links}
        {path !== "/idopontfoglalas" ? <Link href="/idopontfoglalas" className="gomb kicsi">Időpontot foglalok</Link> : null}
      </FenySor>
      <button type="button" className="fejlec-menu" popoverTarget="menu">Menü</button>
      <div id="menu" popover="auto" ref={menu} className="menulap">
        <button type="button" className="fejlec-menu" popoverTarget="menu" popoverTargetAction="hide">Bezárás</button>
        <FenySor as="nav" className="fenysor" aria-label="Menü">{links}<Link href="/idopontfoglalas" aria-current={path === "/idopontfoglalas" ? "page" : undefined}><span className="fs-szo">Időpontfoglalás</span></Link></FenySor>
        <Kurzor />
      </div>
    </header>
  );
}
