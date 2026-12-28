import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { adminPassword, safeEqual, sign } from "./env";

const NAME = "mv_admin", DAYS = 14;
/** A jelszó is része az aláírásnak: jelszócsere után minden régi belépés érvénytelen. */
const token = (exp: number) => `${exp}.${sign("admin", `${exp}:${adminPassword()}`)}`;

export async function isAdmin(): Promise<boolean> {
  const v = (await cookies()).get(NAME)?.value;
  const exp = Number(v?.split(".")[0]);
  return Boolean(v) && exp > Date.now() && safeEqual(v!, token(exp));
}
export async function signIn() {
  const h = await headers();
  const secure = (h.get("x-forwarded-proto") ?? "http").startsWith("https");
  (await cookies()).set(NAME, token(Date.now() + DAYS * 86400_000), { httpOnly: true, sameSite: "strict", secure, path: "/admin", maxAge: DAYS * 86400 });
}
export async function signOut() { (await cookies()).delete({ name: NAME, path: "/admin" }); }

/** Az admin oldalak és műveletek csak ezen át kapnak adatbázist, így a jogosultság ellenőrzése nem maradhat ki. */
export async function adminDb() {
  if (!(await isAdmin())) redirect("/admin/belepes");
  return db();
}
