import { KeziUrlap } from "@/components/admin/KeziUrlap";
import type { Q } from "@/components/admin/Uzenet";
import { adminDb } from "@/lib/auth";
import { getExtras, getPackages, getSizes } from "@/lib/settings";
import { dayOf, isDay } from "@/lib/time";

export default async function Uj({ searchParams }: { searchParams: Q }) {
  const d = await adminDb(), { nap } = await searchParams;
  return (
    <>
      <h1>Telefonon kért időpont</h1>
      <p className="halk">Nyitvatartáson kívülre is felveheted. Ütköző időpontot nem enged.</p>
      <KeziUrlap csomagok={await getPackages(d, true)} meretek={await getSizes(d)} extrak={await getExtras(d)} nap={typeof nap === "string" && isDay(nap) ? nap : dayOf(new Date())} />
    </>
  );
}
