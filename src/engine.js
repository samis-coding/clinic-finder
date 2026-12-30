import { writeFileSync, readFileSync, renameSync } from "fs";
import { buildQuery, cleanHost, contactLinks, emailType, expandSearches, extractEmails, extractPhone, findSocial, isLoginWall, mapsUrl, needsPerson, rankEmails, readMx, searchUrl, siteName, socialEmail, socialLink, socialPages, toSite } from "./core.js";
import { doubts, emailFit, evidence, refit, nothingToGoOn, phoneCodes, unsure, nameWords, namedAfter, primaryListing, sameClinic, siteFit, skipSite } from "./fit.js";
import { Known } from "./known.js";
import { findAddresses, locate, miles, parseCity } from "./place.js";

export const T = { parallel: 4, gap: 3000, socialGap: 4000, socialMax: 40, lookupMax: 25, lookupDry: 25, page: 14000, scroll: 1200, person: 15 * 60000, again: 4000, tries: 3 };
export const deps = { fetch: (u, o) => fetch(u, o) };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Stop extends Error {
}
export const STATE_LIST = "https://services7.arcgis.com/7MUwsS9z05YumJRZ/arcgis/rest/services/Medi_Cal_MC_Provider_Listing/FeatureServer/0/query";
export const tail = (p) => String(p || "").replace(/\D/g, "").slice(-10);
const capital = (t) => String(t ?? "").trim().toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
const plainWhy = (m) => /ERR_NAME_NOT_RESOLVED|Unable to connect|getaddrinfo|ENOTFOUND/i.test(m) ? "The website address no longer works" : /CERT|SSL/i.test(m) ? "The website's security certificate is broken" : /timed? ?out|aborted/i.test(m) ? "The website was too slow" : /ERR_CONNECTION|refused|reset|closed/i.test(m) ? "The website did not answer" : `Could not be opened (${m.slice(0, 60)})`;
export const isBlock = (p) => /^(?:just a moment|attention required|access denied|403 forbidden|security check|are you a robot)/i.test(p.title || "");
export function hiddenEmails(html, host) {
  const RX = /[a-z0-9][a-z0-9._%+-]{0,63}@(?:[a-z0-9-]{1,63}\.){1,4}[a-z]{2,24}/gi, out = new Set;
  for (const m of html.matchAll(/href\s*=\s*["']([^"']{5,400})["']/gi)) {
    if (/^https?:\/\/[^/]*@/.test(m[1]))
      continue;
    for (const e of extractEmails(`<p>${m[1].replace(/^[a-z]+:/i, " ").replace(/%40/g, "@")}</p>`))
      out.add(e);
  }
  for (const m of html.matchAll(RX))
    if (m[0].toLowerCase().endsWith("@" + host))
      for (const e of extractEmails(`<p>${m[0]}</p>`))
        out.add(e);
  return out;
}
export const READ_LINKS = `[...document.querySelectorAll('a[href]')].map(a=>{let href=a.href;if(/^https?:\\/\\/[^/]*google\\.[^/]+\\/(goto|url)\\?/.test(href)&&!/[?&](q|url)=https?(:|%3A)/i.test(href)){const box=a.closest('[data-hveid]');const c=box&&box.querySelector('cite');const t=c&&(c.innerText||'').trim().split('\\n').find(x=>/^https?:\\/\\//.test(x));if(t){const p=t.split(/\\s+\u203A\\s+/);href=p[0].replace(/\\/$/,'')+(p.length>1&&!p.slice(1).some(x=>/\u2026|\\.\\.\\./.test(x))?'/'+p.slice(1).join('/'):'');}}return{href,text:(a.innerText||a.getAttribute('aria-label')||'').slice(0,160)}})`;
export const READ_AI = `(()=>{const h=[...document.querySelectorAll('h1,h2,div,span,strong')].find(e=>e.children.length===0&&/^AI Overview$/i.test((e.innerText||'').trim()));if(!h)return[];let b=h;for(let i=0;i<12&&b.parentElement;i++){b=b.parentElement;if((b.innerText||'').length>400)break}const t=(b.innerText||'')+' '+[...b.querySelectorAll('a[href^="mailto:"]')].map(a=>a.href.slice(7)).join(' ');return[...new Set((t.match(/[a-z0-9][a-z0-9._%+-]{0,63}@(?:[a-z0-9-]{1,63}\\.){1,4}[a-z]{2,24}/gi)||[]).map(e=>e.toLowerCase()))]})()`;
export const READ_MAPS = `(()=>{const f=document.querySelector('[role="feed"]');if(!f)return{none:true,url:location.href,cards:[],height:0};
const cards=[...f.querySelectorAll('a[href*="/maps/place/"]')].map(a=>{const c=a.closest('[jsaction]')?.parentElement&&a.parentElement||a;const t=c.innerText||'';
const site=[...c.querySelectorAll('a[href]')].map(x=>x.href).find(h=>!/\\/maps\\/|google\\.[a-z.]+\\/(?:maps|local|search)/.test(h))||'';
const name=a.getAttribute('aria-label')||'';const phone=(t.match(/(?:\\+1[\\s-]?)?\\(?\\d{3}\\)?[\\s-]\\d{3}-\\d{4}/)||[''])[0];
const line=t.split('\\n').map(s=>s.trim()).find(s=>s.includes('\xB7')&&!/open|close|^\\d\\.\\d/i.test(s))||'';
const g=a.href.match(/!3d(-?[\\d.]+)!4d(-?[\\d.]+)/);return{name,at:g?{lat:+g[1],lng:+g[2]}:null,category:line.split('\xB7')[0].trim(),address:line.split('\xB7').pop().trim(),phone,site,shut:/permanently closed/i.test(t)}}).filter(c=>c.name);
f.scrollTop=f.scrollHeight;return{url:location.href,cards,height:f.scrollHeight,end:/reached the end of the list/i.test(f.innerText)}})()`;
export const READ_PAGE = `({url:location.href,title:document.title,ready:document.readyState,html:document.documentElement.outerHTML.slice(0,3000000),text:(document.body?.innerText||'').slice(0,200000)})`;
export const READ_PROFILE = `({url:location.href,title:document.title,ready:document.readyState,text:[...document.querySelectorAll('meta[property="og:description"],meta[name="description"]')].map(m=>m.content).join(' \\n ')+' \\n '+(document.body?.innerText||'')})`;

const words = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
const streetWord = (a) => String(a ?? "").toUpperCase().replace(/^\d+\s*/, "").split(/[^A-Z0-9]+/).find((w) => w.length > 2 && !/^(?:NORTH|SOUTH|EAST|WEST)$/.test(w));
const suiteOf = (a) => String(a ?? "").match(/(?:\b(?:ste|suite|unit|rm|room)\.?\s*#?|#)\s*([a-z]?-?\d+[a-z]?)\b/i)?.[1].toLowerCase() ?? "";
/** The record belongs to this site: the clinic's name, or the doctor's first and last name, or the last name and the same suite. */
export function sameName(s, a, places) {
  const mine = `${s.name} ${s.title ?? ""} ${s.maps?.name ?? ""} ${s.host.split(".")[0]}`, have = new Set(words(mine)), host = s.host.replace(/[^a-z]/gi, "").toLowerCase();
  const has = (w) => have.has(w) || w.length > 4 && host.includes(w), first = words(a.FirstName)[0], last = words(a.LastName).at(-1);
  if (last) {
    const suite = suiteOf(`${a.Address} ${a.Address2 ?? ""}`);
    return has(last) && (first?.length > 1 && has(first) || !!suite && places.some((p) => p.suite === suite));
  }
  const name = nameWords(a.FacilityName ?? "", s.cities?.[0]);
  return name.length > 0 && name.some((w) => w.length > 3) && name.every(has);
}

export class Engine {
  constructor({ browser, file, log = () => {} }) {
    Object.assign(this, { browser, file, log });
    this.sites = {};
    this.listings = {};
    this.medical = {};
    this.offices = {};
    this.skipped = [];
    this.known = new Known;
    this.running = false;
    this.stopped = false;
    this.collecting = false;
    this.msg = "";
    this.form = null;
    this.run = 0;
    this.mx = new Map;
    try {
      const o = JSON.parse(readFileSync(file, "utf8"));
      this.sites = o.sites ?? {};
      this.listings = o.listings ?? {};
      this.medical = o.medical ?? {};
      this.offices = o.offices ?? {};
      this.skipped = o.skipped ?? [];
      this.known = new Known(o.known);
      this.form = o.form ?? null;
    } catch {}
    for (const s of Object.values(this.sites)) {
      s.status = { checking: "waiting", checkingSocial: "social" }[s.status] ?? s.status;
      refit(s);
    }
  }
  all() {
    return Object.values(this.sites);
  }
  with(status) {
    return this.all().filter((s) => s.status === status);
  }
  say(t) {
    if (t !== this.msg)
      this.log(t);
    this.msg = t;
  }
  save() {
    const now = Date.now();
    if (now - (this.saved ?? 0) < 1500) {
      this.later ??= setTimeout(() => {
        this.later = null;
        this.save();
      }, 1600);
      return;
    }
    this.saved = now;
    try {
      writeFileSync(`${this.file}.tmp`, JSON.stringify({ sites: this.sites, listings: this.listings, medical: this.medical, offices: this.offices, skipped: this.skipped, known: this.known, form: this.form }));
      renameSync(`${this.file}.tmp`, this.file);
    } catch (e) {
      this.log(`save: ${e.message}`);
    }
  }
  check(me) {
    if (this.stopped || me !== this.run)
      throw new Stop;
  }
  async google(url, me) {
    await this.browser.show("google");
    await this.browser.open("google", url, { settle: 700, timeout: 25000 });
    for (let end = Date.now() + T.person, asked = false;; ) {
      this.check(me);
      const at = await this.browser.eval("google", "location.href").catch(() => "");
      if (!needsPerson(at)) {
        if (asked) {
          this.asking = false;
          await sleep(1500);
        }
        return;
      }
      if (!asked) {
        asked = true;
        this.asking = true;
        this.asks = (this.asks ?? 0) + 1;
        await this.browser.show("google");
        this.say("Google is asking you to confirm you are a person. Please do that in the Chrome window that just came up. The search carries on by itself.");
      }
      if (Date.now() > end) {
        this.asking = false;
        throw new Error("Google was waiting for a confirmation, so the search ended early. Press Search to go on.");
      }
      await sleep(1000);
    }
  }
  add(href, where, maps = null) {
    let s = toSite(href);
    const profile = !s && socialLink(href);
    if (profile)
      s = { host: profile.url.replace(/^https:\/\/www\./, "").replace(/\/$/, ""), url: profile.url, social: { [profile.network]: profile.url } };
    if (!s)
      return null;
    const old = this.sites[s.host];
    if (old) {
      if (!old.cities.includes(where.city))
        old.cities.push(where.city);
      if (maps)
        old.maps ??= maps;
      return old;
    }
    const skip = s.social ? "" : skipSite(s.host, maps?.name);
    return this.sites[s.host] = { ...s, cities: [where.city], niche: where.niche, maps, name: maps?.name || s.host, emails: [], fit: skip, status: skip ? "done" : s.social ? "social" : "waiting" };
  }
  /** The words typed into Google. A ZIP code keeps "Walnut" from becoming Walnut Creek. */
  query(f) {
    const p = parseCity(f.city);
    return buildQuery({ niche: f.niche, city: p?.city ?? f.city, state: p?.zip ? `CA ${p.zip}` : f.state });
  }
  centres() {
    const names = new Set(this.form ? expandSearches(this.form).map((f) => f.city) : []);
    return [...names].map(parseCity).filter(Boolean);
  }
  near(l) {
    const radius = Number(this.form?.radius ?? 15), from = this.centres();
    return !l.at || !radius || !from.length || from.some((c) => miles(c, l.at) <= radius);
  }
  /** Runs one step on the Google tab. A page that freezes gets a fresh tab and another try, so it cannot take the search down with it. */
  async steady(label, step, me) {
    for (let n = 1; ; n++) {
      try {
        return { value: await step() };
      } catch (e) {
        if (e instanceof Stop || /confirmation|Chrome was closed|Allow in Chrome/.test(e.message))
          throw e;
        this.log(`${label}, try ${n} of ${T.tries}: ${e.message}`);
        await this.browser.closeTab("google").catch(() => {});
        if (n >= T.tries)
          return { failed: e.message };
        await sleep(T.again * n);
        this.check(me);
      }
    }
  }
  async mapsStep(f, me) {
    const q = this.query(f), where = { niche: f.niche, city: f.city };
    await this.google(mapsUrl(q), me);
    for (let n = 0, still = 0, last = -1; n < 60 && still < 7; n++) {
      this.check(me);
      const r = await this.browser.eval("google", READ_MAPS);
      for (const c of r.cards) {
        if (c.shut)
          continue;
        const card = { name: c.name, category: c.category, phone: tail(c.phone), address: c.address, at: c.at ?? null };
        const site = c.site && this.add(c.site, where, card);
        const l = this.listings[card.phone || c.name] ??= { ...card, city: f.city, site: "" };
        if (site)
          l.site ||= site.host;
      }
      if (r.end)
        break;
      still = r.height === last ? still + 1 : 0;
      last = r.height;
      await sleep(T.scroll);
    }
  }
  async pageStep(f, p, me) {
    await this.google(searchUrl(this.query(f), p, f.state), me);
    const links = await this.browser.eval("google", READ_LINKS);
    return links.filter((l) => this.add(l.href, { niche: f.niche, city: f.city })).length;
  }
  async collect(form, me) {
    const all = expandSearches(form), missed = [];
    this.skipped = [];
    const run = async (j, head) => {
      const label = j.page < 0 ? `Google Maps: ${this.query(j.f)}` : `Google page ${j.page + 1}: ${this.query(j.f)}`;
      this.say(`${head}${label}`);
      const r = await this.steady(label, () => j.page < 0 ? this.mapsStep(j.f, me) : this.pageStep(j.f, j.page, me), me);
      this.save();
      return { ...r, label };
    };
    for (const [i, f] of all.entries()) {
      const head = all.length > 1 ? `Search ${i + 1} of ${all.length}. ` : "";
      for (let page = -1; page < (Number(form.pages) || 3); page++) {
        this.check(me);
        const r = await run({ f, page }, head);
        if (r.failed)
          missed.push({ f, page });
        await sleep(T.gap);
        if (!r.failed && page >= 0 && !r.value)
          break;
      }
    }
    for (const [i, j] of missed.entries()) {
      this.check(me);
      const r = await run(j, `Trying a skipped page again, ${i + 1} of ${missed.length}. `);
      if (r.failed)
        this.skipped.push(r.label);
      await sleep(T.gap);
    }
  }
  async lookups(form, me) {
    const cities = new Set(expandSearches(form).map((f) => f.city));
    const got = (l) => {
      const s = this.sites[l.site];
      return s && (s.emails.length || s.fit);
    };
    const todo = Object.values(this.listings).filter((l) => cities.has(l.city) && !l.tried && primaryListing(l) && !got(l) && this.near(l) && !this.known.has({ host: l.site, phones: [tail(l.phone)] })).slice(0, T.lookupMax * cities.size);
    let dry = 0;
    for (const [i, l] of todo.entries()) {
      this.check(me);
      if (dry >= T.lookupDry) {
        this.log(`The by-name step ended early: ${dry} clinics in a row brought nothing new.`);
        break;
      }
      const before = Object.keys(this.sites).length;
      dry++;
      this.say(`Looking up clinics without an email, ${i + 1} of ${todo.length}: ${l.name}`);
      try {
        await this.google(searchUrl(`${l.name} ${l.city} CA email`, 0, "California"), me);
        l.tried = true;
        const words = nameWords(l.name, l.city), links = await this.browser.eval("google", READ_LINKS);
        const fits = links.filter((x) => {
          const t = `${x.text} ${x.href}`.toLowerCase();
          return words.some((w) => t.includes(w));
        });
        let n = 0;
        for (const x of fits) {
          const host = toSite(x.href)?.host ?? socialLink(x.href)?.url.replace(/^https:\/\/www\./, "").replace(/\/$/, "");
          if (!host || this.sites[host])
            continue;
          const s = this.add(x.href, { niche: "name search", city: l.city }, l);
          if (s) {
            s.verify = true;
            if (++n >= 3)
              break;
          }
        }
        await this.aiEmails(l, words, me);
        if (Object.keys(this.sites).length > before)
          dry = 0;
        this.log(`lookup ${l.name}: ${links.length} links, ${fits.length} match the name, ${Object.keys(this.sites).length - before} new websites`);
      } catch (e) {
        if (e instanceof Stop || /confirmation/.test(e.message))
          throw e;
        this.log(`lookup ${l.name}: ${e.message}`);
        if (/timed out/.test(e.message))
          await this.browser.closeTab("google").catch(() => {});
      }
      this.save();
      await sleep(T.gap);
    }
  }
  async aiEmails(l, words, me) {
    let found = [];
    try {
      found = await this.browser.eval("google", READ_AI);
    } catch {
      return;
    }
    const site = l.site && this.sites[l.site];
    if (site && site.emails.some((e) => !e.fit))
      return;
    const own = (l.site || "").replace(/^www\./, "");
    const keep = (found || []).filter((e) => {
      const [loc, dom] = e.split("@");
      return own && (dom === own || own.endsWith("." + dom) || dom.endsWith("." + own)) || words.some((w) => w.length > 3 && (loc.includes(w) || dom.includes(w)));
    });
    if (!keep.length)
      return;
    this.check(me);
    const key = site ? site.host : `google-ai/${l.name}`;
    const s = site || (this.sites[key] = { host: key, url: searchUrl(`${l.name} ${l.city} CA email`, 0, "California"), cities: [l.city], niche: "name search", maps: l, name: l.name, emails: [], fit: "", status: "done" });
    const got = await this.validate(keep.filter((e) => !s.emails.some((x) => x.email === e)), s.host, () => ({ page: s.url, source: "Google AI overview - check" }));
    s.emails.push(...got);
    if (got.length)
      this.log(`AI overview email for ${l.name}: ${got.map((g) => g.email).join(", ")}`);
  }
  async tab(name, url, me) {
    await this.browser.open(name, url, { settle: 700, timeout: T.page });
    this.check(me);
    const p = await this.browser.eval(name, READ_PAGE);
    return p && /^https?:/.test(p.url) ? p : null;
  }
  async plain(url) {
    const r = await deps.fetch(url, { signal: AbortSignal.timeout(1e4), headers: { "user-agent": "Mozilla/5.0 (compatible; ClinicFinder/5.0)" } });
    if (!r.ok || !/html|text\/plain/i.test(r.headers.get("content-type") || "text/html")) {
      await r.body?.cancel().catch(() => {});
      return null;
    }
    const html = (await r.text()).slice(0, 3000000);
    return { url: r.url || url, html, title: (html.match(/<title[^>]*>([^<]{0,200})/i)?.[1] ?? "").trim(), text: html.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<[^<>]*>/g, " ") };
  }
  async checkSite(s, lane, me) {
    const found = new Map, seen = new Set;
    let text = "", opened = 0;
    const visit = async (url, get) => {
      if (seen.has(url))
        return null;
      seen.add(url);
      const p = await get(url).catch((e) => {
        if (e instanceof Stop)
          throw e;
        s.why = plainWhy(e.message);
        return null;
      });
      if (!p)
        return null;
      if (isBlock(p)) {
        s.blocked = true;
        s.why = "The website blocks automatic visits";
        return null;
      }
      seen.add(p.url);
      opened++;
      text += `
${p.text}
${(p.html.match(/tel:[^"'>]{7,24}/gi) ?? []).join(" ")}`;
      s.phone ||= extractPhone(p.html);
      s.social = { ...findSocial(p.html), ...s.social };
      for (const e of [...extractEmails(p.html), ...hiddenEmails(p.html, s.host)])
        if (!found.has(e))
          found.set(e, p.url);
      return p;
    };
    // Chrome can refuse websites that are still on http. Their public page is then read without Chrome.
    const real = (u) => this.tab(lane, u, me).catch((e) => {
      if (/BLOCKED_BY_CLIENT/.test(e.message) && u.startsWith("http:"))
        return this.plain(u);
      throw e;
    }), quick = (u) => this.plain(u);
    const root = new URL("/", s.url).href;
    const home = await visit(root, real) ?? (s.blocked ? null : await visit(s.url, real));
    if (home) {
      const n = siteName(home.html, s.host);
      s.title = home.title;
      if (!s.maps)
        s.name = n;
      const moved = cleanHost(new URL(home.url).hostname);
      if (moved !== s.host) {
        const skip = skipSite(moved);
        if (skip) {
          s.fit = skip;
          s.status = "done";
          return;
        }
      }
      const links = contactLinks(home.html, home.url);
      for (const l of links) {
        this.check(me);
        if (!await visit(l, quick) && found.size === 0 && !s.blocked) {
          seen.delete(l);
          if (/contact|about|staff|team/i.test(l) && home.html.includes(new URL(l).pathname))
            await visit(l, real);
        }
      }
      if (!found.size)
        await visit(s.url, real);
      if (!found.size && links[0]) {
        seen.delete(links[0]);
        await visit(links[0], real);
      }
    }
    if (s.verify && s.maps && opened && !(sameClinic(text, s.maps, s.cities[0]) && namedAfter(s.host, s.maps.name, s.cities[0]))) {
      s.maps = null;
      s.name = home ? siteName(home.html, s.host) : s.host;
    }
    s.addresses = findAddresses(text);
    s.codes = phoneCodes(text);
    if (opened)
      s.why = "";
    s.words = evidence(text);
    s.fit = siteFit({ ...s, text });
    s.unsure = !s.fit && unsure({ ...s, text });
    s.emails = await this.validate(rankEmails(found.keys(), s.host), s.host, (e) => ({ page: found.get(e), source: "Website" }));
    const useful = s.emails.some((e) => !e.fit);
    s.status = !s.fit && !useful && this.form.social && Object.keys(s.social ?? {}).length ? "social" : opened || s.blocked || s.retried ? opened ? "done" : "failed" : (s.retried = true, "waiting");
  }
  async validate(list, host, extra) {
    const out = [];
    for (const email of list) {
      const d = email.split("@")[1];
      if (!this.mx.has(d))
        this.mx.set(d, deps.fetch(`https://dns.google/resolve?type=MX&name=${encodeURIComponent(d)}`, { signal: AbortSignal.timeout(8000) }).then((r) => r.ok ? r.json() : null).then((j) => j ? readMx(j) : null).catch(() => null));
      if (await this.mx.get(d) === false)
        continue;
      out.push({ email, type: emailType(email, host), fit: emailFit(email, host), ...extra(email) });
    }
    return out;
  }
  async checkSocial(s, me) {
    const own = !toSite(s.url);
    for (const [network, url] of Object.entries(s.social ?? {})) {
      if (this.soc.off.has(network))
        continue;
      for (const pageUrl of socialPages(network, url)) {
        this.check(me);
        let p = null;
        try {
          await this.browser.open("social", pageUrl, { settle: 1500, timeout: T.page });
          for (let i = 0;i < 5; i++) {
            p = await this.browser.eval("social", READ_PROFILE);
            if (isLoginWall(p.url) || socialEmail(p.text, s.host))
              break;
            await sleep(1000);
          }
        } catch (e) {
          this.log(`${pageUrl}: ${e.message}`);
          if (/timed out/.test(e.message))
            await this.browser.closeTab("social").catch(() => {});
        }
        if (p && isLoginWall(p.url)) {
          const n = this.soc.walls[network] = (this.soc.walls[network] ?? 0) + 1;
          if (n >= 3)
            this.soc.off.add(network);
          await sleep(T.socialGap);
          break;
        }
        if (p) {
          this.soc.walls[network] = 0;
          this.soc.read = (this.soc.read ?? 0) + 1;
          const name = p.title.replace(/^\(\d+\+?\)\s*/, "").split(/\s*[|(\u2022]\s*/)[0].trim();
          if (own && !s.maps && name && !/^(facebook|instagram|log ?in)/i.test(name))
            s.name = name;
          const e = socialEmail(p.text, s.host);
          if (own)
            s.addresses = findAddresses(p.text);
          if (own)
            s.fit = s.verify && s.maps && !sameClinic(p.text, s.maps, s.cities[0]) ? "A different business" : siteFit({ ...s, social: { own: true }, title: p.title, text: p.text });
          if (e)
            s.emails = [...await this.validate([e], s.host, () => ({ page: pageUrl, source: network })), ...s.emails];
        }
        await sleep(T.socialGap);
        if (s.emails.some((e) => !e.fit))
          return;
      }
    }
  }
  async markMedical() {
    const phones = [...new Set(this.all().filter((s) => s.emails.length && !s.fit).flatMap((s) => [tail(s.phone), tail(s.maps?.phone)]))].filter((p) => p.length === 10 && !(p in this.medical));
    for (let i = 0;i < phones.length; i += 20) {
      const part = phones.slice(i, i + 20), forms = part.flatMap((p) => [p, `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6)}`, `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`, `(${p.slice(0, 3)})${p.slice(3, 6)}-${p.slice(6)}`]);
      const q = new URLSearchParams({ where: `TelephoneNumber IN (${forms.map((f) => `'${f}'`).join(",")})`, outFields: "ManagedCarePlan,TelephoneNumber,Address,City,Zip", returnDistinctValues: "true", returnGeometry: "false", f: "json" });
      try {
        const j = await deps.fetch(`${STATE_LIST}?${q}`, { signal: AbortSignal.timeout(40000) }).then((r) => r.json());
        if (j.error)
          throw new Error(j.error.message);
        for (const p of part)
          this.medical[p] = "";
        for (const { attributes: a } of j.features ?? []) {
          const p = tail(a.TelephoneNumber), plan = (a.ManagedCarePlan ?? "").trim();
          if (part.includes(p) && a.Zip) {
            const list = this.offices[p] ??= [], zip = String(a.Zip).slice(0, 5);
            if (!list.some((x) => x.zip === zip))
              list.push({ zip, city: capital(a.City), address: capital(a.Address) });
          }
          if (p in this.medical && plan && !this.medical[p].includes(plan))
            this.medical[p] += (this.medical[p] ? "; " : "") + plan;
        }
      } catch (e) {
        this.log(`Medi-Cal list: ${e.message}`);
        this.medicalFailed = true;
      }
    }
    await this.markByAddress();
  }
  /** Many doctors share a building, so the street only counts together with the name. */
  async markByAddress() {
    for (const s of this.all()) {
      if (s.plans !== undefined || !s.emails.length || s.fit || [tail(s.phone), tail(s.maps?.phone)].some((p) => this.medical[p]))
        continue;
      const places = (s.addresses ?? []).slice(0, 3).map((a) => ({ zip: a.zip, no: a.address?.match(/^\d+/)?.[0], street: streetWord(a.address), suite: suiteOf(a.address) })).filter((a) => /^\d{5}$/.test(a.zip) && a.no && a.street);
      if (!places.length)
        continue;
      const q = new URLSearchParams({ where: places.map((a) => `(Zip LIKE '${a.zip}%' AND UPPER(Address) LIKE '${a.no} %${a.street}%')`).join(" OR "), outFields: "ManagedCarePlan,FacilityName,FirstName,LastName,Address,Address2", returnDistinctValues: "true", returnGeometry: "false", f: "json" });
      try {
        const j = await deps.fetch(`${STATE_LIST}?${q}`, { signal: AbortSignal.timeout(40000) }).then((r) => r.json());
        if (j.error)
          throw new Error(j.error.message);
        const plans = new Set;
        for (const { attributes: a } of j.features ?? [])
          if (a.ManagedCarePlan && sameName(s, a, places))
            plans.add(a.ManagedCarePlan.trim());
        s.plans = [...plans].join("; ");
      } catch (e) {
        this.log(`Medi-Cal list, ${s.host}: ${e.message}`);
        this.medicalFailed = true;
      }
    }
  }
  async start(form) {
    if (this.running)
      return;
    this.running = true;
    this.stopped = false;
    this.collecting = !!form;
    this.medicalFailed = false;
    this.asking = false;
    const me = ++this.run, t0 = Date.now();
    let problem = "";
    if (form)
      this.form = form;
    this.soc = { used: 0, walls: {}, off: new Set, read: 0 };
    const max = T.socialMax * Math.max(1, new Set(expandSearches(this.form).map((f) => f.city)).size);
    const sitesWork = () => {
      const worker = async (lane) => {
        while (!this.stopped && me === this.run) {
          const s = this.with("waiting")[0];
          if (!s) {
            if (!this.collecting)
              return;
            await sleep(200);
            continue;
          }
          s.status = "checking";
          try {
            await this.checkSite(s, lane, me);
          } catch (e) {
            if (e instanceof Stop)
              s.status = "waiting";
            else {
              s.status = "failed";
              s.why = plainWhy(e.message);
              this.log(`${s.host}: ${e.message}`);
            }
          }
          this.save();
        }
      };
      return Promise.all(Array.from({ length: T.parallel }, (_, i) => worker(`site${i}`)));
    };
    // Facebook and Instagram are heavy pages. They get the browser to themselves, after Google.
    const socialWork = async () => {
      const todo = this.with("social");
      for (const [i, s] of todo.entries()) {
        this.check(me);
        if (!this.form.social || this.soc.used >= max || Object.keys(s.social ?? {}).every((n) => this.soc.off.has(n))) {
          s.status = "done";
          continue;
        }
        this.soc.used++;
        this.say(`Checking Facebook and Instagram, ${i + 1} of ${todo.length}: ${s.name}`);
        s.status = "checkingSocial";
        try {
          await this.checkSocial(s, me);
          s.status = "done";
        } catch (e) {
          s.status = e instanceof Stop ? "social" : "done";
          if (e instanceof Stop)
            throw e;
        }
        this.save();
      }
    };
    try {
      await this.browser.start();
    } catch (e) {
      this.running = false;
      this.collecting = false;
      this.asking = false;
      this.say(e.message);
      return;
    }
    if (this.stopped) {
      this.running = false;
      this.say("Stopped.");
      return;
    }
    const guard = (e) => {
      if (!(e instanceof Stop)) {
        problem = e.message;
        this.log(`problem: ${e.message}`);
      }
    };
    try {
      const search = form ? this.collect(form, me).catch(guard).finally(() => {
        this.collecting = false;
        if (!this.stopped)
          this.say("Opening the websites and collecting emails\u2026");
      }) : null;
      await Promise.all([search, sitesWork()]);
      if (!this.stopped && !problem) {
        await socialWork().catch(guard);
        this.collecting = true;
        await Promise.all([this.lookups(this.form, me).catch(guard).finally(() => {
          this.collecting = false;
        }), sitesWork()]);
      }
      if (!this.stopped && !problem) {
        const again = this.with("failed").filter((s) => !s.late && !s.blocked);
        for (const s of again)
          Object.assign(s, { status: "waiting", late: true });
        if (again.length) {
          this.say(`Trying ${again.length} websites that did not open again\u2026`);
          await sitesWork();
        }
        await socialWork().catch(guard);
      }
      this.say("Checking the state Medi-Cal list\u2026");
      await this.markMedical();
    } catch (e) {
      guard(e);
    }
    if (me !== this.run)
      return;
    this.running = false;
    this.asking = false;
    this.saved = 0;
    this.save();
    const good = this.rows().filter((r) => r.list === "ready"), mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
    const notes = [...this.soc.off].map((n) => ` ${n} asked to log in, so most of it was skipped.`).join("") + (this.skipped.length ? ` ${this.skipped.length} Google pages could not be read: ${this.skipped.slice(0, 5).join("; ")}.` : "") + (this.medicalFailed ? " The Medi-Cal list could not be read." : "");
    this.say(this.stopped ? "Stopped. Everything found so far is kept." : problem || `Finished in ${mins} min. ${new Set(good.map((r) => r.site)).size} clinics ready to use.${notes}`);
    for (const n of ["google", "social", ...Array.from({ length: T.parallel }, (_, i) => `site${i}`)])
      this.browser.closeTab(n).catch(() => {});
  }
  stop() {
    this.stopped = true;
    if (this.running)
      this.say("Stopping\u2026");
  }
  clear() {
    this.run++;
    this.running = false;
    this.collecting = false;
    this.stopped = true;
    this.sites = {};
    this.listings = {};
    this.skipped = [];
    this.msg = "";
    this.saved = 0;
    this.save();
  }
  /** An AI answer counts only when a website of the same clinic shows the same email. */
  confirmed(email, s) {
    const phones = [tail(s.phone), tail(s.maps?.phone)].filter(Boolean);
    return this.all().some((o) => o !== s && o.emails.some((e) => e.email === email && e.source === "Website") && ([tail(o.phone), tail(o.maps?.phone)].some((p) => p && phones.includes(p)) || (o.addresses ?? []).some((a) => {
      const w = locate({ addresses: [a] }, s.maps?.at ? [s.maps.at] : (s.cities ?? []).map(parseCity).filter(Boolean));
      return w.miles !== null && w.miles < 5;
    }) && nameWords(s.name, s.cities?.[0]).some((w) => w.length > 3 && `${o.name} ${o.host}`.toLowerCase().includes(w))));
  }
  rows() {
    const out = [], from = this.centres(), radius = Number(this.form?.radius ?? 15), rank = { ready: 0, check: 1, yours: 2, removed: 3 };
    for (const s of this.all()) {
      if (!s.emails.length)
        continue;
      const phones = [tail(s.phone), tail(s.maps?.phone)], offices = phones.flatMap((p) => this.offices[p] ?? []);
      const mine = [...from, ...s.cities.map(parseCity).filter(Boolean)], where = locate(s, mine, offices);
      const plans = phones.map((p) => this.medical[p]).find(Boolean) || s.plans || "", looked = s.plans !== undefined || phones.some((p) => p in this.medical);
      for (const e of s.emails) {
        let fit = s.fit || e.fit, list = "removed", why = fit;
        if (!fit && !where.socal)
          fit = why = "Outside Southern California";
        if (!fit && nothingToGoOn(s, where, !!plans))
          fit = why = "Not a clinic";
        // A clinic in the leads file was chosen by a person, so the filter does not overrule it.
        if (s.fit && !e.fit && this.known.has({ email: e.email, host: s.host, phones }))
          fit = "";
        if (!fit) {
          const d = doubts(s, e, where, { radius, confirmed: /AI overview/i.test(e.source) && this.confirmed(e.email, s) });
          why = d.join("; ");
          list = this.known.has({ email: e.email, host: s.host, phones }) ? "yours" : d.length ? "check" : "ready";
        }
        out.push({ site: s.host, clinic: s.name, email: e.email, list, why, city: where.city, address: where.address, miles: where.miles === null ? "" : Math.round(where.miles * 10) / 10, cities: s.cities.join("; "), medical: plans ? "Yes" : looked ? "Not found" : "Not checked", plans, website: s.url, kind: s.maps?.category || "", social: s.social?.Facebook || s.social?.Instagram || "", source: e.source, type: e.type, page: e.page, fit, niche: s.niche });
      }
    }
    out.sort((a, b) => rank[a.list] - rank[b.list] || (b.medical === "Yes") - (a.medical === "Yes") || String(a.clinic).localeCompare(String(b.clinic)));
    // One line per email. A clinic already in the leads file is never shown as new because of a second website.
    const yours = new Set(out.filter((r) => r.list === "yours").map((r) => r.email)), used = new Set;
    const lines = out.filter((r) => !(yours.has(r.email) && r.list !== "yours") && !used.has(r.email) && used.add(r.email)), shown = {};
    for (const r of lines)
      if ((r.list === "ready" || r.list === "check") && (shown[r.site] = (shown[r.site] ?? 0) + 1) > 3)
        r.list = "removed", r.fit = r.why = "More than 3 emails for this clinic";
    return lines;
  }
  notOpened() {
    return this.with("failed").map((s) => ({ site: s.host, clinic: s.name, website: s.url, cities: s.cities.join("; "), why: s.why || "Could not be opened" }));
  }
  status() {
    const a = this.all(), rows = this.rows(), n = (k) => rows.filter((r) => r.list === k), c = (k) => new Set(n(k).map((r) => r.site)).size;
    return {
      running: this.running,
      asking: !!this.asking,
      msg: this.msg,
      form: this.form,
      sites: a.length,
      checked: a.filter((s) => ["done", "failed"].includes(s.status)).length,
      clinics: c("ready"),
      check: c("check"),
      yours: c("yours"),
      emails: n("ready").length,
      hidden: n("removed").length,
      skipped: this.skipped,
      known: { name: this.known.name, size: this.known.size },
      detail: { listings: Object.keys(this.listings).length, blocked: a.filter((s) => s.blocked).length, failed: this.with("failed").length, social: this.soc?.read ?? 0, socialOff: [...this.soc?.off ?? []], asks: this.asks ?? 0 }
    };
  }
}
