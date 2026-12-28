"use client";
import { useFormStatus } from "react-dom";
export function Kuld({ children, className = "gomb", varakozik = "Mentés…" }: { children: React.ReactNode; className?: string; varakozik?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? varakozik : children}</button>;
}
