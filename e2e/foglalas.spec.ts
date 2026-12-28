import { expect, test, type Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const kep = (n: string) => `docs/ellenorzes/${n}.png`;
const mails = () => { const d = path.join(process.env.E2E_DATA!, "emails"); return readdirSync(d).map((f) => ({ name: f, body: readFileSync(path.join(d, f), "utf8") })); };
async function login(page: Page) {
  await page.goto("/admin/belepes");
  await page.getByLabel("Jelszó").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: "Belépek" }).click();
  await expect(page.getByRole("navigation", { name: "Admin menü" })).toBeVisible();
}

test.describe.configure({ mode: "serial" });
let manage = "";

test("foglalás telefonon, visszalépéssel, fotóval", async ({ page }) => {
  await page.goto("/referenciak/bmw-vilagos-bor");
  await page.getByRole("link", { name: "Ilyet kérek" }).click();
  await expect(page.getByRole("radio", { name: /^Premium Deluxe/ })).toBeChecked();
  await expect(page.locator(".alsosav")).toHaveCount(0);
  await page.screenshot({ path: kep("1-csomag") });
  await page.getByRole("button", { name: "Tovább" }).click();

  // Üresen nem enged tovább, és megmondja, mi hiányzik.
  await page.getByRole("button", { name: "Tovább" }).click();
  await expect(page.getByText("Válaszd ki az autó méretét.")).toBeVisible();
  await page.getByLabel("Típus").fill("Škoda Octavia");
  await page.getByRole("radio", { name: /Közepes/ }).check();
  await page.locator("#foto").setInputFiles("content/referenciak/bmw-vilagos-bor/elotte-1.jpg");
  await expect(page.getByAltText("1. feltöltött fotó")).toBeVisible();
  await page.screenshot({ path: kep("2-auto"), fullPage: true });
  await page.getByRole("button", { name: "Tovább" }).click();

  // A legközelebbi szabad nap előre ki van választva.
  await expect(page.locator(".nap[aria-pressed=true]")).toHaveCount(1);
  const kezdes = page.locator(".kezdes");
  await expect(kezdes.first()).toContainText("kész kb.");
  await kezdes.first().click();
  await expect(kezdes.first()).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({ path: kep("3-idopont"), fullPage: true });
  await page.getByRole("button", { name: "Tovább" }).click();
  await page.getByLabel("Név").fill("Teszt Elek");

  // Vissza a böngésző gombjával és a felület gombjával: semmi nem vész el.
  await page.goBack(); await page.goBack();
  await expect(page.getByLabel("Típus")).toHaveValue("Škoda Octavia");
  await expect(page.getByAltText("1. feltöltött fotó")).toBeVisible();
  await page.getByRole("button", { name: "Tovább" }).click();
  await expect(page.locator(".kezdes[aria-pressed=true]")).toHaveCount(1);
  await page.getByRole("button", { name: "Tovább" }).click();
  await expect(page.getByLabel("Név")).toHaveValue("Teszt Elek");

  await page.getByLabel("Telefonszám").fill("+36 30 123 4567");
  await page.getByLabel("E-mail").fill("teszt@example.com");
  await page.getByLabel(/adatkezelési tájékoztatót/).check();
  await expect(page.getByText("Ez még kérés, nem végleges foglalás.")).toBeVisible();
  await page.screenshot({ path: kep("4-adatok"), fullPage: true });
  await page.getByRole("button", { name: "Elküldöm a kérést" }).click();
  await expect(page.getByRole("heading", { name: "Megkaptuk a kérésedet" })).toBeVisible();
  await page.screenshot({ path: kep("5-elkuldve"), fullPage: true });
  manage = new URL(page.url()).pathname;

  await expect.poll(() => mails().map((m) => m.name.replace(/^.*Z-/, "")).sort()).toEqual(["muhely-keres.eml", "ugyfel-keres.eml"]);
  const m = mails().find((x) => x.name.includes("ugyfel"))!;
  expect(m.body).toContain("text/calendar");
  expect(m.body).toContain("idopont.ics");
});

test("az admin jelszó nélkül zárva van", async ({ page, request }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/belepes/);
  await page.getByLabel("Jelszó").fill("rossz");
  await page.getByRole("button", { name: "Belépek" }).click();
  await expect(page.getByText("Nem jó a jelszó.")).toBeVisible();
  expect((await request.get("/admin/foto/00000000-0000-0000-0000-000000000000")).status()).toBe(401);
});

test("a foglalás megjelenik az adminban, és ott visszaigazolható", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "Visszaigazolásra vár: 1" })).toBeVisible();
  await page.screenshot({ path: kep("6-admin"), fullPage: true });
  await page.locator(".fsor-link").first().click();
  await expect(page.getByAltText("1. fotó az autóról")).toBeVisible();
  await expect(page.getByText(/Ilyet kér, mint ez a referencia: BMW/)).toBeVisible();
  await page.goBack();
  await page.getByRole("button", { name: "Visszaigazolom" }).click();
  await expect(page.getByText("Visszaigazolva. A levelet elküldtük.")).toBeVisible();
  await expect(page.getByText(/Visszaigazolásra vár: /)).toHaveCount(0);
  await page.goto(manage);
  await expect(page.getByRole("heading", { name: "Az időpontod végleges" })).toBeVisible();
  await expect.poll(() => mails().filter((m) => m.name.includes("visszaigazolas")).length).toBe(2);
});

test("két egyszerre küldött foglalásból a szerver is csak egyet fogad el", async ({ request, baseURL }) => {
  const { days } = await (await request.get("/api/idopontok?csomag=alap&meret=kicsi&extra=")).json();
  const slot = days.filter((d: { status: string }) => d.status === "szabad")[3].slots[0];
  const send = () => request.post("/api/foglalas", { headers: { origin: baseURL! }, multipart: {
    csomag: "alap", meret: "kicsi", auto: "Suzuki Swift", kezdes: slot.at, nev: "Gyors Géza", telefon: "+36301112233", email: "geza@example.com", hozzajarulas: "1", eltelt: "9000" } });
  const r = await Promise.all([send(), send()]);
  expect(r.map((x) => x.status()).sort()).toEqual([201, 409]);
});

test("a szerver visszautasítja a botot, a hamis képet és a hiányos űrlapot", async ({ request }) => {
  const base = { csomag: "alap", meret: "kicsi", auto: "Suzuki Swift", kezdes: "2030-01-01T10:00:00.000Z", nev: "Valaki", telefon: "+36301112233", email: "a@example.com", hozzajarulas: "1", eltelt: "9000" };
  const post = (multipart: Record<string, string | { name: string; mimeType: string; buffer: Buffer }>) => request.post("/api/foglalas", { multipart });
  expect((await post({ ...base, weboldal: "http://spam" })).status()).toBe(400);
  expect((await (await post({ ...base, email: "nem-email", hozzajarulas: "0" })).json()).fields).toMatchObject({ email: expect.any(String), consent: expect.any(String) });
  const r = await post({ ...base, foto: { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<script>") } });
  expect((await r.json()).error).toContain("nem olvasható");
  expect((await request.post("/api/foglalas", { headers: { origin: "https://masik.example" }, multipart: base })).status()).toBe(403);
});

test("az ügyfél áthelyezi, majd lemondja", async ({ page }) => {
  await page.goto(manage);
  await page.getByRole("button", { name: "Áthelyezem" }).click();
  await page.locator(".kezdes").last().click();
  await page.getByRole("button", { name: /^Áthelyezem:/ }).click();
  await expect(page.getByRole("heading", { name: "Visszaigazolásra vár" })).toBeVisible();
  await page.getByRole("button", { name: "Lemondom" }).click();
  await page.getByRole("button", { name: "Lemondom" }).click();
  await expect(page.getByRole("heading", { name: "Lemondtad ezt az időpontot" })).toBeVisible();
  await page.goto(manage.slice(0, -3) + "abc");
  await expect(page.getByRole("heading", { name: "Ez az oldal nem található" })).toBeVisible();
});

test("kézi felvétel, ütközés, zárt nap és visszahívás", async ({ page }) => {
  await page.goto("/idopontfoglalas?csomag=alap");
  await page.getByRole("button", { name: "Tovább" }).click();
  await page.getByLabel("Típus").fill("Opel Corsa");
  await page.getByRole("radio", { name: /Kicsi/ }).check();
  await page.getByRole("button", { name: "Tovább" }).click();
  await page.getByText("Nincs jó időpont? Hívj vissza").click();
  await page.locator(".visszahivas").getByLabel("Neved").fill("Hívó Hanna");
  await page.locator(".visszahivas").getByLabel("Telefonszámod").fill("06 30 555 1234");
  await page.locator(".visszahivas").getByRole("checkbox").check();
  await page.locator(".visszahivas").getByRole("button", { name: "Hívj vissza" }).click();
  await expect(page.getByText("Megkaptuk, hamarosan hívunk.")).toBeVisible();

  await login(page);
  await page.getByRole("link", { name: /Visszahívások \(1\)/ }).click();
  await expect(page.getByText("Hívó Hanna")).toBeVisible();
  const fill = async (ora: string) => {
    await page.goto("/admin/uj?nap=2030-03-04");
    await page.getByLabel("Kezdés").fill(ora);
    await page.getByLabel("Név").fill("Telefonos Tamás"); await page.getByLabel("Telefon", { exact: true }).fill("06301234567"); await page.getByLabel("Autó típusa").fill("Ford Focus");
    await page.getByRole("button", { name: "Felveszem" }).click();
  };
  await fill("10:00");
  await expect(page.getByText("Felvéve a naptárba.")).toBeVisible();
  await fill("10:30");
  await expect(page.getByText(/Ott már van foglalás/)).toBeVisible();
  await expect(page.getByLabel("Név")).toHaveValue("Telefonos Tamás");

  const nap = await page.evaluate(async () => (await (await fetch("/api/idopontok?csomag=alap&meret=kicsi")).json()).days.find((d: { status: string }) => d.status === "szabad").day);
  await page.goto("/admin/nyitvatartas");
  await page.getByLabel("Ettől a naptól").fill(nap);
  await page.getByRole("button", { name: "Lezárom" }).click();
  await expect(page.getByText(/Zárt nap elmentve/)).toBeVisible();
  const st = await page.evaluate(async (n) => (await (await fetch("/api/idopontok?csomag=alap&meret=kicsi")).json()).days.find((d: { day: string }) => d.day === n).status, nap);
  expect(st).toBe("zarva");
});

test("referenciakép feltöltése kitakarással, ár módosítása", async ({ page }) => {
  await login(page);
  await page.goto("/admin/referenciak");
  await page.getByRole("link", { name: /Škoda Octavia/ }).click();
  await page.locator("#kep").setInputFiles("content/referenciak/bmw-vilagos-bor/utana-1.jpg");
  const box = (await page.locator(".takaro").boundingBox())!;
  await page.locator(".takaro").scrollIntoViewIfNeeded();
  const b = (await page.locator(".takaro").boundingBox()) ?? box;
  await page.mouse.move(b.x + 60, b.y + 90); await page.mouse.down(); await page.mouse.move(b.x + 200, b.y + 180, { steps: 5 }); await page.mouse.up();
  await expect(page.locator(".takaro span")).toHaveCount(1);
  await page.getByLabel(/nem maradt látható rendszám/).check();
  await page.getByRole("button", { name: "Feltöltöm" }).click();
  await expect(page.locator(".admin-kepek img")).toHaveCount(1);
  await page.goto("/admin/csomagok");
  await page.locator("summary", { hasText: "Alap" }).first().click();
  await page.locator("details[open]").getByLabel("Ár (Ft)").fill("5 490");
  await page.locator("details[open]").getByRole("button", { name: "Mentés" }).click();
  await expect(page.getByText("Alap: elmentve.")).toBeVisible();
  await page.goto("/csomagok");
  await expect(page.locator(".arlista li").first()).toContainText("5 490 Ft");
  await page.goto("/referenciak/skoda-octavia");
  await page.locator(".galeria button").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/kitakaras.png" });
});

test("fénycső és galéria billentyűzettel és ujjal", async ({ page }) => {
  await page.goto("/");
  const lamp = page.getByRole("slider", { name: /Vizsgálólámpa/ });
  await lamp.focus();
  await page.keyboard.press("Home");
  await expect(lamp).toHaveAttribute("aria-valuenow", "100");
  await page.keyboard.press("ArrowRight");
  await expect(lamp).toHaveAttribute("aria-valuenow", "95");
  await lamp.scrollIntoViewIfNeeded();
  const b = (await lamp.boundingBox())!;
  await page.mouse.move(b.x + 20, b.y + 40); await page.mouse.down(); await page.mouse.move(300, b.y + 40, { steps: 6 }); await page.mouse.up();
  expect(Number(await lamp.getAttribute("aria-valuenow"))).toBeLessThan(30);

  await page.goto("/referenciak/bmw-vilagos-bor");
  await page.getByRole("button", { name: /^Előtte, megnyitás/ }).click();
  await expect(page.getByText("Előtte, 1 / 2")).toBeVisible();
  // Lapozás közben a számláló nem ugorhat vissza az előző képre.
  const naplo = await page.evaluateHandle(() => { const p = document.querySelector(".nagykep-fent p")!, n: string[] = []; new MutationObserver(() => n.push(p.textContent!)).observe(p, { childList: true, characterData: true, subtree: true }); return n; });
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => page.locator(".nagykep-sor").evaluate((e) => Math.abs(e.scrollLeft - e.clientWidth))).toBeLessThan(2);
  await expect(page.getByText("Utána, 2 / 2")).toBeVisible();
  expect((await naplo.jsonValue()).filter((t) => t.includes("1 / 2"))).toEqual([]);
  await page.locator(".nagykep-sor").evaluate((e) => e.scrollTo({ left: 0, behavior: "instant" }));
  await expect(page.getByText("Előtte, 1 / 2")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("a nyitókép autója apránként tisztul, a polírozás csúszkája működik", async ({ page }) => {
  await page.goto("/");
  const hos = page.locator(".tisztulo");
  await expect(hos).toHaveAttribute("data-allapot", "el");
  const tiszta = () => hos.evaluate((e) => Number(getComputedStyle(e).getPropertyValue("--tiszta")));
  const gorget = (y: number) => page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
  expect(await tiszta()).toBe(0);
  await gorget(100);
  await expect.poll(tiszta).toBeGreaterThan(0.01);
  expect(await tiszta()).toBeLessThan(0.1);
  // Az oldal aljára ugrás, majd vissza a mosás végéhez: a tiszta autónak azonnal ott kell lennie.
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await page.waitForTimeout(300);
  await gorget(await page.evaluate(() => innerHeight * 2.7));
  await page.waitForTimeout(100);
  expect(await tiszta()).toBe(1);
  await gorget(0);
  await expect.poll(tiszta).toBe(0);

  const csuszka = page.getByRole("slider", { name: /motorháztető/ });
  await csuszka.focus();
  await page.keyboard.press("Home");
  await expect(csuszka).toHaveAttribute("aria-valuenow", "0");
  await page.keyboard.press("ArrowRight");
  await expect(csuszka).toHaveAttribute("aria-valuenow", "5");
});
