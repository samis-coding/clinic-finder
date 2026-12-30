import { writeFileSync } from "node:fs";
import { beforeEach, expect, test } from "bun:test";
import { Engine, READ_AI, READ_LINKS, READ_MAPS, READ_PAGE, READ_PROFILE, T, deps } from "../src/engine.js";
import { Known } from "../src/known.js";
import { doubts, emailFit, primaryListing, setNever, siteFit } from "../src/fit.js";
import { zipPoint } from "../src/place.js";
Object.assign(T, { gap: 1, socialGap: 1, scroll: 1, again: 1 });
const walnut = zipPoint("91789"), creek = { lat: 37.906, lng: -122.065 };

let web, maps, links, ai, freeze, opened, state;
class Fake {
  at = {}; closed = [];
  async start() {} async show() {}
  async open(name, url) { this.at[name] = url; opened.push([name, url]); if (web[url]?.error) throw new Error(web[url].error); }
  async closeTab(n) { this.closed.push(n); }
  async eval(name, x) {
    const url = this.at[name] ?? "";
    if (x === "location.href") return url;
    if (name === "google") { const f = freeze.find((f) => f.times > 0 && url.includes(f.on)); if (f) { f.times--; throw new Error("Runtime.evaluate timed out"); } }
    if (x === READ_MAPS) return { cards: maps(url), height: 1, end: true };
    if (x === READ_LINKS) return links(url).map((href) => ({ href, text: "" }));
    if (x === READ_AI) return ai(url);
    if (x === READ_PROFILE) return { url, title: "", ready: "complete", text: web[url]?.text ?? "" };
    if (x === READ_PAGE) { const p = web[url]; return p ? { url, title: p.title ?? "", ready: "complete", html: p.html ?? p.text, text: p.text } : null; }
  }
}
beforeEach(() => {
  web = {}; maps = () => []; links = () => []; ai = () => []; freeze = []; opened = []; state = [];
  deps.fetch = async (u) => /dns\.google/.test(u) ? Response.json({ Status: 0, Answer: [{ type: 15, data: "1 mx.test." }] }) : /arcgis/.test(u) ? Response.json({ features: state.map((attributes) => ({ attributes })) }) : new Response("", { status: 404 });
});
const site = (host, name, where, extra = "") => { web[`https://${host}/`] = { title: name, text: `${name} family medicine patient appointment ${where} info@${host} ${extra}` }; };
async function run(form = {}, prep = () => {}) {
  const logs = [], b = new Fake, e = new Engine({ browser: b, file: `/tmp/cf-${Math.random()}.json`, log: (m) => logs.push(m) });
  prep(e);
  await e.start({ niche: "primary care", city: "Walnut", state: "California", pages: "10", radius: 15, social: false, ...form });
  return { e, b, logs, row: (h) => e.rows().find((r) => r.site === h) };
}
const pages = () => opened.filter(([n, u]) => n === "google" && u.includes("/search?") && u.includes("primary+care"));

test("a page that freezes once does not cost any of the 10 pages", async () => {
  links = (u) => [`https://a${new URL(u).searchParams.get("start") ?? 0}.com/`];
  freeze = [{ on: "maps/search", times: 1 }, { on: "start=30", times: 2 }];
  const { e, b } = await run();
  expect(new Set(pages().map(([, u]) => u)).size).toBe(10);
  expect(Object.keys(e.sites).length).toBe(10);
  expect(e.skipped).toEqual([]); expect(b.closed).toContain("google");
});
test("a page that never opens is named, and the pages after it are still read", async () => {
  links = (u) => [`https://a${new URL(u).searchParams.get("start") ?? 0}.com/`];
  freeze = [{ on: "start=30", times: 99 }];
  const { e } = await run();
  expect(Object.keys(e.sites).length).toBe(9);
  expect(e.skipped).toEqual(["Google page 4: primary care in Walnut, CA 91789"]);
  expect(e.msg).toContain("Google page 4");
});
test("the ZIP code goes into every search", async () => { links = () => ["https://a.com/"]; await run({ pages: "1" }); expect(pages()[0][1]).toContain("Walnut%2C+CA+91789"); });
test("Facebook waits until all Google searches are finished", async () => {
  links = () => ["https://oak.com/"];
  web["https://oak.com/"] = { title: "Oak Family Medicine", text: "Oak family medicine patient, Walnut, CA 91789", html: 'Oak family medicine, Walnut, CA 91789 <a href="https://www.facebook.com/oakclinic">f</a>' };
  web["https://www.facebook.com/oakclinic"] = { text: "Oak clinic oakclinic@gmail.com" };
  const { row } = await run({ social: true, niche: "primary care, family medicine" });
  const first = opened.findIndex(([n]) => n === "social"), last = opened.findLastIndex(([, u]) => u.includes("start="));
  expect(first).toBeGreaterThan(last);
  expect(row("oak.com")).toMatchObject({ email: "oakclinic@gmail.com", list: "ready" });
});
test("near is ready, far is checked first, Northern California is removed", async () => {
  links = () => ["https://near.com/", "https://far.com/", "https://north.com/", "https://lost.com/"];
  site("near.com", "Near", "18800 Amar Rd, Walnut, CA 91789"); site("far.com", "Far", "Temecula, CA 92591"); site("north.com", "North", "Walnut Creek, CA 94598"); site("lost.com", "Lost Family Medicine", "");
  const { row } = await run({ pages: "1" });
  expect(row("near.com")).toMatchObject({ list: "ready", city: "Walnut", address: "18800 Amar Rd" });
  expect(row("far.com").list).toBe("check"); expect(row("far.com").why).toMatch(/^\d+ miles away$/);
  expect(row("north.com")).toMatchObject({ list: "removed", why: "Outside Southern California" });
  expect(row("lost.com")).toMatchObject({ list: "check", why: "Location not found" });
});
test("a Google Maps card no longer lets a far clinic through", async () => {
  maps = () => [{ name: "Creek Primary Care", category: "Medical clinic", phone: "(925) 555-0100", address: "1 Main St", site: "https://creek.com/", at: creek }];
  site("creek.com", "Creek Primary Care", "");
  expect((await run({ pages: "1" })).row("creek.com").list).toBe("removed");
});
test("the state list supplies a missing address", async () => {
  links = () => ["https://elm.com/"]; site("elm.com", "Elm", "", '<a href="tel:6265550123">');
  state = [{ ManagedCarePlan: "L.A. Care", TelephoneNumber: "6265550123", Address: "9 ELM ST", City: "WALNUT", Zip: "91789" }];
  expect((await run({ pages: "1" })).row("elm.com")).toMatchObject({ list: "ready", medical: "Yes", city: "Walnut", address: "9 Elm St" });
});
const card = (name, phone) => ({ name, category: "Family practice physician", phone, address: "1 St", site: "", at: { lat: walnut.lat, lng: walnut.lng } });
test("an email from Google's AI answer is ready only when a site of that clinic shows it", async () => {
  maps = () => [card("Dr. Jordan Maple", "(626) 555-0111"), card("Dr. Casey Rowan", "(626) 555-0112")];
  ai = (u) => /Maple/.test(u) ? ["drmaple@example-other-doctor.com"] : ["casey.rowan@outlook.com"];
  links = (u) => /Rowan/.test(u) ? ["https://caseyrowan.care/"] : [];
  web["https://caseyrowan.care/"] = { title: "Casey Rowan MD", text: "Casey Rowan MD internal medicine patient (626) 555-0112 Walnut, CA 91789 casey.rowan@outlook.com" };
  const { e } = await run({ pages: "1" }), by = (m) => e.rows().find((r) => r.email === m);
  expect(by("drmaple@example-other-doctor.com")).toMatchObject({ list: "check" }); expect(by("drmaple@example-other-doctor.com").why).toContain("AI answer");
  expect(by("casey.rowan@outlook.com").list).toBe("ready");
});
test("clinics you have are set apart and not looked up again", async () => {
  maps = () => [card("Oak Family Practice", "(626) 555-0101"), card("Pine Family Practice", "(626) 555-0102")];
  links = () => ["https://mine.com/"]; site("mine.com", "Mine", "Walnut, CA 91789");
  const { e, row } = await run({ pages: "1" }, (e) => { e.known = new Known({ emails: ["boss@mine.com"], phones: ["6265550101"] }); });
  expect(row("mine.com").list).toBe("yours");
  const looked = opened.filter(([, u]) => u.includes("email")).map(([, u]) => u).join(" ");
  expect(looked).toContain("Pine"); expect(looked).not.toContain("Oak");
});
test("a website that does not open is tried again and says why", async () => {
  links = () => ["https://gone.com/"]; web["https://gone.com/"] = { error: "net::ERR_NAME_NOT_RESOLVED" };
  const { e } = await run({ pages: "1" });
  expect(e.notOpened()).toEqual([expect.objectContaining({ site: "gone.com", why: "The website address no longer works" })]);
});
test("results, skipped pages and leads survive a restart", async () => {
  links = () => ["https://near.com/"]; site("near.com", "Near", "Walnut, CA 91789");
  const { e } = await run({ pages: "1" }, (e) => { e.known = new Known({ emails: ["a@b.com"] }); });
  await Bun.sleep(30); const again = new Engine({ browser: new Fake, file: e.file });
  expect(again.rows()).toEqual(e.rows()); expect(again.known.size).toBe(1);
});
test("filter", () => {
  const fit = (name, category) => siteFit({ host: "x.com", name, maps: { name, category }, text: "patient appointment" });
  expect(fit("Valley Perinatal Medical Group", "Medical clinic")).toBe("Not primary care");
  expect(primaryListing({ name: "Valley Pain Care Center", category: "Medical clinic" })).toBe(false);
  expect(fit("Cedar Primary Care and Acupuncture", "Medical clinic")).toBe("");
  expect(fit("Pine Pediatrics", "Pediatric clinic")).toBe("Not primary care");
  expect(siteFit({ host: "rowan.care", name: "Rowan MD", text: "internal medicine patient, San Gabriel, CA 91776" })).toBe("");
  expect(doubts({ name: "X" }, { email: "medicalrecords@x.com", source: "Website", type: "Own domain" }, { miles: 1 })).toEqual(["Not a general inbox"]);
});
test("the never-show list", () => {
  setNever(["# note", "Old Job Medical", "sam@web-builder.com", "x"]);
  const s = { host: "a.com", name: "Old Job Medical Group", text: "primary care patient" };
  expect(siteFit(s)).toBe("On your never-show list");
  expect(emailFit("sam@web-builder.com", "a.com")).toBe("On your never-show list");
  setNever([]); expect(siteFit(s)).toBe("");
});
test("a medical practice that never says primary care is checked, not removed", async () => {
  links = () => ["https://valleyhealth.com/", "https://news.com/", "https://acad.com/"];
  web["https://valleyhealth.com/"] = { title: "Valley Health", text: "Valley Health patients welcome, make an appointment. 9646 Garvey Ave, Walnut, CA 91789 info@valleyhealth.com" };
  web["https://news.com/"] = { title: "Being Well", text: "family medicine news for patients info@news.com" };
  web["https://acad.com/"] = { title: "Oak Technical Academy", text: "medical assistant family medicine doctor, Walnut, CA 91789 info@acad.com" };
  const { row } = await run({ pages: "1" });
  expect(row("valleyhealth.com")).toMatchObject({ list: "check", why: "Primary care not confirmed" });
  expect(row("news.com")).toMatchObject({ list: "removed", why: "Not a clinic" });
  expect(row("acad.com").list).toBe("removed");
});
test("the filter never removes a clinic from the leads file", async () => {
  links = () => ["https://mine.com/"]; web["https://mine.com/"] = { title: "Mine Dental", text: "patients Walnut, CA 91789 info@mine.com" };
  expect((await run({ pages: "1" }, (e) => { e.known = new Known({ emails: ["info@mine.com"] }); })).row("mine.com").list).toBe("yours");
  expect((await run({ pages: "1" })).row("mine.com").list).toBe("removed");
});
test("an old http website that Chrome refuses is read directly", async () => {
  links = () => ["http://www.oldclinic.com/"];
  web["http://www.oldclinic.com/"] = { error: "net::ERR_BLOCKED_BY_CLIENT" };
  const before = deps.fetch;
  deps.fetch = async (u, o) => String(u) === "http://www.oldclinic.com/" ? new Response("<title>Old Clinic</title><p>family medicine patient appointment 1 A St, Walnut, CA 91789 info@oldclinic.com</p>", { headers: { "content-type": "text/html" } }) : before(u, o);
  const { row, e } = await run({ pages: "1" });
  expect(row("oldclinic.com")).toMatchObject({ list: "ready", email: "info@oldclinic.com", clinic: "Old Clinic" });
  expect(e.notOpened()).toEqual([]);
});
test("a doctor network, a specialist and a fax inbox are not leads", () => {
  const fit = (host, name, category = "Medical clinic") => siteFit({ host, name, maps: { name, category }, text: "family medicine patient appointment" });
  expect(fit("oakcareipa.com", "Oak Care")).toBe("Doctor network (IPA)");
  expect(fit("oak.com", "Oak Doctors IPA")).toBe("Doctor network (IPA)");
  expect(fit("hillpulmonary.com", "Sam Oak", "Internist")).toBe("Not primary care");
  expect(fit("oak.com", "Center For Digestive Healing", "Internist")).toBe("Not primary care");
  expect(fit("oak.com", "Sam Oak MD", "Internist")).toBe("");
  for (const e of ["fax@oak.org", "optofax@oak.org", "oakproperties@gmail.com"]) expect(emailFit(e, "oak.org")).toBe("Not a contact address");
  expect(emailFit("info@oak.org", "oak.org")).toBe("");
});
test("one clinic cannot fill the list: its 3 best emails are shown", async () => {
  links = () => ["https://many.com/"];
  site("many.com", "Many", "1 A St, Walnut, CA 91789", "anna@many.com ben@many.com carl@many.com dora@many.com");
  const { e } = await run({ pages: "1" }), r = e.rows().filter((x) => x.site === "many.com");
  expect(r.filter((x) => x.list === "ready").length).toBe(3);
  expect(r.find((x) => x.email === "info@many.com").list).toBe("ready");
  expect(r.filter((x) => x.why === "More than 3 emails for this clinic").length).toBe(2);
});
test("the by-name step gives up after 25 clinics in a row bring nothing", async () => {
  maps = () => Array.from({ length: 40 }, (_, i) => ({ name: `Oakname${i} Family Medicine`, at: walnut, category: "Medical clinic", address: "1 A St", phone: `(909) 555-${1000 + i}`, site: "" }));
  const { logs } = await run({ pages: "1", city: "Walnut, Diamond Bar" });
  expect(logs.filter((l) => /Looking up/.test(l)).length).toBe(25);
  expect(logs.some((l) => /by-name step ended early/i.test(l))).toBe(true);
});
test("other services in a title do not remove a primary care clinic, and a pediatric group is removed", () => {
  const fit = (name, title, category = "Medical clinic", host = "oak.org") => siteFit({ host, name, title, maps: { name, category }, text: "patient appointment clinic" });
  expect(fit("Oak Community Health Centers", "Oak Community Health Centers | Primary, Dental & Women's Care")).toBe("");
  expect(fit("Oak Family Medicine", "Oak Family Medicine | Counseling, Eye Care")).toBe("");
  expect(fit("Oak Family Dental", "Family Dentist in Walnut", "Dentist")).toBe("Not primary care");
  expect(fit("Oak Family Health Dentistry", "Oak")).toBe("Not primary care");
  expect(fit("Sam Oak MD", "Walnut Pediatric Group", "Family practice physician", "walnutpediatricgroup.com")).toBe("Not primary care");
  expect(fit("Oak Pediatrics & Family Clinic", "Oak")).toBe("");
  expect(fit("Oak Medical Center Pediatrics - Medicine", "Oak Medical Center")).toBe("");
  expect(fit("Oak Urgent Care", "Oak | Family Practice & Urgent Care", "")).toBe("");
  expect(fit("Oak Urgent Care", "Oak", "Urgent care center")).toBe("Urgent care");
});
test("saved results are judged again by new rules, and opened again only when the page is needed", () => {
  const f = `/tmp/cf-refit-${Math.random()}.json`, base = { status: "done", cities: ["Walnut"], niche: "primary care", emails: [{ email: "a@b.com", type: "Own domain", fit: "" }] };
  const sites = {
    lost: { ...base, host: "lost.org", url: "https://lost.org/", name: "Oak Community Health Centers", title: "Primary, Dental & Women's Care", fit: "Not primary care" },
    kids: { ...base, host: "kids.com", url: "https://kids.com/", name: "Walnut Pediatric Group", maps: { name: "Sam Oak MD", category: "Family practice physician" }, fit: "" },
    cash: { ...base, host: "cash.com", url: "https://cash.com/", name: "Oak Family Medicine", fit: "Cash or membership only" },
    other: { ...base, host: "other.com", url: "https://other.com/", name: "Oak Family Medicine", fit: "A different business" },
    homes: { ...base, host: "homes.com", url: "https://homes.com/", name: "Homes for sale", fit: "Not primary care" },
    seen: { ...base, host: "seen.com", url: "https://seen.com/", name: "Oak Family Medicine", fit: "Not primary care", words: "family medicine patient clinic" },
  };
  writeFileSync(f, JSON.stringify({ sites }));
  const e = new Engine({ browser: new Fake, file: f });
  expect(e.sites.lost.status).toBe("waiting"); expect(e.sites.kids.fit).toBe("Not primary care");
  expect(e.sites.cash).toMatchObject({ fit: "Cash or membership only", status: "done" });
  expect(e.sites.homes.status).toBe("done");
  expect(e.sites.other.fit).toBe("A different business");
  expect(e.sites.seen).toMatchObject({ fit: "", status: "done" });
});
test("without a phone match the Medi-Cal list is checked by street and name together", async () => {
  links = () => ["https://drsamoak.com/", "https://elmcare.com/"];
  site("drsamoak.com", "Dr Sam Oak", "223 N Garfield Ave Ste 202, Monterey Park, CA 91754"); site("elmcare.com", "Elm Internal Medicine", "223 N Garfield Ave Ste 305, Monterey Park, CA 91754");
  const rec = (FirstName, LastName, Address2) => ({ ManagedCarePlan: "SCAN Health Plan", FacilityName: `${FirstName} ${LastName}`, FirstName, LastName, Address: "223 N GARFIELD AVE", Address2, Zip: "917541700", TelephoneNumber: "9495550100" });
  state = [rec("SAM", "OAK", "STE 202"), rec("LI", "WANG", "STE 305"), rec("JO", "OAK", "STE 900")];
  const { row, e } = await run({ pages: "1", city: "Monterey Park" });
  expect(row("drsamoak.com")).toMatchObject({ medical: "Yes", plans: "SCAN Health Plan" });
  expect(row("elmcare.com").medical).toBe("Not found");
  expect(e.sites["drsamoak.com"].plans).toBe("SCAN Health Plan");
});
test("a saved website found by name can be opened again, and old http websites get another try", async () => {
  const f = `/tmp/cf-again-${Math.random()}.json`, base = { cities: ["Walnut"], niche: "primary care", emails: [] };
  writeFileSync(f, JSON.stringify({ sites: {
    "oakhealth.com": { ...base, host: "oakhealth.com", url: "https://oakhealth.com/", name: "Oak Valley Health", title: "Oak Valley Health", verify: true, maps: null, status: "done", fit: "Not primary care", emails: [{ email: "info@oakhealth.com", type: "Own domain", fit: "" }] },
    "elmmed.com": { ...base, host: "elmmed.com", url: "http://elmmed.com/", name: "Elm Medicine", status: "failed", why: "Could not be opened (net::ERR_BLOCKED_BY_CLIENT)" },
  } }));
  site("oakhealth.com", "Oak Valley Health", "1 A St, Walnut, CA 91789");
  web["http://elmmed.com/"] = { title: "Elm Medicine", text: "Elm family medicine patient appointment 2 B St, Walnut, CA 91789 info@elmmed.com" };
  const e = new Engine({ browser: new Fake, file: f });
  expect(e.sites["elmmed.com"].status).toBe("waiting");
  await e.start({ niche: "primary care", city: "Walnut", state: "California", pages: "1", radius: 15, social: false });
  expect(e.sites["oakhealth.com"]).toMatchObject({ status: "done", fit: "" });
  expect(e.rows().find((r) => r.site === "elmmed.com")).toMatchObject({ email: "info@elmmed.com", list: "ready" });
});
