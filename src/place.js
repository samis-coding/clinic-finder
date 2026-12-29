/** Where a clinic is, and how far that is from the cities being searched. */
import ZIPS from "./zips.json" with { type: "json" };
// zip -> [lat, lng, city, inSoCal, ordinary (not a PO box), other city names]

export function miles(a, b) {
  const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}
export const zipPoint = (zip) => {
  const z = ZIPS[zip];
  return z ? { lat: z[0], lng: z[1], city: z[2], socal: !!z[3], zip } : null;
};

const byCity = new Map;
for (const [zip, z] of Object.entries(ZIPS))
  if (z[3])
    for (const [i, name] of [z[2], ...z[5]].entries()) {
      const k = name.toLowerCase(), e = byCity.get(k) ?? byCity.set(k, { main: [], other: [] }).get(k);
      (i ? e.other : e.main).push(zip);
    }
const middle = (zips) => {
  const p = zips.map(zipPoint);
  return { lat: p.reduce((s, x) => s + x.lat, 0) / p.length, lng: p.reduce((s, x) => s + x.lng, 0) / p.length };
};

/** "Walnut", "Walnut 91789", "Walnut, CA" or "91789" -> the place and the words to type into Google. Null when it is not in Southern California. */
const places = new Map;
export function parseCity(text) {
  const key = String(text ?? "").trim().toLowerCase();
  if (places.has(key))
    return places.get(key);
  const zip = key.match(/\b9\d{4}\b/)?.[0], name = key.replace(/\b9\d{4}\b/, "").replace(/[,\s]+(?:ca|california)\b\.?/g, "").replace(/[,\s]+$/, "").trim();
  let out = null;
  if (zip) {
    const p = zipPoint(zip);
    if (p?.socal)
      out = { city: name ? title(name) : p.city, zip, lat: p.lat, lng: p.lng };
  } else {
    const e = byCity.get(name), zips = e && (e.main.length ? e.main : e.other);
    if (zips) {
      const home = zips.filter((z) => ZIPS[z][4]), use = home.length ? home : zips, mid = middle(use);
      // One ZIP code pins down a small city. A big one has many, and naming one would hide the rest.
      const near = [...use].sort((a, b) => miles(mid, zipPoint(a)) - miles(mid, zipPoint(b)))[0];
      out = { city: title(name), zip: use.length <= 4 ? near : "", ...mid };
    }
  }
  places.set(key, out);
  return out;
}
const title = (s) => s.replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase());

/** Every California address on a page: the ZIP code always, the street and city when they are written next to it. */
export function findAddresses(text) {
  const out = new Map;
  for (const m of String(text ?? "").matchAll(/([^\n]{0,110}(?:\n[^\n]{0,60}){0,2}?)[,\s]+(?:CA|Calif\.?|California)[.,\s]{1,4}(9\d{4})(?!\d)/gi)) {
    const zip = m[2];
    if (!ZIPS[zip])
      continue;
    const before = m[1].replace(/\s+/g, " ").trim();
    const street = [...before.matchAll(/\b\d{1,6}\s+(?:[NSEW]\.?\s+)?[A-Za-z0-9.'-]+(?:\s+[A-Za-z0-9.'#-]+){0,7}/g)].pop()?.[0] ?? "";
    const names = [ZIPS[zip][2], ...ZIPS[zip][5]], city = names.find((n) => before.toLowerCase().endsWith(n.toLowerCase())) ?? ZIPS[zip][2];
    const address = street.replace(new RegExp(`[,\\s]*${city.replace(/[^a-z ]/gi, ".")}$`, "i"), "").trim();
    if (!out.has(zip) || !out.get(zip).address && address)
      out.set(zip, { zip, city, address });
    if (out.size >= 40)
      break;
  }
  return [...out.values()];
}

/** The place name nearest to a point on the map. */
const spots = new Map;
export function cityAt(p) {
  const key = `${p.lat},${p.lng}`;
  if (!spots.has(key))
    spots.set(key, findCity(p));
  return spots.get(key);
}
function findCity(p) {
  let best = null, d = Infinity;
  for (const [zip, z] of Object.entries(ZIPS)) {
    if (!z[4])
      continue;
    const m = miles(p, { lat: z[0], lng: z[1] });
    if (m < d)
      d = m, best = zip;
  }
  return best && d < 25 ? zipPoint(best) : null;
}

const AREA = new Set("213 310 323 424 442 562 619 626 657 661 714 747 760 805 818 820 840 858 909 949 951 738 837".split(" "));

/**
 * Where a site is, using the surest source first: the pin on Google Maps, then the addresses on the website, then the state list.
 * `from` = the cities searched. A clinic with several offices counts as its nearest one.
 */
export function locate(site, from, state = []) {
  const far = (p) => from.length ? Math.min(...from.map((c) => miles(c, p))) : 0;
  const nearest = (list) => list.map((a) => ({ ...a, p: zipPoint(a.zip) })).filter((a) => a.p).map((a) => ({ ...a, miles: far(a.p) })).sort((a, b) => a.miles - b.miles)[0];
  const web = nearest(site.addresses ?? []), at = site.maps?.at;
  if (at) {
    const c = cityAt(at), same = web && miles(web.p, at) < 6 ? web : null;
    return { miles: far(at), city: same?.city ?? c?.city ?? "", address: site.maps.address || same?.address || "", socal: !!c?.socal };
  }
  const a = web ?? nearest(state);
  if (a)
    return { miles: a.miles, city: a.city || a.p.city, address: a.address || "", socal: a.p.socal };
  const codes = [site.phone, site.maps?.phone, ...site.codes ?? []].map((x) => String(x || "").replace(/\D/g, "")).map((d) => d.length === 3 ? d : d.slice(-10, -7)).filter(Boolean);
  return { miles: null, city: "", address: site.maps?.address || "", socal: !codes.length || codes.some((c) => AREA.has(c)) };
}
