import { cloneElement, useId, type ReactElement } from "react";

/** Címke, mező és hibaüzenet összekötve a képernyőolvasóknak is. */
export function Mezo({ cimke, hiba, segit, opcionalis, children }: {
  nev?: string; cimke: string; hiba?: string; segit?: string; opcionalis?: boolean; children: ReactElement<Record<string, unknown>>;
}) {
  const id = useId();
  return (
    <div className="mezo">
      <label htmlFor={id}>{cimke}{opcionalis ? <span className="halk"> (nem kötelező)</span> : null}</label>
      {segit ? <p className="segit" id={`${id}s`}>{segit}</p> : null}
      {cloneElement(children, { id, "aria-invalid": hiba ? true : undefined, "aria-describedby": [hiba ? `${id}h` : "", segit ? `${id}s` : ""].join(" ").trim() || undefined })}
      {hiba ? <p className="hiba" id={`${id}h`}>{hiba}</p> : null}
    </div>
  );
}

/** A szerver a 2,5 másodpercnél gyorsabb küldést robotnak veszi. Frissítés után ember is küldhet ilyen gyorsan: ilyenkor várunk, nem hibázunk. */
export const kivar = (nyitva: number) => new Promise((r) => setTimeout(r, Math.max(0, 2600 - (performance.now() - nyitva))));
