import { db } from "@/lib/db";
import { availability, BookingError, getBooking, resolveChoice } from "@/lib/booking";
import { readToken } from "@/lib/env";

export const dynamic = "force-dynamic";
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store" } });

/** Szabad kezdések egy csomaghoz és mérethez, vagy (token esetén) egy meglévő foglalás áthelyezéséhez. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  try {
    const d = await db();
    const token = q.get("token");
    if (token) {
      const id = readToken(token);
      const b = id && (await getBooking(d, id));
      if (!b) return json({ error: "Ez a link nem érvényes." }, 404);
      const minutes = (b.ends_at.getTime() - b.starts_at.getTime()) / 60000;
      return json({ minutes, days: await availability(d, minutes, { ignore: b.id }) });
    }
    const c = await resolveChoice(d, { packageId: q.get("csomag") ?? "", sizeId: q.get("meret") ?? "", extraIds: (q.get("extra") ?? "").split(",").filter(Boolean) });
    return json({ minutes: c.minutes, days: await availability(d, c.minutes) });
  } catch (e) {
    if (e instanceof BookingError) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: "Most nem érjük el a naptárat. Próbáld újra egy perc múlva, vagy hívj minket." }, 500);
  }
}
