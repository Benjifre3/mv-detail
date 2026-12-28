"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const items = [["/admin", "Naptár"], ["/admin/uj", "Új foglalás"], ["/admin/visszahivasok", "Visszahívások"], ["/admin/nyitvatartas", "Nyitvatartás"], ["/admin/csomagok", "Csomagok"], ["/admin/referenciak", "Referenciák"]] as const;
export function AdminMenu({ hivasok }: { hivasok: number }) {
  const path = usePathname();
  return (
    <nav className="admin-menu" aria-label="Admin menü">
      {items.map(([href, label]) => (
        <Link key={href} href={href} aria-current={(href === "/admin" ? path === href || path.startsWith("/admin/foglalas") : path.startsWith(href)) ? "page" : undefined}>
          {label}{href === "/admin/visszahivasok" && hivasok ? ` (${hivasok})` : ""}</Link>
      ))}
    </nav>
  );
}
