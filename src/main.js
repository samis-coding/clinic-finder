import { existsSync, mkdirSync, appendFileSync, readFileSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { expandSearches, toCsv } from "./core.js";
import { Engine } from "./engine.js";
import { setNever } from "./fit.js";
import { Known, readKnown } from "./known.js";
import { parseCity } from "./place.js";
import { Browser, findBrowser } from "./browser.js";
import ui_default from "./ui.html" with { type: "text" };

var VERSION = "5.6.1";
var HEAD = ["Clinic", "Email", "City", "Address", "Miles away", "City searched", "On Medi-Cal list", "Plans on that list", "Website", "Facebook or Instagram", "Type", "Email source", "Email type", "Found on", "Searched for"];
var line = (r) => [r.clinic, r.email, r.city, r.address, r.miles, r.cities, r.medical, r.plans, r.website, r.social, r.kind, r.source, r.type, r.page, r.niche];
async function boot({ dir, port = 47855, browser: given, openWindow = true } = {}) {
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
  dir ??= join(dirname(process.execPath), "Clinic Finder 5.5 data");
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, ".write"), "");
  } catch {
    dir = join(process.env.LOCALAPPDATA ?? ".", "Clinic Finder 5.5 data");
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
  const neverFile = join(dir, "never show.txt");
  try {
    if (!existsSync(neverFile))
      writeFileSync(neverFile, "# Clinics, websites or emails you never want in your lists, one per line.\r\n# Lines that start with # are ignored. Changes count from the next search.\r\n");
    setNever(readFileSync(neverFile, "utf8").split(/\r?\n/));
  } catch (e) {
    log(`never show.txt: ${e.message}`);
  }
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
  const sheets = (rows) => [
    ["ready.csv", HEAD, rows.filter((r) => r.list === "ready").map(line)],
    ["check first.csv", ["What to check", ...HEAD], rows.filter((r) => r.list === "check").map((r) => [r.why, ...line(r)])],
    ["already yours.csv", HEAD, rows.filter((r) => r.list === "yours").map(line)],
    ["removed.csv", ["Reason", ...HEAD], rows.filter((r) => r.list === "removed").map((r) => [r.why, ...line(r)])],
    ["not opened.csv", ["Reason", "Clinic", "Website", "City searched"], engine.notOpened().map((s) => [s.why, s.clinic, s.website, s.cities])]
  ];
  let last = "";
  const files = () => {
    const rows = engine.rows(), key = JSON.stringify([rows, engine.notOpened()]);
    if (key !== last && rows.length)
      try {
        for (const [name, head, body] of sheets(rows))
          writeFileSync(join(dir, name), toCsv([head, ...body]));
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
      const form = { niche: clean(b.niche), city: clean(b.city), state: "California", radius: Math.max(0, Math.min(200, Number(b.radius ?? 15) || 0)), pages: String(Math.max(1, Math.min(10, Number(b.pages) || 3))), social: b.social !== false };
      if (!browser)
        return { error: "Google Chrome was not found on this computer." };
      if (!form.niche || !form.city)
        return { error: "Type what to search and a city." };
      const lost = [...new Set(expandSearches(form).map((f) => f.city))].filter((c) => !parseCity(c));
      if (lost.length)
        return { error: `Not found in Southern California: ${lost.join(", ")}. Check the spelling, or type the ZIP code.` };
      if (expandSearches(form).length > 40)
        return { error: "That is more than 40 searches. Use fewer cities at once." };
      try {
        setNever(readFileSync(neverFile, "utf8").split(/\r?\n/));
      } catch {}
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
    forget() {
      engine.known = new Known;
      engine.saved = 0;
      engine.save();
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
    if (p === "/api/csv") {
      const [name, head, body] = sheets(engine.rows()).find((s) => s[0] === `${u.searchParams.get("list")}.csv`) ?? sheets(engine.rows())[0];
      return new Response(toCsv([head, ...body]), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name.replace(".csv", "")}-${new Date().toISOString().slice(0, 10)}.csv"` } });
    }
    if (p === "/api/known" && req.method === "POST" && req.headers.get("x-clinic-finder"))
      try {
        engine.known = new Known(readKnown(await req.arrayBuffer(), decodeURIComponent(req.headers.get("x-name") ?? "").slice(0, 120)));
        engine.saved = 0;
        engine.save();
        log(`leads file loaded: ${engine.known.size} emails`);
        return Response.json({ size: engine.known.size });
      } catch (e) {
        return Response.json({ error: e.message });
      }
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
