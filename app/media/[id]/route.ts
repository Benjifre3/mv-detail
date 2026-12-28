import { db } from "@/lib/db";

/** Referenciaképek az adatbázisból. A next/image ebből készít AVIF és WebP változatokat. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const [m] = await (await db()).query<{ data: Uint8Array }>("SELECT data FROM media WHERE id=$1", [id]);
  if (!m) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(m.data), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
}
