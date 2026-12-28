import type { Extra, Package, Size } from "./types";

/** Polírozásnál és egyedi kérésnél nincs összeg: az ár egyeztetés után derül ki. */
export function quote(pkg: Package, size: Size, extras: Extra[]) {
  const minutes = pkg.duration_min + size.extra_min + extras.reduce((s, e) => s + e.extra_min, 0);
  const price = pkg.price === null || extras.length > 0 ? null : pkg.price + size.extra_price;
  const sample = pkg.duration_sample || size.sample || extras.some((e) => e.sample);
  return { minutes, price, sample };
}

const nf = new Intl.NumberFormat("hu-HU", { useGrouping: "always" } as unknown as Intl.NumberFormatOptions);
export function ft(n: number): string {
  return `${nf.format(n).replace(/\s/g, "\u00a0")}\u00a0Ft`;
}
export function priceText(price: number | null): string {
  return price === null ? "egyeztetés után" : ft(price);
}
/** "Kézi mosás, felnik, külső üvegek." */
export function listed(items: string[]): string {
  return items.map((c, i) => (i ? c.charAt(0).toLowerCase() + c.slice(1) : c)).join(", ") + ".";
}
