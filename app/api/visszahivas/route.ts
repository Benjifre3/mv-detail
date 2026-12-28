import { after } from "next/server";
import { db } from "@/lib/db";
import { callbackForm, fieldErrors, looksLikeBot, sameOrigin, withinLimit } from "@/lib/forms";
import { notifyCallback } from "@/lib/mail";

export async function POST(req: Request) {
  if (!(await sameOrigin(req))) return Response.json({ error: "Nem engedélyezett kérés." }, { status: 403 });
  const f = await req.formData().catch(() => null);
  if (!f || looksLikeBot(f)) return Response.json({ error: "Nem sikerült elküldeni. Várj pár másodpercet, és próbáld újra." }, { status: 400 });
  const p = callbackForm.safeParse({ name: String(f.get("nev") ?? ""), phone: String(f.get("telefon") ?? ""), note: String(f.get("megjegyzes") ?? ""), consent: f.get("hozzajarulas") === "1" });
  if (!p.success) return Response.json({ error: "Nézd át a megjelölt mezőket.", fields: fieldErrors(p.error) }, { status: 400 });
  try {
    const d = await db();
    if (!(await withinLimit(d, "visszahivas", 4, 60))) return Response.json({ error: "Már megkaptuk a kérésedet, hamarosan hívunk." }, { status: 429 });
    await d.query("INSERT INTO callbacks (name,phone,note) VALUES ($1,$2,$3)", [p.data.name, p.data.phone, p.data.note]);
    after(() => notifyCallback(d, p.data));
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Nem sikerült elküldeni. Próbáld újra, vagy hívj minket." }, { status: 500 });
  }
}
