import { existsSync, readFileSync } from "fs";
import { join } from "path";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const E = process.env;
export const PLACES = [
  ["Google", "Chrome", "Application", "chrome.exe"],
  ["Microsoft", "Edge", "Application", "msedge.exe"]
].flatMap((p) => [E["ProgramFiles(x86)"], E.ProgramFiles, E.LOCALAPPDATA].filter(Boolean).map((b) => join(b, ...p)));
export const findBrowser = () => PLACES.find((p) => existsSync(p)) ?? null;
export const CHROME_DIR = join(E.LOCALAPPDATA ?? "", "Google", "Chrome", "User Data");
export const HOW = 'In your own Chrome, open  chrome://inspect/#remote-debugging  and tick "Allow remote debugging for this browser instance". Then press Search again.';

export class Browser {
  constructor({ dir = CHROME_DIR, log = () => {}, onWait = () => {} } = {}) {
    Object.assign(this, { dir, log, onWait });
    this.next = 0;
    this.waiting = new Map;
    this.tabs = new Map;
  }
  start() {
    return this.starting ??= this.#start().catch((e) => {
      this.starting = null;
      throw e;
    });
  }
  async#start() {
    let info = "";
    try {
      info = readFileSync(join(this.dir, "DevToolsActivePort"), "utf8");
    } catch {}
    const [port, path] = info.trim().split(`
`).map((x) => x.trim());
    if (!port || !path)
      throw new Error(HOW);
    this.onWait("Chrome is asking whether Clinic Finder may use it. Please click Allow in Chrome.");
    const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
    await new Promise((ok, no) => {
      const t = setTimeout(() => {
        no(new Error("Nobody clicked Allow in Chrome. Press Search to try again."));
        try {
          ws.close();
        } catch {}
      }, 180000);
      ws.onopen = () => {
        clearTimeout(t);
        ok();
      };
      ws.onerror = () => {
        clearTimeout(t);
        no(new Error(`Could not connect to your Chrome. ${HOW}`));
      };
    }).finally(() => this.onWait(""));
    this.ws = ws;
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.method === "Page.javascriptDialogOpening") {
        this.#send("Page.handleJavaScriptDialog", { accept: false }, m.sessionId).catch(() => {});
        return;
      }
      if (m.method === "Target.detachedFromTarget") {
        for (const [n, t] of this.tabs)
          if (t.sessionId === m.params.sessionId)
            this.tabs.delete(n);
        return;
      }
      const w = this.waiting.get(m.id);
      if (!w)
        return;
      this.waiting.delete(m.id);
      clearTimeout(w.timer);
      if (m.error)
        w.no(new Error(m.error.message));
      else
        w.ok(m.result);
    };
    ws.onclose = () => {
      for (const w of this.waiting.values()) {
        clearTimeout(w.timer);
        w.no(new Error("Chrome was closed"));
      }
      this.waiting.clear();
      this.tabs.clear();
      this.starting = null;
      this.log("disconnected from Chrome");
    };
    this.log(`connected to your Chrome: ${(await this.#send("Browser.getVersion")).product}`);
  }
  #send(method, params = {}, sessionId, ms = 20000) {
    return new Promise((ok, no) => {
      const id = ++this.next;
      this.waiting.set(id, { ok, no, timer: setTimeout(() => {
        this.waiting.delete(id);
        no(new Error(`${method} timed out`));
      }, ms) });
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  async#tab(name) {
    await this.start();
    if (!this.tabs.has(name)) {
      const { targetId } = await this.#send("Target.createTarget", name === "google" ? { url: "about:blank", background: false } : { url: "about:blank", background: true });
      const { sessionId } = await this.#send("Target.attachToTarget", { targetId, flatten: true });
      await this.#send("Page.enable", {}, sessionId);
      await this.#send("Emulation.setFocusEmulationEnabled", { enabled: true }, sessionId).catch(() => {});
      this.tabs.set(name, { targetId, sessionId });
    }
    return this.tabs.get(name);
  }
  async eval(name, expression, ms = 1e4) {
    const { sessionId } = await this.#tab(name);
    const r = await this.#send("Runtime.evaluate", { returnByValue: true, awaitPromise: true, expression }, sessionId, ms);
    if (r.exceptionDetails)
      throw new Error(r.exceptionDetails.text);
    return r.result?.value ?? null;
  }
  async read(name) {
    const { sessionId } = await this.#tab(name);
    const r = await this.#send("Runtime.evaluate", { returnByValue: true, expression: "({url:location.href,ready:document.readyState,html:document.documentElement.outerHTML.slice(0,3000000)})" }, sessionId, 1e4);
    return r.result?.value ?? null;
  }
  async open(name, url, { settle = 1200, timeout = 20000, enough = null } = {}) {
    const { sessionId } = await this.#tab(name);
    const nav = await this.#send("Page.navigate", { url }, sessionId, timeout);
    if (nav.errorText)
      throw new Error(nav.errorText);
    for (const end = Date.now() + timeout;Date.now() < end; ) {
      await sleep(250);
      const page = await this.read(name).catch(() => null);
      if (page && enough && page.url !== "about:blank" && page.ready !== "loading" && enough(page.html))
        return page;
      if (page?.ready === "complete" && page.url !== "about:blank")
        break;
    }
    await sleep(settle);
    return this.read(name);
  }
  async show(name) {
    const t = await this.#tab(name);
    await this.#send("Target.activateTarget", { targetId: t.targetId }).catch(() => {});
    await this.#send("Page.bringToFront", {}, t.sessionId).catch(() => {});
  }
  async closeTab(name) {
    const t = this.tabs.get(name);
    this.tabs.delete(name);
    if (t)
      await this.#send("Target.closeTarget", { targetId: t.targetId }).catch(() => {});
  }
  async stop() {
    await Promise.all([...this.tabs.keys()].map((n) => this.closeTab(n))).catch(() => {});
    try {
      this.ws?.close();
    } catch {}
  }
}
