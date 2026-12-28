import { db } from "@/lib/db";
import { safeEqual } from "@/lib/env";
import { sendReminders } from "@/lib/mail";

export const dynamic = "force-dynamic";
/** Időzített hívás a tárhelyről, óránként. */
export async function GET(req: Request) {
  const key = process.env.CRON_SECRET;
  if (!key || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${key}`)) return new Response("Nincs jogosultság.", { status: 401 });
  return Response.json({ sent: await sendReminders(await db()) });
}
