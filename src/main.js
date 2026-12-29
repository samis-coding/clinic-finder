import { mkdirSync, appendFileSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { expandSearches, toCsv } from "./core.js";
import { Engine } from "./engine.js";
import { Browser, findBrowser } from "./browser.js";
import ui_default from "./ui.html" with { type: "text" };

var VERSION = "5.4.0";
var HEAD = ["Clinic", "Email", "City searched", "On Medi-Cal list", "Plans on that list", "Website", "Facebook or Instagram", "Type", "Email source", "Email type", "Found on", "Searched for"];
var line = (r) => [r.clinic, r.email, r.cities, r.medical, r.plans, r.website, r.social, r.kind, r.source, r.type, r.page, r.niche];
async function boot({ dir, port = 47825, browser: given, openWindow = true } = {}) {
  const windows = true, url = `http://127.0.0.1:${port}/`, exe = findBrowser();
  const openUi = () => {
    if (!openWindow)
      return;
    if (exe)
      Bun.spawn([exe, `--app=${url}`, "--window-size=1180,820"], { stdout: "ignore", stderr: "ignore" });
    else if (windows)
      Bun.spawn(["cmd", "/c", "start", "", url]);
  };
  const other = await fetch(`${url}api/status`, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false);
  if (other) {
    openUi();
    console.log("Clinic Finder is already running. Its window has been opened.");
    await Bun.sleep(3000);
    process.exit(0);
  }
  dir ??= join(dirname(process.execPath), "Clinic Finder data");
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, ".write"), "");
  } catch {
    dir = join(process.env.LOCALAPPDATA ?? ".", "Clinic Finder data");
    mkdirSync(dir, { recursive: true });
  }
  const log = (m) => {
    const l = `${new Date().toISOString().slice(0, 19).replace("T", " ")}  ${m}`;
    console.log(l);
    try {
      appendFileSync(join(dir, "log.txt"), `${l}
`);
    } catch {}
  };
  process.on("unhandledRejection", (e) => log(`UNHANDLED ${e?.stack ?? e}`));
  process.on("uncaughtException", (e) => log(`CRASH ${e?.stack ?? e}`));
  const browser = given ?? (exe ? new Browser({ log }) : null);
  log(`Clinic Finder ${VERSION}, data in ${dir}, browser ${exe ?? "given"}`);
  if (!browser)
    log("Google Chrome was not found. Install Chrome and open this again.");
  const engine = new Engine({ browser, file: join(dir, "list.json"), log });
  if (browser)
    browser.onWait = (t) => {
      engine.asking = !!t;
      if (t)
        engine.say(t);
    };
  let awake = () => {};
  if (windows)
    try {
      const { dlopen, FFIType } = await import("bun:ffi");
      const k = dlopen("kernel32.dll", { SetThreadExecutionState: { args: [FFIType.u32], returns: FFIType.u32 } });
      awake = (on) => k.symbols.SetThreadExecutionState(on ? 2147483649 : 2147483648);
    } catch (e) {
      log(`cannot keep the PC awake: ${e.message}`);
    }
  let last = "";
  const files = () => {
    const rows = engine.rows(), key = JSON.stringify(rows);
    if (key !== last && rows.length)
      try {
        writeFileSync(join(dir, "clinics.csv"), toCsv([HEAD, ...rows.filter((r) => !r.fit).map(line)]));
        writeFileSync(join(dir, "removed.csv"), toCsv([["Reason", ...HEAD], ...rows.filter((r) => r.fit).map((r) => [r.fit, ...line(r)])]));
        last = key;
      } catch {}
    try {
      writeFileSync(join(dir, "status.json"), JSON.stringify({ at: new Date().toISOString(), version: VERSION, ...engine.status() }, null, 1));
    } catch {}
  };
  const timer = setInterval(() => {
    files();
    awake(engine.running);
  }, 1e4);
  const api = {
    start(b) {
      const clean = (v) => String(v ?? "").replace(/\s+/g, " ").replace(/^[ ,]+|[ ,]+$/g, "").slice(0, 400);
      const form = { niche: clean(b.niche), city: clean(b.city), county: "", state: "California", pages: String(Math.max(1, Math.min(10, Number(b.pages) || 3))), social: b.social !== false };
      if (!browser)
        return { error: "Google Chrome was not found on this computer." };
      if (!form.niche || !form.city)
        return { error: "Type what to search and a city." };
      if (expandSearches(form).length > 40)
        return { error: "That is more than 40 searches. Use fewer cities at once." };
      engine.start(form);
      return {};
    },
    quit() {
      setTimeout(async () => {
        await shut();
        process.exit(0);
      }, 200);
      return {};
    },
    stop() {
      engine.stop();
      return {};
    },
    more() {
      if (engine.form)
        engine.start(null);
      return {};
    },
    clear() {
      if (engine.running)
        return { error: "Press Stop first." };
      files();
      engine.clear();
      return {};
    }
  };
  const server = Bun.serve({ hostname: "127.0.0.1", port, idleTimeout: 60, async fetch(req) {
    const u = new URL(req.url), p = u.pathname;
    if (u.host !== `127.0.0.1:${port}`)
      return new Response("", { status: 403 });
    if (p === "/")
      return new Response(ui_default, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    if (p === "/api/status")
      return Response.json(engine.status());
    if (p === "/api/rows")
      return Response.json(engine.rows());
    if (p === "/api/csv")
      return new Response(toCsv([HEAD, ...engine.rows().filter((r) => !r.fit).map(line)]), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="clinics-${new Date().toISOString().slice(0, 10)}.csv"` } });
    const n = p.slice(5);
    if (req.method === "POST" && p.startsWith("/api/") && Object.hasOwn(api, n) && req.headers.get("x-clinic-finder"))
      try {
        return Response.json(await api[n](await req.json().catch(() => ({}))));
      } catch (e) {
        log(e.stack);
        return Response.json({ error: e.message });
      }
    return new Response("", { status: 404 });
  } });
  const shut = async () => {
    engine.stop();
    files();
    engine.saved = 0;
    engine.save();
    await browser?.stop();
    clearInterval(timer);
    server.stop(true);
  };
  for (const s of ["SIGINT", "SIGTERM", "SIGHUP"])
    process.on(s, async () => {
      await shut();
      process.exit(0);
    });
  console.log(`
  Keep this black window open while Clinic Finder works. Closing it stops the search; nothing found is lost.
`);
  openUi();
  return { engine, shut, url, dir };
}
if (process.env.CF_TEST !== "1")
  await boot().catch(async (e) => {
    console.error(`
Clinic Finder could not start: ${e.stack ?? e}`);
    await Bun.sleep(60000);
  });
export {
  VERSION,
  boot
};
