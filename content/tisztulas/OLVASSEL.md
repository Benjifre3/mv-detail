# A tisztuló autó és a polírozás képei

## Mi honnan van
| Kép | Eredete |
|---|---|
| Tiszta autó | A saját videótok egy kockája (`content/nyito-auto/foto.png`), kivágva, kicsit megvilágosítva. A rendszám takart. |
| Kosz az autón | Geminivel készült kép a fenti kockából (`koszos-kep.jpeg`), csak az autó körvonalán belül használva. Nem ügyfél autójának valódi állapota. Ha a fájlt törlöd, a program számított koszt rajzol helyette. |
| Fekete háttér | Az oldal háttérszíne, kevés padlófénnyel (CSS). Az árnyékot a program számolja. |
| Motorháztető | Geminivel készült képpár egy fekete BMW M3-ról (`gepteto-karcos.jpeg`, `gepteto-polirozott.jpeg`). Nem ügyfél autója. A program középre vágja, és a karcokat felerősíti, hogy telefonon is látszódjanak. |

A karcok erőssége és a kivágás a `gepteto-beallitas.json` fájlban állítható (`karcErosites`: 1 az eredeti kép). Utána: `node scripts/tisztulas-gepteto-csere.mjs`.

## Újragenerálás
    node scripts/tisztulas.mjs            (autó, kb. 20 másodperc)
    node scripts/tisztulas-gepteto-csere.mjs    (motorháztető a két képből)
    node scripts/tisztulas-gepteto.mjs          (tartalék: számított motorháztető, néhány perc)
Utána az oldalt újra kell építeni (`npm run build`).
A mosás sorrendje a `beallitas.json` `mosasiSorrend` listája.

## Csere Gemini-képre: koszos autó
1. Jelentkezz be a gemini.google.com oldalon, és töltsd fel a `content/nyito-auto/foto.png` képet. Mást ne: ezen takart a rendszám.
2. Másold be:

> Edit this photo. Keep the camera, framing, car shape, wheels, badge, headlights, blank number plate and background exactly as they are, pixel-aligned with the original. Only make the car dirty, as after two weeks of winter driving: a thin grey-beige dust and road-salt film over the whole body, dried mud spray behind the wheels and along the sills, small dried water spots on the bonnet and roof, dusty wheels and tyres, dirty glass with a clean wiper arc on the windscreen. The blue paint must still show through. Realistic, not exaggerated. No text, no people. Same aspect ratio.

3. Az első kép könnyen túl tiszta lesz. Ilyenkor ugyanott kérd: „Make the car much dirtier, truly filthy, same camera and framing.”
4. Mentsd ide: `content/tisztulas/koszos-kep.png` (vagy jpg, jpeg, webp), majd futtasd a `node scripts/tisztulas.mjs` parancsot. A program ellenőrzi, hogy az autó nem csúszott-e el, és csak a körvonalon belül használja a képet. Ha nem illik, hibával megáll.

## Csere Gemini-képre vagy saját fotóra: motorháztető
Két kép kell, ugyanabból a beállításból, 4:3 arányban, legalább 1600 képpont szélesen.
1. A karcos:

> Photorealistic photo of the bonnet of a black BMW M3 G80, seen from the front and slightly above, filling the frame, with the tops of the two kidney grilles at the bottom edge. Dark detailing workshop, several rectangular LED ceiling lights reflected in the paint. The clear coat is covered with realistic swirl marks and fine scratches that circle around each light reflection. No people, no number plate, no text, no watermark. Landscape 4:3.

2. Ugyanabban a beszélgetésben a polírozott:

> Edit this exact image. Keep the camera, framing, body lines and every light reflection in exactly the same place. Only remove all swirl marks, scratches and haze, so the paint is corrected and the reflections are sharp.

3. Mentsd ide: `content/tisztulas/gepteto-karcos.png` és `content/tisztulas/gepteto-polirozott.png` (jpg, jpeg, webp is jó). A régi párt előbb töröld.
4. `node scripts/tisztulas-gepteto-csere.mjs`, saját fotónál `node scripts/tisztulas-gepteto-csere.mjs --foto`.

Az „Illusztráció” felirat csak saját fotónál (`--foto`) tűnik el. MI-vel készült képnél maradnia kell.
Saját fotónál állvány kell, és a két kép között se a lámpa, se az autó ne mozduljon. A rendszám ne látsszon.
