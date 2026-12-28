import type { Metadata } from "next";
import { Foglalo } from "@/components/foglalas/Foglalo";
import { db } from "@/lib/db";
import { getExtras, getPackages, getRules, getSizes } from "@/lib/settings";
import { getWorks } from "@/lib/works";
import "@/components/foglalas/foglalas.css";

export const metadata: Metadata = {
  title: "Időpontfoglalás", description: "Válassz csomagot, nézd meg a szabad napokat, és foglalj időpontot pár koppintással.",
  alternates: { canonical: "/idopontfoglalas" },
};

export default async function Idopontfoglalas({ searchParams }: { searchParams: Promise<{ csomag?: string; munka?: string }> }) {
  const q = await searchParams;
  const d = await db();
  const [csomagok, meretek, extrak, rules] = [await getPackages(d), await getSizes(d), await getExtras(d), await getRules(d)];
  const [w] = typeof q.munka === "string" ? await getWorks(d, { slug: q.munka }) : [];
  return <Foglalo csomagok={csomagok} meretek={meretek} extrak={extrak} idoMinta={rules.hoursSample || rules.rulesSample}
    kezdo={csomagok.some((p) => p.id === q.csomag) ? q.csomag! : null} munka={w?.title ?? null} />;
}
