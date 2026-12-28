"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { marka } from "@/config/marka";
import { listed, priceText, quote } from "@/lib/pricing";
import type { Day, Slot } from "@/lib/slots";
import { dayLabel, duration } from "@/lib/time";
import type { Extra, Package, Size } from "@/lib/types";
import { Minta } from "../Minta";
import { kivar, Mezo } from "./Mezo";
import { Naptar } from "./Naptar";
import { Visszahivas } from "./Visszahivas";

const LEPESEK = ["Csomag", "Autó", "Időpont", "Adatok"];
const MENTES = "foglalas-v1";
type Form = {
  csomag: string; extrak: string[]; auto: string; meret: string; nap: string | null; kezdes: Slot | null; kezdesHez: string;
  nev: string; telefon: string; email: string; megjegyzes: string; hozzajarulas: boolean; munka: string;
};
const URES: Form = { csomag: "", extrak: [], auto: "", meret: "", nap: null, kezdes: null, kezdesHez: "", nev: "", telefon: "", email: "", megjegyzes: "", hozzajarulas: false, munka: "" };

/** Telefonos fotó kicsinyítése küldés előtt, hogy mobilneten is gyors legyen. A szerver ettől függetlenül ellenőriz. */
async function shrink(f: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.82));
    return b && b.size < f.size ? new File([b], "foto.jpg", { type: "image/jpeg" }) : f;
  } catch { return f; }
}

export function Foglalo({ csomagok, meretek, extrak, kezdo, munka, idoMinta }: {
  csomagok: Package[]; meretek: Size[]; extrak: Extra[]; kezdo: string | null; munka: string | null; idoMinta: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState<Form>({ ...URES, csomag: kezdo ?? "", munka: munka ?? "" });
  const [fotok, setFotok] = useState<{ file: File; url: string }[]>([]);
  const [ready, setReady] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [days, setDays] = useState<Day[] | null>(null);
  const [calError, setCalError] = useState("");
  const [sending, setSending] = useState(false);
  const [reload, setReload] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const opened = useRef(0);
  const trap = useRef<HTMLInputElement>(null);
  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));

  // A beírt adatok a lap bezárásáig megmaradnak. A linkkel érkező csomag elsőbbséget élvez.
  useEffect(() => {
    opened.current = performance.now();
    try {
      const old = JSON.parse(sessionStorage.getItem(MENTES) ?? "null") as Form | null;
      if (old) setForm({ ...URES, ...old, ...(kezdo ? { csomag: kezdo } : {}), ...(munka ? { munka } : {}) });
    } catch { /* sérült mentés: üresen indul */ }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (ready) try { sessionStorage.setItem(MENTES, JSON.stringify(form)); } catch { /* privát mód */ } }, [form, ready]);

  const pkg = csomagok.find((p) => p.id === form.csomag), size = meretek.find((s) => s.id === form.meret);
  const offered = useMemo(() => extrak.filter((e) => e.id !== form.csomag), [extrak, form.csomag]);
  const chosen = useMemo(() => offered.filter((e) => form.extrak.includes(e.id)), [offered, form.extrak]);
  const total = pkg && size ? quote(pkg, size, chosen) : null;

  const query = pkg && size ? `csomag=${pkg.id}&meret=${size.id}&extra=${chosen.map((e) => e.id).join(",")}` : "";
  // Csak odáig lehet ugrani, ameddig az előző lépések készen vannak. A kezdés ahhoz a csomaghoz és mérethez tartozik, amihez választottad.
  const reachable = !pkg ? 1 : !size || form.auto.trim().length < 2 ? 2 : !form.kezdes || form.kezdesHez !== query ? 3 : 4;
  const step = ready ? Math.min(Math.max(1, Number(params.get("lepes")) || 1), reachable) : 1;
  const shown = useRef(1);
  const goTo = useCallback((n: number) => {
    setErrors({});
    window.history.pushState(null, "", `/idopontfoglalas?lepes=${n}`);
  }, []);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    if (step !== 3 || !query) return;
    const c = new AbortController();
    setCalError("");
    fetch(`/api/idopontok?${query}`, { signal: c.signal }).then(async (r) => {
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      const list = j.days as Day[];
      setDays(list);
      setForm((f) => {
        const same = f.kezdes && list.flatMap((d) => d.slots).find((s) => s.at === f.kezdes!.at);
        const day = f.nap && list.find((d) => d.day === f.nap)?.status === "szabad" ? f.nap : list.find((d) => d.status === "szabad")?.day ?? null;
        return { ...f, kezdes: same || null, kezdesHez: query, nap: day };
      });
    }).catch((e) => { if (e.name !== "AbortError") setCalError(e.message || "Most nem érjük el a naptárat. Próbáld újra."); });
    return () => c.abort();
  }, [step, query, reload]);

  function next() {
    const e: Record<string, string> = {};
    if (step === 1 && !pkg) e.csomag = "Válassz csomagot, és mehetünk tovább.";
    if (step === 2 && form.auto.trim().length < 2) e.auto = "Írd be az autó típusát, például Škoda Octavia.";
    if (step === 2 && !size) e.meret = "Válaszd ki az autó méretét.";
    if (step === 3 && !form.kezdes) e.kezdes = "Válassz egy kezdési időpontot.";
    setErrors(e);
    if (!Object.keys(e).length) return goTo(step + 1);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true], .hiba")?.scrollIntoView({ block: "center" }));
  }

  async function submit() {
    if (!form.kezdes || sending) return;
    setSending(true); setErrors({});
    const f = new FormData();
    f.set("csomag", form.csomag); f.set("meret", form.meret); chosen.forEach((e) => f.append("extra", e.id));
    f.set("auto", form.auto); f.set("kezdes", form.kezdes.at); f.set("nev", form.nev); f.set("telefon", form.telefon); f.set("email", form.email);
    f.set("megjegyzes", [form.munka ? `Ilyet kér, mint ez a referencia: ${form.munka}.` : "", form.megjegyzes].filter(Boolean).join("\n"));
    if (form.hozzajarulas) f.set("hozzajarulas", "1");
    f.set("weboldal", trap.current?.value ?? "");
    await kivar(opened.current);
    f.set("eltelt", String(Math.round(performance.now() - opened.current)));
    for (const x of await Promise.all(fotok.map((x) => shrink(x.file)))) f.append("foto", x);
    const r = await fetch("/api/foglalas", { method: "POST", body: f }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (r?.ok) {
      try { sessionStorage.removeItem(MENTES); } catch { /* nem baj */ }
      router.push(`/foglalas/${j.token}?uj=1`);
      return;
    }
    setSending(false);
    if (j?.code === "taken") {
      patch({ kezdes: null }); setReload((n) => n + 1); goTo(3); setErrors({ kezdes: j.error });
      return;
    }
    setErrors({ ...(j?.fields ?? {}), form: j?.error ?? "Nincs kapcsolat. Nézd meg az internetet, és küldd el újra. Az adataid megmaradtak." });
    requestAnimationFrame(() => (document.querySelector<HTMLElement>("[aria-invalid=true]") ?? document.querySelector<HTMLElement>(".hiba"))?.focus());
  }

  const barText = total
    ? <><strong className="szam">{priceText(total.price)}</strong><span className="szam">kb. {duration(total.minutes)} {total.sample ? <Minta /> : null}</span></>
    : pkg ? <><strong className="szam">{priceText(chosen.length ? null : pkg.price)}</strong><span>{pkg.name}</span></> : <span>Válassz csomagot</span>;

  return (
    <div className="foglalo">
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (step < 4) next(); else void submit(); }}>
      <nav aria-label="Foglalás lépései">
        <ol className="lepesek">
          {LEPESEK.map((l, i) => (
            <li key={l} aria-current={step === i + 1 ? "step" : undefined}>
              {i + 1 < step ? <button type="button" onClick={() => goTo(i + 1)}>{i + 1}. {l}</button> : <span>{i + 1}. {l}</span>}
            </li>
          ))}
        </ol>
      </nav>

      {step === 1 ? (
        <section>
          <h1 ref={heading} tabIndex={-1}>Mit csináljunk az autóval?</h1>
          {form.munka ? <p className="foglalo-munka">Ilyet kérsz: <strong>{form.munka}</strong>. A csomagot bejelöltük, átállíthatod.</p> : null}
          <fieldset className="valasztek" aria-describedby={errors.csomag ? "h-csomag" : undefined}>
            <legend className="csak-olvaso">Csomag</legend>
            {csomagok.map((p) => (
              <label key={p.id} className="valasz">
                <input type="radio" name="csomag" value={p.id} checked={form.csomag === p.id} onChange={() => { patch({ csomag: p.id }); setErrors({}); }} />
                <span className="valasz-nev">{p.name}</span>
                <span className="valasz-ar szam">{priceText(p.price)}</span>
                <span className="valasz-leiras">{listed(p.contents)}<br />kb. {duration(p.duration_min)} {p.duration_sample ? <Minta /> : null}</span>
              </label>
            ))}
          </fieldset>
          {errors.csomag ? <p className="hiba" id="h-csomag" role="alert">{errors.csomag}</p> : null}
          <fieldset className="extrak">
            <legend>Kérsz mellé mást is?</legend>
            {offered.map((e) => (
              <label key={e.id} className="pipa">
                <input type="checkbox" checked={form.extrak.includes(e.id)} onChange={(x) => patch({ extrak: x.target.checked ? [...form.extrak, e.id] : form.extrak.filter((i) => i !== e.id) })} />
                <span>{e.label}<br /><span className="halk">{e.hint} Az ára egyeztetés után derül ki.</span></span>
              </label>
            ))}
          </fieldset>
        </section>
      ) : null}

      {step === 2 ? (
        <section>
          <h1 ref={heading} tabIndex={-1}>Milyen autóval jössz?</h1>
          <Mezo cimke="Típus" hiba={errors.auto}><input value={form.auto} onChange={(e) => patch({ auto: e.target.value })} placeholder="például Škoda Octavia" maxLength={100} autoComplete="off" /></Mezo>
          <fieldset className="valasztek" aria-describedby={errors.meret ? "h-meret" : undefined}>
            <legend>Méret</legend>
            {meretek.map((s) => (
              <label key={s.id} className="valasz">
                <input type="radio" name="meret" value={s.id} checked={form.meret === s.id} onChange={() => { patch({ meret: s.id }); setErrors({}); }} />
                <span className="valasz-nev">{s.label}</span>
                <span className="valasz-ar szam">{s.extra_price ? `+${priceText(s.extra_price)}` : "nincs felár"}</span>
                <span className="valasz-leiras">{s.examples}{s.extra_min ? `, +${duration(s.extra_min)}` : ""} {s.sample ? <Minta mit="A felárat a tulajdonos adja meg" /> : null}</span>
              </label>
            ))}
          </fieldset>
          {errors.meret ? <p className="hiba" id="h-meret" role="alert">{errors.meret}</p> : null}
          <div className="mezo">
            <label htmlFor="foto">Fotó az állapotáról <span className="halk">(nem kötelező)</span></label>
            <p className="segit">Legfeljebb 5 kép, JPG, PNG vagy WebP. Mutasd meg a foltot, a karcot vagy a szőnyeget.</p>
            {fotok.length ? (
              <ul className="fotok">{fotok.map((x, i) => (
                <li key={x.url}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={x.url} alt={`${i + 1}. feltöltött fotó`} />
                  <button type="button" className="gomb vonalas kicsi" onClick={() => { URL.revokeObjectURL(x.url); setFotok(fotok.filter((o) => o !== x)); }}>Törlés</button>
                </li>
              ))}</ul>
            ) : null}
            {fotok.length < 5 ? <label className="gomb vonalas foto-gomb"><span>Fotó hozzáadása</span>
              <input id="foto" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => {
                const all = [...(e.target.files ?? [])];
                const ok = all.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= 12 * 1024 * 1024);
                const fits = ok.slice(0, 5 - fotok.length);
                setErrors(ok.length < all.length ? { foto: "Csak JPG, PNG vagy WebP képet tudunk fogadni, legfeljebb 12 MB méretben." } : fits.length < ok.length ? { foto: "Az első 5 képet tartottuk meg." } : {});
                setFotok([...fotok, ...fits.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
                e.target.value = "";
              }} /></label> : null}
            {errors.foto ? <p className="hiba" role="alert">{errors.foto}</p> : null}
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section>
          <h1 ref={heading} tabIndex={-1}>Mikor hoznád?</h1>
          {errors.kezdes ? <p className="hiba" role="alert">{errors.kezdes}</p> : null}
          {idoMinta ? <p className="halk"><Minta /> A nyitvatartás és az időtartamok még nem véglegesek.</p> : null}
          {calError ? <div className="hiba" role="alert"><p>{calError}</p><button type="button" className="gomb vonalas kicsi" onClick={() => setReload((n) => n + 1)}>Újra</button></div>
            : days ? <Naptar key={query} days={days} day={form.nap} slot={form.kezdes} onDay={(d) => patch({ nap: d, kezdes: null })} onSlot={(s) => { patch({ kezdes: s }); setErrors({}); }} />
              : <p role="status" className="naptar-varakozas">Nézzük a szabad időpontokat…</p>}
        </section>
      ) : null}

      {step === 4 && pkg && size && form.kezdes ? (
        <section>
          <h1 ref={heading} tabIndex={-1}>Kinek a nevére szóljon a foglalás?</h1>
          <div className="adatok-ket">
            <div className="adatok">
              <Mezo cimke="Név" hiba={errors.name}><input value={form.nev} onChange={(e) => patch({ nev: e.target.value })} autoComplete="name" maxLength={100} /></Mezo>
              <Mezo cimke="Telefonszám" hiba={errors.phone}><input type="tel" value={form.telefon} onChange={(e) => patch({ telefon: e.target.value })} autoComplete="tel" maxLength={30} /></Mezo>
              <Mezo cimke="E-mail" hiba={errors.email} segit="Ide jön a visszaigazolás és a lemondási link."><input type="email" value={form.email} onChange={(e) => patch({ email: e.target.value })} autoComplete="email" maxLength={200} /></Mezo>
              <Mezo cimke="Megjegyzés" hiba={errors.note} opcionalis={!chosen.length} segit={chosen.map((e) => e.hint).join(" ") || undefined}><textarea value={form.megjegyzes} onChange={(e) => patch({ megjegyzes: e.target.value })} maxLength={1200} /></Mezo>
              <label className="mezes" aria-hidden>Weboldal<input ref={trap} name="weboldal" tabIndex={-1} autoComplete="off" /></label>
              <label className="pipa"><input type="checkbox" checked={form.hozzajarulas} onChange={(e) => patch({ hozzajarulas: e.target.checked })} aria-invalid={errors.consent ? true : undefined} />
                <span>Elolvastam az <Link href="/adatkezeles" target="_blank">adatkezelési tájékoztatót</Link>, és hozzájárulok, hogy a foglaláshoz kezeljétek az adataimat.</span></label>
              {errors.consent ? <p className="hiba">{errors.consent}</p> : null}
            </div>
            <aside className="osszegzes" aria-label="Összegzés">
              <h2>Ezt kéred</h2>
              <dl>
                <div><dt>Időpont</dt><dd className="szam">{dayLabel(form.nap!)}<br />{form.kezdes.start}, kész kb. {form.kezdes.end}</dd></div>
                <div><dt>Csomag</dt><dd>{pkg.name}{chosen.map((e) => <span key={e.id}><br />{e.label}</span>)}</dd></div>
                <div><dt>Autó</dt><dd>{form.auto}, {size.label.toLowerCase().replace("suv", "SUV")}{fotok.length ? <><br />{fotok.length} fotó</> : null}</dd></div>
                <div><dt>Ár</dt><dd className="szam">{priceText(total!.price)} {total!.sample ? <Minta /> : null}</dd></div>
              </dl>
              <p><strong>Ez még kérés, nem végleges foglalás.</strong> A helyet fenntartjuk, és e-mailben jelezzük, ha visszaigazoltuk.</p>
            </aside>
          </div>
          {errors.form ? <p className="hiba" role="alert" tabIndex={-1}>{errors.form}</p> : null}
        </section>
      ) : null}

      <div className="foglalo-sav">
        <div className="foglalo-osszeg" aria-live="polite">{barText}</div>
        <div className="gombok">
          {step > 1 ? <button type="button" className="gomb vonalas" onClick={() => goTo(step - 1)}>Vissza</button> : null}
          <button className="gomb" disabled={sending || !ready}>{step < 4 ? "Tovább" : sending ? "Küldés…" : "Elküldöm a kérést"}</button>
        </div>
      </div>
      <noscript><p className="hiba">A foglaláshoz kapcsold be a JavaScriptet, vagy hívj minket: {marka.telefon.kiirva}</p></noscript>
    </form>
    {step === 3 ? <Visszahivas /> : null}
    </div>
  );
}
