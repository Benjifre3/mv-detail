/** Jelölés minden olyan adaton, amit a tulajdonosnak még meg kell adnia vagy erősítenie. */
export function Minta({ mit }: { mit?: string }) {
  return <span className="minta" title={mit ?? "Mintaadat, a tulajdonos még nem erősítette meg."}>MINTA</span>;
}
