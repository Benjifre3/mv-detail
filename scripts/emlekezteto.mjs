// Kézi vagy ütemezett indítás: meghívja a futó oldal emlékeztető végpontját.
const url = (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
const r = await fetch(`${url}/api/cron/emlekezteto`, { headers: { Authorization: `Bearer ${process.env.CRON_SECRET ?? ""}` } });
console.log(r.status, await r.text());
process.exit(r.ok ? 0 : 1);
