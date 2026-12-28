/**
 * Minden márkanév és elérhetőség itt van, egy helyen.
 * A végleges nevet a tulajdonos hagyja jóvá: elég ezt a fájlt átírni (és a logót cserélni).
 */
export const marka = {
  /** Az oldal neve: böngészőfül, e-mailek, megosztás. */
  nev: "MV Detail",
  motto: "Minden autó megérdemli a törődést.",
  logo: { src: "/markak/mv-detail.svg", alt: "mv. detail", width: 1482, height: 806 },
  instagram: { nev: "@mv._detail", url: "https://www.instagram.com/mv._detail" },

  /** A polírozásnál és a külső munkáknál megjelenő név. */
  tars: {
    nev: "M Glow",
    logo: { src: "/markak/m-glow.svg", alt: "M Glow", width: 66, height: 66 },
    instagram: { nev: "@_m___glow_", url: "https://www.instagram.com/_m___glow_" },
  },

  telefon: { kiirva: "+36 30 487 3313", link: "tel:+36304873313" },
  email: "business.molvenc@gmail.com",

  /** Nincs megadva. Amíg üres, az oldalon MINTA jelölés áll a helyén. */
  cim: null as string | null,
  cegadatok: null as { nev: string; szekhely: string; adoszam: string; nyilvantartas: string } | null,
  tarhely: null as string | null,
};
