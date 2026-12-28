/** Az összehasonlító táblázat sorai: feladat és azok a csomagok, amelyek leírásában szerepel. Ha a csomag tartalma változik, itt is írd át. */
export const oszlopok = ["alap", "premium", "premium-deluxe", "kulso", "full-detail"] as const;
export const feladatok: [string, (typeof oszlopok)[number][]][] = [
  ["Porszívózás", ["alap", "premium", "premium-deluxe", "full-detail"]],
  ["Műszerfal, műanyagok, ajtóburkolatok", ["alap", "premium", "premium-deluxe", "full-detail"]],
  ["Belső üvegek", ["alap", "premium", "premium-deluxe", "full-detail"]],
  ["Középkonzol", ["premium", "premium-deluxe", "full-detail"]],
  ["Szellőzők és rések", ["premium", "premium-deluxe", "full-detail"]],
  ["Műanyag- és gumiápolás", ["premium", "premium-deluxe", "full-detail"]],
  ["Gumiszőnyegek", ["premium"]],
  ["Ülések mélytisztítása", ["premium-deluxe", "full-detail"]],
  ["Gépi kárpittisztítás", ["premium-deluxe", "full-detail"]],
  ["Habos előmosás, kézi mosás", ["kulso", "full-detail"]],
  ["Felnik", ["kulso", "full-detail"]],
  ["Külső üvegek", ["kulso", "full-detail"]],
  ["Cseppmentes szárítás", ["kulso", "full-detail"]],
];
