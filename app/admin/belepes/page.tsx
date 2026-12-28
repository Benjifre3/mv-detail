import { redirect } from "next/navigation";
import { Kuld } from "@/components/admin/Kuld";
import { Uzenet, type Q } from "@/components/admin/Uzenet";
import { marka } from "@/config/marka";
import { isAdmin } from "@/lib/auth";
import { adminPassword } from "@/lib/env";
import { belep } from "../actions";

export default async function Belepes({ searchParams }: { searchParams: Q }) {
  if (await isAdmin()) redirect("/admin");
  const helyi = !process.env.ADMIN_PASSWORD;
  if (helyi) adminPassword(); // az első megnyitáskor létrehozza a fájlt
  return (
    <main className="belepes">
      <h1>{marka.nev} admin</h1>
      <Uzenet q={searchParams} />
      <form action={belep}>
        <div className="mezo"><label htmlFor="jelszo">Jelszó</label><input id="jelszo" name="jelszo" type="password" autoComplete="current-password" required /></div>
        <Kuld varakozik="Belépés…">Belépek</Kuld>
      </form>
      {helyi ? <p className="halk">Helyi futtatás: a jelszót a .data/admin-jelszo.txt fájlban találod.</p> : null}
    </main>
  );
}
