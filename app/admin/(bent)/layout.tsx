import Link from "next/link";
import { AdminMenu } from "@/components/admin/AdminMenu";
import { marka } from "@/config/marka";
import { adminDb } from "@/lib/auth";
import { kilep } from "../actions";

export default async function BentLayout({ children }: { children: React.ReactNode }) {
  const d = await adminDb();
  const [{ n }] = await d.query<{ n: number }>("SELECT count(*)::int n FROM callbacks WHERE NOT done");
  return (
    <>
      <header className="admin-fej">
        <p><strong>{marka.nev}</strong></p>
        <div><Link href="/">Weboldal</Link><form action={kilep}><button>Kilépés</button></form></div>
      </header>
      <AdminMenu hivasok={n} />
      <main className="admin-lap">{children}</main>
    </>
  );
}
