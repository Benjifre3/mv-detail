"use client";
import { useState } from "react";
import type { Day, Slot } from "@/lib/slots";
import { addDays, dayLabel, weekday } from "@/lib/time";

const het = ["hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat", "vasárnap"];
const rovid = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];
const szo = { szabad: "szabad", betelt: "betelt", zarva: "zárva", rovid: "rövid", elmult: "elmúlt" } as const;
const monthName = new Intl.DateTimeFormat("hu-HU", { timeZone: "UTC", year: "numeric", month: "long" });

type Props = { days: Day[]; day: string | null; slot: Slot | null; onDay(d: string): void; onSlot(s: Slot): void };

/** Havi naptár és a kijelölt nap kezdési időpontjai. */
export function Naptar({ days, day, slot, onDay, onSlot }: Props) {
  const first = days[0].day.slice(0, 7), last = days.at(-1)!.day.slice(0, 7);
  const [month, setMonth] = useState((day ?? days[0].day).slice(0, 7));
  const byDay = new Map(days.map((d) => [d.day, d]));

  const start = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(weekday(start) - 1).fill(null), ...Array.from({ length: count }, (_, i) => addDays(start, i))];
  while (cells.length % 7) cells.push(null);
  const shift = (n: number) => setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  const visible = cells.flatMap((c) => (c && byDay.get(c)) || []);
  const chosen = day ? byDay.get(day) : undefined;

  return (
    <div className="naptar-ket">
      <div className="naptar">
        <div className="naptar-fej">
          <button type="button" className="gomb vonalas kicsi" disabled={month <= first} onClick={() => shift(-1)} aria-label="Előző hónap">Előző</button>
          <p aria-live="polite">{monthName.format(new Date(`${start}T00:00:00Z`))}</p>
          <button type="button" className="gomb vonalas kicsi" disabled={month >= last} onClick={() => shift(1)} aria-label="Következő hónap">Következő</button>
        </div>
        <table>
          <thead><tr>{rovid.map((r, i) => <th key={r} scope="col" abbr={het[i]}>{r}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: cells.length / 7 }, (_, r) => (
              <tr key={r}>{cells.slice(r * 7, r * 7 + 7).map((c, i) => {
                if (!c) return <td key={i} />;
                const d = byDay.get(c), free = d?.status === "szabad";
                return (
                  <td key={c}>
                    <button type="button" className={`nap nap-${d?.status ?? "tavoli"}`} disabled={!free} aria-pressed={day === c} onClick={() => onDay(c)}>
                      <span className="szam">{Number(c.slice(8))}</span>
                      {d && !free && d.status !== "elmult" ? <small>{szo[d.status]}</small> : null}
                      <span className="rejtett">, {het[i]}{!d ? ", még nem foglalható" : free || d.status === "elmult" ? `, ${szo[d.status]}` : ""}</span>
                    </button>
                  </td>
                );
              })}</tr>
            ))}
          </tbody>
        </table>
        <ul className="naptar-jelek">
          <li><span className="nap-jel nap-jel-szabad" aria-hidden />szabad</li>
          <li>a betelt és a zárt napra ráírtuk</li>
          {visible.some((d) => d.status === "rovid") ? <li>rövid: ez a munka aznap nem fér bele a nyitvatartásba</li> : null}
        </ul>
      </div>
      <div className="kezdesek">
        {chosen?.slots.length ? (
          <>
            <h2 id="kezdesek">{dayLabel(chosen.day)}</h2>
            <ul aria-labelledby="kezdesek">
              {chosen.slots.map((s) => (
                <li key={s.at}><button type="button" className="kezdes szam" aria-pressed={slot?.at === s.at} onClick={() => onSlot(s)}>
                  <strong>{s.start}</strong><span>kész kb. {s.end}</span></button></li>
              ))}
            </ul>
          </>
        ) : <p className="halk">Válassz egy szabad napot, és megmutatjuk a kezdéseket.</p>}
      </div>
    </div>
  );
}
