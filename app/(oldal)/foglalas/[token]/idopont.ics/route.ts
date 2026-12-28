import { getBooking } from "@/lib/booking";
import { db } from "@/lib/db";
import { readToken } from "@/lib/env";
import { icsFor } from "@/lib/ics";

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const id = readToken((await params).token);
  const b = id ? await getBooking(await db(), id) : null;
  if (!b) return new Response("Nincs ilyen foglalás.", { status: 404 });
  return new Response(icsFor(b), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="idopont.ics"', "Cache-Control": "no-store" } });
}
