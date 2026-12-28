# Amit a tulajdonostól be kell kérni

Az oldalon mindenhol „MINTA” jelölés áll, ahol az adat nem valós. A lista fontosság szerint halad.

## 1. Élesítés előtt kötelező
- [ ] **Jóváhagyás**, hogy az oldal kikerülhet a netre.
- [ ] **Végleges név.** Most „MV Detail” a fő név, az „M Glow” a polírozásnál és a külső munkáknál jelenik meg.
- [ ] **Cím**, ahová az autót vinni kell. Parkolás, megközelítés, ha fontos.
- [ ] **Cégadatok:** név, székhely, adószám, nyilvántartási szám.
- [ ] **Adatkezelés, jogásszal:** a két műhely közös vagy külön adatkezelő, meddig őrizzük a foglalásokat és a fotókat (a javaslat: 1 év és 30 nap), a tárhely és az e-mail-szolgáltató neve és címe.
- [ ] **Hozzájárulás a fotókhoz:** az autók tulajdonosai beleegyeztek-e, hogy az autójuk megjelenjen.

## 2. A foglaláshoz
Ezek most mintaértékek. Az adminban átírhatók.

| Mi | Mostani mintaérték |
|---|---|
| Nyitvatartás | hétköznap 14:00–19:00, hétvégén 9:00–18:00 |
| Ünnepnapok | minden munkaszüneti nap és december 24. zárva |
| Alap | 1 óra |
| Premium | 1 óra 30 perc |
| Premium Deluxe | 3 óra |
| Külső tisztítás | 1 óra |
| Premium Full Detail | 4 óra |
| Polírozás, egyedi kérés | 4 óra |
| Polírozás kiegészítőként | +2 óra |
| Egyedi kérés kiegészítőként | +30 perc |
| Közepes autó felára | +1 000 Ft, +15 perc |
| SUV vagy kisbusz felára | +2 000 Ft, +30 perc |
| Szünet két autó között | 30 perc |
| Legkorábbi foglalás | 12 órával előre |
| Meddig foglalható | 60 napra előre |

- [ ] A fenti értékek helyett a valósak.
- [ ] **Hány autón dolgoztok egyszerre?** Az oldal most egy autóval számol, akkor is, ha a két műhely külön tud dolgozni.
- [ ] A polírozás ára, vagy maradjon „egyeztetés után”.
- [ ] A Premium Deluxe-ban benne vannak-e a gumiszőnyegek? A kapott lista nem említi, ezért az összehasonlításban csak a Premiumnál jelöltük.

## 3. Képek és logók
- [ ] **Nyitókép:** a kék Subaru BRZ eredeti, legalább 2560 képpont széles fotója. A mostani az M Glow Instagram-videójának egy kockája (1276 képpont széles), mert az MV Detail oldalain nincs kívülről fotózott autó. A rendszám ki van takarva. Kérdezd meg az autó tulajdonosát is, hogy szerepelhet-e.
- [ ] **Polírozás képpárja:** egy motorháztető polírozás előtt és után, állványról, ugyanabból a szögből, ugyanazzal a lámpával. Most Geminivel készült kép van ott, „Illusztráció” felirattal.
- [ ] **Lámpás kép:** a BMW-belső eredeti felbontásban. A mostani a jelenlegi oldalról származik, kis felbontású.
- [ ] **Előtte-utána pár a nyitóképhez:** állványról, ugyanabból a szögből, ugyanazzal a nagyítással. A mostani kettő nem fedi egymást, ezért a fény egyetlen fotón siklik végig.
- [ ] **Eredeti felbontású képek** minden munkához, a `content/referenciak` mappába vagy az adminba:

| Munka | Mi van meg | Ellenőrizni |
|---|---|---|
| BMW, világos bőr belső | előtte és utána a mostani oldalról | pontos típus, ugyanaz-e, mint az Instagramon lévő BMW világos bőr hátsó üléssel |
| BMW i3, világos belső | semmi (az Instagramon van „előtte” kép) | típus, csomag |
| BMW M3 belső | semmi | típus, csomag |
| Škoda Octavia belső | semmi | típus, csomag |
| Kisteherautó, erősen szennyezett fülke | semmi | típus, csomag |
| Fekete bőrülés | semmi | melyik autó, csomag |
| Subaru BRZ (M Glow) | semmi | típus, polírozás volt-e |
| Mercedes CLS (M Glow) | semmi | típus, külső tisztítás volt-e |

- [ ] Minden munkához: melyik csomag készült, mi volt a probléma, mit csináltatok. Ha van videó, a linkje.
- [ ] **Logók vektoros fájlban** (SVG, PDF vagy AI). Az „mv. detail” egy 240, az „M GLOW” egy 150 képpontos képről lett átrajzolva.

## 4. Technikai adatok
- [ ] Domain név, és ki kezeli.
- [ ] Tárhely Postgres adatbázissal.
- [ ] E-mail küldés (SMTP-fiók), és hová jöjjön az értesítés. Most: business.molvenc@gmail.com.
- [ ] Ki kap hozzáférést az adminhoz. Egy közös jelszó van.

## 5. Ha szeretnétek
- [ ] A tulajdonosok neve és egy fotó rólatok.
- [ ] Valódi vélemények, az ügyfél engedélyével. Kitalált vélemény nem került az oldalra.
