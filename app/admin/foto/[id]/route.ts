import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response("Nincs jogosultság.", { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const [p] = await (await db()).query<{ data: Uint8Array }>("SELECT data FROM booking_photos WHERE id=$1", [id]);
  return p ? new Response(new Uint8Array(p.data), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=3600" } }) : new Response(null, { status: 404 });
}
