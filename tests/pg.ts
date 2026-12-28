import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

/** Eldobható, valódi Postgres szerver a tesztekhez (az embedded-postgres csomag futtatható állományaival). */
export async function startPostgres(): Promise<{ url: string; stop(): Promise<void> }> {
  const os = process.platform === "win32" ? "windows" : process.platform;
  const bin = (await import(/* @vite-ignore */ `@embedded-postgres/${os}-${process.arch}`)) as { initdb: string; postgres: string };
  const dir = mkdtempSync(path.join(tmpdir(), "mvpg-"));
  // Rövid útvonal: a Windows 260 karakteres korlátja miatt a Postgres különben nem találja a saját fájljait.
  const link = path.join(dir, "pg");
  symlinkSync(path.resolve(bin.initdb, "../.."), link, "junction");
  const exe = (p: string) => path.join(link, "bin", path.basename(p));
  const data = path.join(dir, "data");
  const env = { ...process.env, LC_MESSAGES: "C" };

  const init = spawnSync(exe(bin.initdb), ["-D", data, "-U", "postgres", "-A", "trust", "--encoding=UTF8", "--locale=C"], { env, encoding: "utf8" });
  if (init.status !== 0) throw new Error(`initdb: ${init.stderr}`);
  const port = await new Promise<number>((ok) => {
    const s = createServer().listen(0, "127.0.0.1", () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); });
  });
  const proc: ChildProcess = spawn(exe(bin.postgres), ["-D", data, "-p", String(port), "-h", "127.0.0.1", "-c", "fsync=off"], { env });
  await new Promise<void>((ok, fail) => {
    let log = "";
    proc.stderr!.on("data", (d) => { log += d; if (log.includes("ready to accept connections")) ok(); });
    proc.once("exit", (c) => fail(new Error(`postgres kilépett (${c}): ${log}`)));
  });
  return {
    url: `postgres://postgres@127.0.0.1:${port}/postgres`,
    async stop() {
      const gone = new Promise((r) => proc.once("exit", r));
      proc.kill("SIGINT"); await gone;
      rmSync(link, { force: true }); // előbb a hivatkozás, hogy a törlés ne érjen a node_modules mappába
      rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    },
  };
}
