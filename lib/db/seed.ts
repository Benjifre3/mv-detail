import type { Sql } from "./index";
import { dayOf, holidays } from "../time";
import { importWorks } from "../works-import";

/** Kezdő adatok. Csak üres adatbázisnál fut. Az árak és a tartalmak valósak, az idők és felárak MINTA értékek. */
export async function seed(sql: Sql) {
  const [{ n }] = await sql.query<{ n: number }>("SELECT count(*)::int AS n FROM packages");
  if (n > 0) return;

  const packages = [
    ["alap", "Alap", 4990, 60, ["Porszívózás", "Műszerfal és műanyagok", "Ajtóburkolatok", "Belső üvegek"],
      "Rendszeresen takarított autóhoz, amelyben por és morzsa van, folt nincs."],
    ["premium", "Premium", 7990, 90, ["Az Alap teljes tartalma", "Középkonzol", "Szellőzők és rések", "Műanyag- és gumiápolás", "Gumiszőnyegek"],
      "Ha a rések és a szellőzők is porosak, vagy a műanyagok ápolásra szorulnak."],
    ["premium-deluxe", "Premium Deluxe", 11990, 180, ["Minden belső felület részletesen", "Szellőzők és rések", "Műanyag- és gumiápolás", "Belső üvegek", "Ülések mélytisztítása", "Gépi kárpittisztítás"],
      "Foltos ülés, kiömlött kávé, kutyaszőr: ha porszívózással már nem jön ki."],
    ["kulso", "Külső tisztítás", 4990, 60, ["Habos előmosás", "Kézi mosás", "Felnik", "Külső üvegek", "Cseppmentes szárítás"],
      "Ha belül rendben van az autó, és kívül kell rendbe tenni."],
    ["full-detail", "Premium Full Detail", 15990, 240, ["Premium Deluxe belső", "Teljes külső tisztítás"],
      "Ha egy nap alatt kívül-belül kész autót szeretnél: eladás előtt vagy hosszú tél után."],
    ["polirozas", "Polírozás, egyedi kérés", null, 240, ["Polírozás", "Bármi, ami a csomagokban nincs benne"],
      "Karcos vagy matt fényezéshez, és minden más munkához."],
  ] as const;
  for (const [i, p] of packages.entries())
    await sql.query(
      `INSERT INTO packages (id,name,price,duration_min,contents,suits,sort) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7)`,
      [p[0], p[1], p[2], p[3], JSON.stringify(p[4]), p[5], i]);

  const sizes = [
    ["kicsi", "Kicsi", "például Suzuki Swift, Opel Corsa", 0, 0],
    ["kozepes", "Közepes", "például Škoda Octavia, BMW 3-as", 1000, 15],
    ["nagy", "SUV vagy kisbusz", "például Škoda Kodiaq, Ford Transit", 2000, 30],
  ] as const;
  for (const [i, s] of sizes.entries())
    await sql.query("INSERT INTO sizes (id,label,examples,extra_price,extra_min,sort) VALUES ($1,$2,$3,$4,$5,$6)", [...s, i]);

  await sql.query("INSERT INTO extras (id,label,hint,extra_min,sort) VALUES ($1,$2,$3,$4,0),($5,$6,$7,$8,1)", [
    "polirozas", "Polírozás is kell", "Írd meg a megjegyzésben, hol karcos vagy matt a fényezés.", 120,
    "egyedi", "Egyedi kérésem van", "Írd le a megjegyzésben, mire gondolsz.", 30,
  ]);

  for (let d = 1; d <= 7; d++)
    await sql.query("INSERT INTO opening_hours (weekday,open_min,close_min) VALUES ($1,$2,$3)",
      d <= 5 ? [d, 14 * 60, 19 * 60] : [d, 9 * 60, 18 * 60]);

  // Az ünnepnapok alapból zártak. A tulajdonos az adminban bármelyiket újra megnyithatja.
  const today = dayOf(new Date()), year = Number(today.slice(0, 4));
  for (const [day, name] of [...holidays(year), ...holidays(year + 1)].filter(([d]) => d >= today))
    await sql.query("INSERT INTO closed_days (day,reason) VALUES ($1::date,$2) ON CONFLICT DO NOTHING", [day, name]);

  await sql.query("INSERT INTO settings (key,value) VALUES ('rules',$1::jsonb)", [JSON.stringify({
    bufferMin: 30, stepMin: 30, leadHours: 12, horizonDays: 60, hoursSample: true, rulesSample: true,
  })]);

  await importWorks(sql);
}
