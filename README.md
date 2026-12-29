# MV Detail és M Glow: weboldal és időpontfoglaló

Egy közös oldal a két műhelynek: nagy képes referenciák, árak, naptáras időpontfoglalás és jelszavas admin.
A design leírása a [DESIGN.md](DESIGN.md), a tulajdonostól bekérendő adatok listája a [HIANYZIK.md](HIANYZIK.md) fájlban van.

> **Még nem éles.** Minden oldal `noindex`, és a hiányzó adatok helyén „MINTA” jelölés áll. Csak a tulajdonos jóváhagyása után tedd közzé.

## Indítás helyben

Node.js 22 vagy újabb kell. Kulcs, adatbázis és e-mail fiók nélkül is elindul.

```
npm install
npm run build
npm run start
```

Az oldal: http://localhost:3000. Ha a 3000-es port foglalt: `npm run start -- -p 3471`.
Fejlesztéshez: `npm run dev`.

Beállítás nélkül minden a `.data` mappába kerül:

| Mi | Hol |
|---|---|
| Beépített adatbázis | `.data/pg` |
| Kimenő e-mailek (`.eml`, levelezőprogrammal megnyitható) | `.data/emails` |
| Admin jelszó | `.data/admin-jelszo.txt` (a belépőoldal első megnyitásakor jön létre) |

A `.data` törlésével tiszta lappal indulsz: a foglalások, az admin módosításai és a jelszó is elvesznek. A beépített adatbázist egyszerre csak egy futó példány használhatja.

## Admin

Cím: `/admin`. Telefonra tervezve.

- **Naptár:** napi és heti nézet, felül a visszaigazolásra váró kérések.
- **Új foglalás:** telefonon kért időpont. Nyitvatartáson kívülre is felvehető, ütköző időpontra nem.
- **Visszahívások:** akik nem találtak jó időpontot.
- **Nyitvatartás:** heti nyitvatartás, zárt napok, szünet két autó között, foglalási szabályok. A munkaszüneti napok és december 24. előre zárva vannak, egy gombbal újranyithatók.
- **Csomagok:** árak, időtartamok, autóméret szerinti felár, kiegészítők.
- **Referenciák:** új munka, képfeltöltés, rendszám és arc kitakarása.

A „MINTA” jelölés ott tűnik el, ahol bejelölöd, hogy az adat valós.

## Képek

**Referenciák.** Két út van:

1. Az adminban feltöltöd a képet, és ujjal vagy egérrel kitakarod a rendszámot és az arcot. A kitakarás a tárolt képbe ég bele, az eredeti nem marad meg.
2. A `content/referenciak/<munka>` mappába teszed: `elotte-1.jpg`, `utana-1.jpg`, `reszlet-1.jpg`, mellé `adatok.json`. Utána admin, Referenciák, „Mappa beolvasása”. **Ez felülírja a munka adminban módosított adatait**, és ha a mappában van kép, a korábbi képeit is lecseréli.

Kitakarás a mappás útnál, a kép szélességéhez és magasságához mért arányban (x, y, szélesség, magasság):

```json
"takaras": { "elotte-1.jpg": [[0.40, 0.72, 0.18, 0.06]] }
```

**Nyitókép és polírozás.** Lásd [content/tisztulas/OLVASSEL.md](content/tisztulas/OLVASSEL.md). Az autó fotója és a megrajzolt körvonala a `content/nyito-auto` mappában van, a képeket a `npm run tisztulas` készíti.

**Illusztráció az előtte képen.** Ha egy kép nem valódi állapotot mutat (például utólag került rá a kosz), írd be a nevét az `adatok.json` `illusztracio` listájába. A felirata ekkor „Előtte, illusztráció”. A világos BMW-nél most ilyen van. A valódi előtte fotó ugyanott az `eredeti-elotte.jpg`: a cseréhez nevezd át `elotte-1.jpg`-re, vedd ki a nevet a listából, írd át a kép leírását, majd admin, Referenciák, „Mappa beolvasása”.

## Név, logó, elérhetőség

Minden a [config/marka.ts](config/marka.ts) fájlban van: név, mottó, logók, telefon, e-mail, Instagram, cím, cégadatok. Átírás után újra kell építeni.
A csomagok összehasonlító táblázata a [config/osszehasonlitas.ts](config/osszehasonlitas.ts) fájlban él, ezt csomagváltozásnál kézzel kell követni.

## Tesztek

```
npm run typecheck
npm test
npm run build
npm run test:e2e
```

- `npm test`: szabad időpontok, átfedés-védelem, emlékeztető. Az átfedést valódi Postgres szerveren (külön kapcsolatokkal, tényleg egyszerre) és a beépített adatbázison is vizsgálja. Postgrest nem kell telepíteni.
- `npm run test:e2e`: telefonméreten végigvisz egy foglalást, az adminban visszaigazolja, és két egyszerre küldött foglalásból egyet fogad el. Google Chrome kell hozzá, és előtte `npm run build`. Külön, eldobható adatbázissal fut. A képernyőképei: `docs/ellenorzes`.

## Miért nem jöhet létre két átfedő foglalás

A tiltás az adatbázisban van (`EXCLUDE USING gist` a foglalt idősávra), nem csak a kódban. A függő kérés is foglalja a helyet, és a két autó közötti szünet is beleszámít. Egyszerre egy autóval számol.

## Élesítés

Bármilyen Node.js szerver jó, ahol a folyamat folyamatosan fut. Szerver nélküli tárhelyen Postgres és időzítő is kell.

1. Töltsd ki a [HIANYZIK.md](HIANYZIK.md) adatait, és kérd a tulajdonos jóváhagyását.
2. Másold a `.env.example` fájlt `.env` néven, és add meg: `SITE_URL`, `DATABASE_URL`, `ADMIN_PASSWORD`, `APP_SECRET`, `SMTP_URL`, `MAIL_FROM`. A táblákat az oldal hozza létre.
3. Emlékeztető: folyamatosan futó szerveren magától megy. Máshol adj meg `CRON_SECRET` értéket, és óránként hívd a `/api/cron/emlekezteto` címet `Authorization: Bearer <CRON_SECRET>` fejléccel, vagy futtasd: `npm run emlekezteto`.
4. Az adatkezelési tájékoztatót nézesd át jogásszal, és töröld belőle a „Vázlat” keretet: `app/(oldal)/adatkezeles/page.tsx`.
5. Legvégül állítsd be: `OLDAL_ELES=1`, majd `npm run build` és indítás. **Az `OLDAL_ELES` és a `SITE_URL` az építéskor is számít**, utólag átírni nem elég.

Fordított proxy mögött a proxy adja tovább az `X-Forwarded-For` és az `X-Forwarded-Host` fejlécet, és a kintről érkezőket írja felül: ezekre épül a spamvédelem.

## Ismert korlátok

- A régi foglalások és fotók törlése még nem automatikus. A megőrzési időt előbb a tulajdonosnak és a jogásznak kell eldöntenie.
- Az M Glow logója egy 150 képpontos képről lett újrarajzolva, az eredeti fájl kell a helyére.
