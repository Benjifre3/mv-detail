"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { kivar, Mezo } from "./Mezo";

export function Visszahivas() {
  const opened = useRef(0);
  const [state, setState] = useState<"nyitva" | "kuldes" | "kesz">("nyitva");
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (state === "kesz") return <p className="hiba" role="status">Megkaptuk, hamarosan hívunk.</p>;
  return (
    <details className="visszahivas" onToggle={(e) => { if (e.currentTarget.open && !opened.current) opened.current = performance.now(); }}>
      <summary>Nincs jó időpont? Hívj vissza</summary>
      <form noValidate onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setState("kuldes"); setErrors({});
        await kivar(opened.current);
        f.set("eltelt", String(Math.round(performance.now() - opened.current)));
        const r = await fetch("/api/visszahivas", { method: "POST", body: f }).catch(() => null);
        const j = await r?.json().catch(() => null);
        if (r?.ok) return setState("kesz");
        setErrors({ ...(j?.fields ?? {}), form: j?.error ?? "Nincs kapcsolat. Nézd meg az internetet, és próbáld újra." });
        setState("nyitva");
      }}>
        <Mezo nev="nev" cimke="Neved" hiba={errors.name}><input name="nev" autoComplete="name" /></Mezo>
        <Mezo nev="telefon" cimke="Telefonszámod" hiba={errors.phone}><input name="telefon" type="tel" autoComplete="tel" /></Mezo>
        <Mezo nev="megjegyzes" cimke="Mikor hívjunk, és miről van szó?" hiba={errors.note} opcionalis><textarea name="megjegyzes" /></Mezo>
        <label className="mezes" aria-hidden>Weboldal<input name="weboldal" tabIndex={-1} autoComplete="off" /></label>
        <label className="pipa"><input type="checkbox" name="hozzajarulas" value="1" /><span>Elolvastam az <Link href="/adatkezeles" target="_blank">adatkezelési tájékoztatót</Link>, és hozzájárulok, hogy visszahívjatok.</span></label>
        {errors.consent ? <p className="hiba">{errors.consent}</p> : null}
        {errors.form ? <p className="hiba" role="alert">{errors.form}</p> : null}
        <button className="gomb" disabled={state === "kuldes"}>{state === "kuldes" ? "Küldés…" : "Hívj vissza"}</button>
      </form>
    </details>
  );
}
