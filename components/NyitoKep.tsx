import info from "@/config/nyitokep.json";

type Cut = "allo" | "fekvo";
const kepek = info.kepek as unknown as Record<string, { widths: number[]; width: number; height: number }>;
const set = (role: string, cut: Cut, ext: string) =>
  kepek[`${role}-${cut}`].widths.map((w) => `/nyitokep/${role}-${cut}-${w}.${ext}?v=${info.valtozat} ${w}w`).join(", ");
const sizes = { allo: "100vw", fekvo: "100vw" };
const media = { allo: "(orientation: portrait)", fekvo: "(orientation: landscape)" };

/** A lámpás kép a munkák között: telefonra és asztali gépre külön kivágás, csak görgetéskor töltődik be. */
export function NyitoKep({ role = "utana" }: { role?: "utana" | "elotte" }) {
  const k = kepek[`${role}-allo`];
  return (
    <picture>
      {(["fekvo", "allo"] as const).flatMap((cut) => ["avif", "webp"].map((ext) => (
        <source key={cut + ext} media={media[cut]} type={`image/${ext}`} srcSet={set(role, cut, ext)} sizes={sizes[cut]} />
      )))}
      <img src={`/nyitokep/${role}-allo-${k.widths[0]}.webp?v=${info.valtozat}`} alt={role === "utana" ? info.alt : ""} width={k.width} height={k.height} loading="lazy" decoding="async" draggable={false} />
    </picture>
  );
}
export const parMod = info.mod === "par";
