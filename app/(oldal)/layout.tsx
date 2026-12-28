import { AlsoSav } from "@/components/AlsoSav";
import { Fejlec } from "@/components/Fejlec";
import { Kurzor } from "@/components/Kurzor";
import { Lablec } from "@/components/Lablec";
import "./oldal.css";

export default function OldalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="ugras" href="#tartalom">Ugrás a tartalomra</a>
      <Fejlec />
      <main id="tartalom">{children}</main>
      <Lablec />
      <AlsoSav />
      <Kurzor />
    </>
  );
}
