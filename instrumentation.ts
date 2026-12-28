/** Saját szerveren futva az oldal maga küldi az emlékeztetőket. Ha van CRON_SECRET, a tárhely időzítője indítja. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.CRON_SECRET) return;
  const { startReminderLoop } = await import("./lib/reminder-loop");
  startReminderLoop();
}
