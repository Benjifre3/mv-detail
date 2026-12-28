import { db } from "@/lib/db";
import { ogSize, shareImage } from "@/lib/og";
import { kindText } from "@/lib/types";
import { getWorks } from "@/lib/works";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Referencia";

export default async function Og({ params }: { params: Promise<{ slug: string }> }) {
  const d = await db();
  const [w] = await getWorks(d, { slug: (await params).slug });
  const m = w?.media.find((x) => x.role === "utana") ?? w?.media[0];
  const [row] = m ? await d.query<{ data: Uint8Array }>("SELECT data FROM media WHERE id=$1", [m.id]) : [];
  return shareImage(w?.title ?? "Referencia", row?.data ?? null, w ? kindText(w.kind) : "");
}
