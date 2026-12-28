export type Q = Promise<Record<string, string | string[] | undefined>>;
export async function Uzenet({ q }: { q: Q }) {
  const { uzenet, hiba } = await q;
  if (typeof hiba === "string") return <p className="hiba" role="alert">{hiba}</p>;
  if (typeof uzenet === "string") return <p className="uzenet" role="status">{uzenet}</p>;
  return null;
}
