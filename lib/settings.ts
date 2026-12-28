import type { Sql } from "./db";
import type { Extra, OpeningDay, Package, Rules, Size } from "./types";

export const getPackages = (sql: Sql, all = false) =>
  sql.query<Package>(`SELECT * FROM packages ${all ? "" : "WHERE active"} ORDER BY sort`);
export const getSizes = (sql: Sql) => sql.query<Size>("SELECT * FROM sizes ORDER BY sort");
export const getExtras = (sql: Sql) => sql.query<Extra>("SELECT * FROM extras ORDER BY sort");
export const getOpening = (sql: Sql) => sql.query<OpeningDay>("SELECT * FROM opening_hours ORDER BY weekday");
export const getClosedDays = (sql: Sql, from: string) =>
  sql.query<{ day: string; reason: string }>("SELECT to_char(day,'YYYY-MM-DD') AS day, reason FROM closed_days WHERE day >= $1::date ORDER BY day", [from]);

export async function getRules(sql: Sql): Promise<Rules> {
  const [r] = await sql.query<{ value: Rules }>("SELECT value FROM settings WHERE key='rules'");
  return r.value;
}
export const setRules = (sql: Sql, r: Rules) =>
  sql.query("UPDATE settings SET value=$1::jsonb WHERE key='rules'", [JSON.stringify(r)]);
