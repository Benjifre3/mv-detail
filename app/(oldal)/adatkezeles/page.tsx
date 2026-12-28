import type { Metadata } from "next";
import { Minta } from "@/components/Minta";
import { marka } from "@/config/marka";

export const metadata: Metadata = { title: "Adatkezelési tájékoztató", description: "Milyen adatot kérünk a foglaláshoz, miért, és meddig őrizzük.", alternates: { canonical: "/adatkezeles" } };

export default function Adatkezeles() {
  const c = marka.cegadatok;
  const m = (t: string) => <><Minta /> {t}</>;
  return (
    <>
      <div className="oldalfej"><h1>Adatkezelési tájékoztató</h1></div>
      <div className="jogi">
        <p className="figyelem">Vázlat. Élesítés előtt jogásznak kell ellenőriznie. A MINTA jelölésű részeket a tulajdonos adja meg.</p>

        <h2>Ki kezeli az adataidat</h2>
        <ul>
          <li>Név: {c?.nev ?? m("a vállalkozás vagy a tulajdonos neve")}</li>
          <li>Székhely: {c?.szekhely ?? m("székhely címe")}</li>
          <li>Adószám: {c?.adoszam ?? m("adószám")}, nyilvántartási szám: {c?.nyilvantartas ?? m("nyilvántartási szám")}</li>
          <li>E-mail: {marka.email}, telefon: {marka.telefon.kiirva}</li>
        </ul>
        <p>{m(`A ${marka.nev} és az ${marka.tars.nev} közös vagy külön adatkezelő: ezt jogásszal kell tisztázni.`)}</p>

        <h2>Milyen adatot kérünk, és miért</h2>
        <ul>
          <li>Foglalásnál a nevedet, a telefonszámodat, az e-mail címedet, az autó típusát és a megjegyzésedet. Ezek nélkül nem tudjuk elvállalni és visszaigazolni a munkát.</li>
          <li>Ha küldesz fotót az autó állapotáról, abból felkészülünk a munkára. A képbe mentett helyadatot feltöltéskor töröljük.</li>
          <li>Visszahívásnál a nevedet, a telefonszámodat és azt, amit megírsz.</li>
          <li>A visszaélések kiszűréséhez az IP-címed titkosított lenyomatát egy napig őrizzük.</li>
        </ul>

        <h2>Milyen alapon</h2>
        <p>{m("Javaslat: a foglalás adatainál a szerződés előkészítése és teljesítése (GDPR 6. cikk (1) b)), a fotóknál a hozzájárulásod (a)), a visszaélések kiszűrésénél jogos érdek (f)).")}</p>

        <h2>Meddig őrizzük</h2>
        <p>{m("Javaslat: a foglalás adatait a munka után 1 évig, a fotókat 30 napig, a számlázáshoz szükséges adatokat a törvényben előírt 8 évig. A törlés ütemezését a tulajdonos hagyja jóvá.")}</p>

        <h2>Ki fér hozzá</h2>
        <ul>
          <li>Mi, akik az autódon dolgozunk.</li>
          <li>Tárhelyszolgáltató: {marka.tarhely ?? m("név és cím")}</li>
          <li>E-mail szolgáltató: {m("név és cím")}</li>
        </ul>
        <p>Az adataidat nem adjuk el, és nem küldünk hirdetést.</p>

        <h2>Sütik</h2>
        <p>Az oldal nem használ követő vagy hirdetési sütit. A foglalás közben beírt adataidat a böngésződ őrzi, amíg be nem zárod a lapot. Az Instagramra csak hivatkozunk, onnan semmi nem töltődik be.</p>

        <h2>Mit kérhetsz tőlünk</h2>
        <p>Megkérdezheted, mit tárolunk rólad, kérheted a javítását vagy a törlését, és visszavonhatod a hozzájárulásodat. Írj ide: <a href={`mailto:${marka.email}`}>{marka.email}</a>. {m("Válaszidő: legfeljebb egy hónap.")}</p>
        <p>Panasszal a Nemzeti Adatvédelmi és Információszabadság Hatósághoz fordulhatsz: <a href="https://naih.hu" rel="noopener">naih.hu</a>.</p>
        <p className="halk">Hatályos: {m("dátum")}</p>
      </div>
    </>
  );
}
