"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { BookingError, getBooking, moveBooking, setStatus } from "@/lib/booking";
import { db } from "@/lib/db";
import { readToken } from "@/lib/env";
import { notify, whenText } from "@/lib/mail";

type Result = { error?: string };
export async function lemond(token: string): Promise<Result> {
  const id = readToken(token);
  if (!id) return { error: "Ez a link nem érvényes." };
  const d = await db();
  const b = await getBooking(d, id);
  if (b && b.starts_at <= new Date()) return { error: "Az időpont már elkezdődött. Hívj minket telefonon." };
  const done = await setStatus(d, id, "cancelled");
  if (!done) return { error: "Ezt a foglalást már nem lehet lemondani." };
  after(() => notify(d, done, "lemondas"));
  revalidatePath(`/foglalas/${token}`);
  return {};
}
export async function athelyez(token: string, start: string): Promise<Result> {
  const id = readToken(token), at = new Date(start);
  if (!id || Number.isNaN(at.getTime())) return { error: "Ez a link nem érvényes." };
  const d = await db();
  try {
    const old = await getBooking(d, id);
    const b = await moveBooking(d, id, at, "customer");
    after(() => notify(d, b, "athelyezes", old ? whenText(old) : undefined));
    revalidatePath(`/foglalas/${token}`);
    return {};
  } catch (e) {
    if (e instanceof BookingError) return { error: e.message };
    console.error(e);
    return { error: "Nem sikerült áthelyezni. Próbáld újra, vagy hívj minket." };
  }
}
