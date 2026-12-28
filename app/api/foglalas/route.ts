import { after } from "next/server";
import { db } from "@/lib/db";
import { BookingError, createBooking } from "@/lib/booking";
import { manageToken } from "@/lib/env";
import { bookingForm, fieldErrors, looksLikeBot, MAX_PHOTO_BYTES, MAX_PHOTOS, sameOrigin, withinLimit } from "@/lib/forms";
import { ImageError, normalizeImage } from "@/lib/images";
import { notify } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await sameOrigin(req))) return Response.json({ error: "Nem engedélyezett kérés." }, { status: 403 });
  if (Number(req.headers.get("content-length") ?? 0) > (MAX_PHOTOS + 0.5) * MAX_PHOTO_BYTES)
    return Response.json({ error: "Túl nagyok a fotók. Egy kép legfeljebb 12 MB lehet." }, { status: 413 });
  const f = await req.formData().catch(() => null);
  if (!f) return Response.json({ error: "Hibás űrlap." }, { status: 400 });
  if (looksLikeBot(f)) return Response.json({ error: "Nem sikerült elküldeni. Várj pár másodpercet, és próbáld újra." }, { status: 400 });

  const s = (k: string) => String(f.get(k) ?? "");
  const parsed = bookingForm.safeParse({
    packageId: s("csomag"), sizeId: s("meret"), extraIds: f.getAll("extra").map(String), start: s("kezdes"), car: s("auto"),
    name: s("nev"), phone: s("telefon"), email: s("email"), note: s("megjegyzes"), consent: f.get("hozzajarulas") === "1",
  });
  if (!parsed.success) return Response.json({ error: "Nézd át a megjelölt mezőket.", fields: fieldErrors(parsed.error) }, { status: 400 });

  const files = f.getAll("foto").filter((x): x is File => x instanceof File && x.size > 0);
  if (files.length > MAX_PHOTOS) return Response.json({ error: `Legfeljebb ${MAX_PHOTOS} fotót küldhetsz.` }, { status: 400 });
  if (files.some((x) => x.size > MAX_PHOTO_BYTES)) return Response.json({ error: "Egy kép legfeljebb 12 MB lehet." }, { status: 413 });

  try {
    const d = await db();
    if (!(await withinLimit(d, "foglalas", 6, 60)))
      return Response.json({ error: "Túl sok kérés érkezett tőled. Próbáld egy óra múlva, vagy hívj minket." }, { status: 429 });
    const photos: Buffer[] = [];
    for (const x of files) photos.push((await normalizeImage(Buffer.from(await x.arrayBuffer()), 1600, 78)).data);
    const b = await createBooking(d, { ...parsed.data, photos, source: "web" });
    after(() => notify(d, b, "keres"));
    return Response.json({ ok: true, token: manageToken(b.id) }, { status: 201 });
  } catch (e) {
    if (e instanceof BookingError) return Response.json({ error: e.message, code: e.code }, { status: e.code === "taken" ? 409 : 400 });
    if (e instanceof ImageError) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: "Nem sikerült elmenteni a foglalást. Próbáld újra, vagy hívj minket." }, { status: 500 });
  }
}
