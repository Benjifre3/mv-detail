export type Kind = "belso" | "kulso" | "polirozas";
export const kindLabel: Record<Kind, string> = { belso: "Belső", kulso: "Külső", polirozas: "Polírozás" };

export type Package = {
  id: string; name: string; price: number | null; duration_min: number; contents: string[];
  suits: string; duration_sample: boolean; active: boolean; sort: number;
};
export type Size = { id: string; label: string; examples: string; extra_price: number; extra_min: number; sample: boolean; sort: number };
export type Extra = { id: string; label: string; hint: string; extra_min: number; sample: boolean; sort: number };
export type OpeningDay = { weekday: number; open_min: number | null; close_min: number | null };
export type Rules = {
  bufferMin: number; stepMin: number; leadHours: number; horizonDays: number;
  hoursSample: boolean; rulesSample: boolean;
};

export type BookingStatus = "pending" | "confirmed" | "declined" | "cancelled";
export const statusLabel: Record<BookingStatus, string> = {
  pending: "Visszaigazolásra vár", confirmed: "Visszaigazolva", declined: "Elutasítva", cancelled: "Lemondva",
};
export type Booking = {
  id: string; created_at: Date; status: BookingStatus; source: "web" | "admin";
  package_id: string; package_name: string; size_id: string; size_label: string; extras: { id: string; label: string }[];
  car: string; price: number | null; starts_at: Date; ends_at: Date; blocks_until: Date;
  name: string; phone: string; email: string | null; note: string; admin_note: string; seq: number; photo_count?: number;
};

export type Media = { id: string; role: "elotte" | "utana" | "reszlet"; alt: string; width: number; height: number; illustration: boolean };
export const roleLabel: Record<Media["role"], string> = { elotte: "Előtte", utana: "Utána", reszlet: "Részlet" };
/** A kép felirata. Ami nem valódi állapotot mutat, azon mindig ott áll, hogy illusztráció. */
export const kepFelirat = (m: Media) => `${roleLabel[m.role]}${m.illustration ? ", illusztráció" : ""}`;
export type Work = {
  id: string; slug: string; title: string; car: string; kind: Kind; package_id: string | null; package_name: string | null;
  brand: "mv" | "tars"; problem: string; done: string; video_url: string | null; sample: boolean; featured: boolean;
  published: boolean; sort: number; media: Media[];
};

/** "Belső munka", "Külső munka", de "Polírozás". */
export const kindText = (k: keyof typeof kindLabel) => (k === "polirozas" ? kindLabel[k] : `${kindLabel[k]} munka`);
