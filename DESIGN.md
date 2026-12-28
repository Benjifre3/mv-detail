# DESIGN: vizsgálólámpa a sötét műhelyben

**Fő ötlet.** Az oldal sötét műhely, csak az autó van megvilágítva. A nyitóképen egy valódi autó áll a sötétben, koszosan, és görgetésre részről részre letisztul. Erre csúszik rá a polírozás táblája: karcos és polírozott motorháztető, húzható fénycsővel. Lejjebb, a munkák között egy függőleges fénycső húzható végig egy belső fotón: amerre elhalad, ott világos marad a kép.

**A képpár ellenőrzése.** A mostani oldal előtte-utána képei nem fedik egymást: más a kamera helye, és perspektíva-korrekció után is kb. 100 képponttal arrébb van az ülés. Ezért a lámpás kép egyetlen fotó (az „utána”), sötétben és lámpafényben. Nem írjuk rá, hogy „előtte”, mert nem az. Azonos szögű képpárral a `par` mód bekapcsolható (`content/nyitokep`).

## Színek
| Név | Kód | Hol |
|---|---|---|
| Fekete | `#0A0A0B` | oldal háttere |
| Műhelyszürke | `#161719` | helykitöltő, mező, szabad nap a naptárban |
| Vonal | `#2A2C2F` | elválasztók |
| Szöveg | `#F2F3F1` | szöveg, fő gomb (fekete felirattal) |
| Másodlagos | `#A3A7AB` | kiegészítő szöveg, mezők kerete |
| Lámpafény | `#FFF6E0` | **csak** a fénycső és a kijelölt nap, időpont |
| Burgundi | `#98142F` | **csak** a kurzor nyoma |

Más márkaszín nincs. A hibát szöveg és vastag bal oldali vonal jelzi, nem piros.

## Betűk
- **Címek: Gabarito 800–900.** Zömök, tömör, kerek a pontja, mint a „mv.” logóé. Szorosan szedve, mondatkezdő nagybetűvel.
- **Szöveg: Hanken Grotesk 400–700.** Csendes, kis méretben is jól olvasható, a számai egyforma szélesre állíthatók (árak, időpontok).
- Az ő és ű mindkét betűben, minden használt vastagságban ellenőrizve.
- Skála: 16, 18, 22, 30, 44, 64, 104 px, a nagyok `clamp()`-pel. Sorhossz legfeljebb 62 karakter.

## Rács
- A kép szélétől széléig ér. A szöveg balra zárt, egyetlen bal margóval: 20 px mobilon, 40 px tableten, 72 px asztali nézetben.
- Lekerekítés: a kép 0, a mező és a gomb 6 px. Kártya, árnyék nincs.
- Minden szakasz más felépítésű: teljes képernyős kép, kettéosztott előtte-utána, árlista sorokban, fehér logótábla fotó mellett, számozott menet (mert az tényleg sorrend), hatalmas telefonszám.

```
nyitókép             első munka           csomagok
+----------------+   +-------+-------+    Alap        porszívó…   4 990 Ft [Foglalom]
|      sötét |vil|   |előtte |utána  |    ------------------------------------------
| Cím        |ágo|   |       |       |    Premium     + konzol…  7 990 Ft [Foglalom]
| [Időpont]  |s  |   +-------+-------+    ------------------------------------------
+----------------+   BMW, világos bőr     …
```

## Mit vettünk át a kutatásból
Képernyőképek: `docs/kutatas`.
- **hyerqualitydetail.com:** a közeli fotó maga az érv. Nálunk a kép mellől a szövegtömb és az értékelőszalag is elmarad.
- **ceramiccoattexas.com:** sötét fotón fehér szöveg megáll. A narancs csíkok csak zavarják.
- **sydneydetailstudio.com.au:** minden szolgáltatás külön termék, saját gombbal. A görgetésre beúszó szakaszai viszont üresen maradtak a képernyőképen: ezért nálunk minden azonnal látszik.
- **Obsidian:** szűrhető galéria, és a gomb már kiválasztott csomaggal nyitja a foglalást. A hat egyforma kis kép helyett nálunk egy munka egy teljes képernyőszélesség.

## Mozgás
A nyitókép autóját a görgetés mossa le, visszafelé visszakoszolódik; csökkentett mozgásnál a tiszta autó áll ott. A munkák közötti fénycső egyszer végigmegy, amikor a kép a képernyőre ér, aztán a látogatóé. `prefers-reduced-motion` mellett áll. Minden más mozgás a látogató mozdulatára válaszol:
- **Menü:** a fénycső jobbról balra végigmegy, és mögötte marad a menü. Záráskor visszafelé.
- **Nagy linkek (menü, kapcsolat):** a sorok szürkék, a lámpafény a betűkben, kis késéssel követi a kurzort, a betűk megfodrozódnak. Érintőn minden sor világos, koppintásra fodrozódik.
- **Csomagtáblázat:** a kurzor sora és oszlopa világos marad, egy folyékony csepp ugrik pontról pontra. Az árlistában a többi csomag visszahúzódik.
- **Kurzor:** egérrel vékony, burgundi raszteres nyom követi a mutató pontos útját, és fél másodperc alatt elfogy. A szöveg mindig fölötte marad. Érintőn, az adminban és a nagyított galériában nincs.
- Csökkentett mozgásnál csak a színváltás marad.

## Helykitöltő
Hiányzó fotónál műhelyszürke felület, rajta „MINTA” jelölés és az, hogy pontosan milyen kép kerül oda. Sosem stock fotó.
