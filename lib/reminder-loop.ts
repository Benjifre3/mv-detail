import { db } from "./db";
import { sendReminders } from "./mail";

const g = globalThis as unknown as { __mvReminders?: NodeJS.Timeout };
export function startReminderLoop() {
  if (g.__mvReminders) return;
  const run = async () => { try { await sendReminders(await db()); } catch (e) { console.error("[emlékeztető]", e); } };
  g.__mvReminders = setInterval(run, 30 * 60_000);
  g.__mvReminders.unref();
  setTimeout(run, 20_000).unref();
}
