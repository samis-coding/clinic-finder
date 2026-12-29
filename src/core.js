export const SKIP_SITES = [
  "youtube.com",
  "facebook.com",
  "instagram.com",
  "linkedin.com",
  "twitter.com",
  "x.com",
  "tiktok.com",
  "pinterest.com",
  "reddit.com",
  "quora.com",
  "wikipedia.org",
  "yelp.com",
  "yellowpages.com",
  "tripadvisor.com",
  "bbb.org",
  "angi.com",
  "homeadvisor.com",
  "thumbtack.com",
  "mapquest.com",
  "foursquare.com",
  "manta.com",
  "houzz.com",
  "nextdoor.com",
  "indeed.com",
  "glassdoor.com",
  "ziprecruiter.com",
  "amazon.com",
  "ebay.com",
  "apple.com",
  "bing.com",
  "expertise.com",
  "healthgrades.com",
  "zocdoc.com",
  "webmd.com",
  "chamberofcommerce.com",
  "birdeye.com",
  "trustpilot.com",
  "crunchbase.com",
  "medium.com",
  "justdial.com",
  "groupon.com",
  "opentable.com",
  "doordash.com",
  "ubereats.com",
  "grubhub.com",
  "booking.com",
  "expedia.com",
  "hotels.com",
  "threebestrated.com"
];
export const FREE_MAIL = new Set([
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "aol.com",
  "icloud.com",
  "live.com",
  "msn.com",
  "comcast.net",
  "att.net",
  "verizon.net",
  "sbcglobal.net",
  "bellsouth.net",
  "me.com",
  "mac.com",
  "ymail.com",
  "protonmail.com",
  "proton.me",
  "cox.net",
  "gmx.com"
]);
export const FAKE_DOMAINS = /(^|\.)(example\.(com|org|net)|domain\.com|yourdomain\.com|yoursite\.com|yourcompany\.com|company\.com|email\.com|mysite\.com|website\.com|test\.com|sentry\.io|wixpress\.com|sentry-next\.wixpress\.com|schema\.org|w3\.org|godaddy\.com|squarespace\.com|wordpress\.com)$/;
export const FAKE_LOCAL = /^(no-?reply|do-?not-?reply|donotreply|mailer-daemon|postmaster|your-?(name|email)|you|user(name)?|(first|last)name|name|email|test|example|john\.?doe|jane\.?doe)$/;
export const FILE_TLD = /\.(png|jpe?g|gif|svg|webp|avif|ico|css|js|mjs|json|map|woff2?|ttf|mp4|pdf|html?|php)$/;
export const EMAIL = /(?<![a-z0-9._%+-])[a-z0-9][a-z0-9._%+-]{0,63}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){1,4}[a-z]{2,24}(?![a-z0-9-])/gi;
export const HIDDEN = /([a-z0-9][a-z0-9._+-]{0,63})\s{0,3}[[({]\s{0,3}(?:at|@)\s{0,3}[\])}]\s{0,3}([a-z0-9-]{1,63}(?:(?:\s{0,3}[[({]\s{0,3}(?:dot|\.)\s{0,3}[\])}]\s{0,3}|\.)[a-z0-9-]{1,63}){1,4})/gi;
export const onDomain = (host, d) => host === d || host.endsWith("." + d);
export const cleanHost = (h) => h.toLowerCase().replace(/^www\./, "");
export function isGoogle(host) {
  return /(^|\.)(google|google\.[a-z]{2,3}(\.[a-z]{2})?|googleusercontent\.com|gstatic\.com|googleadservices\.com|googleapis\.com|goo\.gl|g\.co|withgoogle\.com|blogger\.com)$/i.test(host);
}
export function toSite(href) {
  let u;
  try {
    u = new URL(href);
    if (isGoogle(u.hostname) && u.pathname === "/url")
      u = new URL(u.searchParams.get("q") || u.searchParams.get("url"));
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || isGoogle(u.hostname))
    return null;
  const host = cleanHost(u.hostname);
  if (!host.includes(".") || /^[\d.]+$/.test(host) || /\.(local|internal|lan|gov|mil)$/.test(host))
    return null;
  if (SKIP_SITES.some((d) => onDomain(host, d)))
    return null;
  u.hash = "";
  return { host, url: u.href };
}
export const US_STATES = [
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "District of Columbia",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming"
];
export const isUsState = (s) => US_STATES.some((x) => x.toLowerCase() === s.trim().toLowerCase());
export function buildQuery({ niche, city, county, state }) {
  if (county && isUsState(state) && !/\b(county|parish|borough)\b/i.test(county))
    county += " County";
  return `${niche} in ${[city, county, state].filter(Boolean).join(", ")}`;
}
export function searchUrl(query, page, state) {
  const p = new URLSearchParams({ q: query, hl: "en" });
  if (isUsState(state))
    p.set("gl", "us");
  if (page > 0)
    p.set("start", String(page * 10));
  return "https://www.google.com/search?" + p;
}
export const mapsUrl = (query) => `https://www.google.com/maps/search/${encodeURIComponent(query)}?hl=en`;
export const needsPerson = (url) => /^https:\/\/([a-z]+\.)?google\.[a-z.]+\/sorry\//.test(url) || /^https:\/\/consent\.google\./.test(url);
export function decodeEntities(s) {
  const chr = (n) => n > 0 && n < 1114112 ? String.fromCodePoint(n) : " ";
  return s.replace(/&#x([0-9a-f]{1,6});?/gi, (_, h) => chr(parseInt(h, 16))).replace(/&#(\d{1,7});?/g, (_, d) => chr(+d)).replace(/&(commat|period|nbsp|quot|apos|lt|gt|amp);/gi, (_, n) => ({ commat: "@", period: ".", nbsp: " ", quot: '"', apos: "'", lt: "<", gt: ">", amp: "&" })[n.toLowerCase()]);
}
export function decodeCloudflare(hex) {
  const key = parseInt(hex.slice(0, 2), 16);
  let out = "";
  for (let i = 2;i < hex.length; i += 2)
    out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return out;
}
export function isPlausible(email) {
  const [local, domain] = email.split("@");
  return !!domain && email.length <= 100 && !local.includes("..") && !local.endsWith(".") && !FILE_TLD.test(domain) && !FAKE_DOMAINS.test(domain) && !FAKE_LOCAL.test(local) && !/^[0-9a-f]{20,}$/.test(local);
}
export function extractEmails(html) {
  const found = new Set;
  const add = (e) => {
    e = e.trim().toLowerCase();
    if (isPlausible(e))
      found.add(e);
  };
  const scan = (t) => {
    for (const m of t.matchAll(EMAIL))
      add(m[0]);
  };
  for (const m of html.matchAll(/(?:data-cfemail="|\/cdn-cgi\/l\/email-protection#)([0-9a-f]{8,300})/gi))
    scan(decodeCloudflare(m[1]));
  for (const m of html.matchAll(/mailto:([^"'<>]{3,300})/gi)) {
    let t = decodeEntities(m[1]).split("?")[0];
    try {
      t = decodeURIComponent(t);
    } catch {}
    scan(t);
  }
  for (const m of html.matchAll(/<script[^>]{0,200}ld\+json[^>]{0,200}>([\s\S]*?)<\/script>/gi)) {
    scan(m[1].replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))));
  }
  const text = decodeEntities(html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^<>]*>/g, " "));
  scan(text);
  for (const m of text.matchAll(HIDDEN))
    scan(`${m[1]}@${m[2].replace(/\s*[[({]\s*(?:dot|\.)\s*[\])}]\s*/gi, ".")}`);
  return [...found];
}
export function contactLinks(html, baseUrl, max = 4) {
  const base = new URL(baseUrl);
  const scored = new Map;
  for (const m of html.matchAll(/<a\b[^><]{0,1000}?href\s*=\s*["']?([^"'\s>]+)[^>]*>([\s\S]{0,300}?)<\/a>/gi)) {
    let u;
    try {
      u = new URL(decodeEntities(m[1]), base);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(u.protocol) || cleanHost(u.hostname) !== cleanHost(base.hostname))
      continue;
    if (/\.(pdf|jpe?g|png|zip|docx?)$/i.test(u.pathname))
      continue;
    u.hash = "";
    const s = (u.pathname + " " + m[2].replace(/<[^<>]*>/g, " ")).toLowerCase();
    const score = /contact|get.in.touch|reach.us/.test(s) ? 3 : /about|impressum|location/.test(s) ? 2 : /team|staff|support/.test(s) ? 1 : 0;
    if (score && u.href !== base.href)
      scored.set(u.href, Math.max(score, scored.get(u.href) || 0));
  }
  const links = [...scored].sort((a, b) => b[1] - a[1]).map(([h]) => h);
  if (!links.length)
    links.push(...["/contact", "/contact-us", "/about"].map((p) => base.origin + p));
  return links.slice(0, max);
}
export function siteName(html, host) {
  const og = html.match(/<meta[^>]+property=["']og:site_name["'][^>]*?content=(["'])(.{1,120}?)\1/i);
  if (og)
    return decodeEntities(og[2]).trim();
  const t = html.match(/<title[^>]*>([^<]{1,300})/i);
  const parts = t ? decodeEntities(t[1]).split(/\s+[|\u2013\u2014-]\s+|\s*\|\s*/).map((p) => p.trim()).filter(Boolean) : [];
  const key = host.split(".")[0].replace(/[^a-z0-9]/g, "");
  const squash = (p) => p.toLowerCase().replace(/[^a-z0-9]/g, "");
  return parts.find((p) => squash(p) && (key.includes(squash(p)) || squash(p).includes(key))) || parts[0] || host;
}
export function emailType(email, host) {
  const d = email.split("@")[1];
  if (onDomain(d, host) || onDomain(host, d))
    return "Own domain";
  return FREE_MAIL.has(d) ? "Free mail" : "Other domain";
}
export function rankEmails(emails, host) {
  const score = (e) => ({ "Own domain": 20, "Free mail": 10, "Other domain": 0 })[emailType(e, host)] + (/^(info|contact|hello|office|sales|admin|enquir|inquir)/.test(e) ? 5 : 0);
  return [...emails].sort((a, b) => score(b) - score(a));
}
export function readMx(json) {
  if (json.Status === 3)
    return false;
  if (json.Status !== 0)
    return null;
  return (json.Answer || []).some((a) => a.type === 15 && !/^\d+\s+\.?$/.test(a.data.trim()));
}
export function toCsv(rows) {
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s))
      s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join(`\r
`);
}
export const NOT_FACEBOOK = /^(sharer(\.php)?|share(\.php)?|plugins|dialog|tr|login(\.php)?|help|policies|policy\.php|privacy|groups|events|hashtag|watch|reel|reels|marketplace|photo(\.php)?|photos|story\.php|permalink\.php|business|ads|gaming|media|recover|legal|settings|home\.php|people|pages|p|profile\.php|v\d.*|wix|squarespace|godaddy|wordpress(com)?|shopify|weebly|facebook|meta)$/i;
export const NOT_INSTAGRAM = /^(p|reel|reels|tv|explore|accounts|stories|about|legal|developer|directory|share|wix|squarespace|godaddy|wordpressdotcom|shopify|weebly|instagram)$/i;
export function socialLink(href) {
  let u;
  try {
    u = new URL(href);
    if (isGoogle(u.hostname) && u.pathname === "/url")
      u = new URL(u.searchParams.get("q") || u.searchParams.get("url"));
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol))
    return null;
  const host = u.hostname.toLowerCase(), path = u.pathname.split("/").filter(Boolean), ok = /^[\w.%-]{2,100}$/;
  if (onDomain(host, "facebook.com") || host === "fb.com" || host === "www.fb.com") {
    const make = (p) => ({ network: "Facebook", url: "https://www.facebook.com/" + p });
    const id = path[0] === "profile.php" ? u.searchParams.get("id") : path[0] === "people" ? path[2] : null;
    if (id)
      return /^\d+$/.test(id) ? make("profile.php?id=" + id) : null;
    if (path[0] === "pages" && /^\d+$/.test(path[2] || ""))
      return make(path[2]);
    if (path[0] === "p" && ok.test(path[1] || ""))
      return make("p/" + path[1]);
    return path[0] && ok.test(path[0]) && !NOT_FACEBOOK.test(path[0]) ? make(path[0]) : null;
  }
  if (onDomain(host, "instagram.com")) {
    return path[0] && ok.test(path[0]) && !NOT_INSTAGRAM.test(path[0]) ? { network: "Instagram", url: `https://www.instagram.com/${path[0]}/` } : null;
  }
  return null;
}
export function findSocial(html) {
  const out = {};
  for (const m of html.matchAll(/href\s*=\s*["']?((?:https?:)?\/\/[^"'\s>]{0,40}(?:facebook|instagram|fb)\.com\/[^"'\s>]{1,300})/gi)) {
    const s = socialLink(decodeEntities(m[1]).replace(/^\/\//, "https://"));
    if (s && !out[s.network])
      out[s.network] = s.url;
  }
  return out;
}
export function socialPages(network, url) {
  if (network !== "Facebook")
    return [url];
  return [url, url.includes("profile.php") ? url + "&sk=about_contact_info" : url + "/about_contact_info"];
}
export const isLoginWall = (url) => /^https:\/\/([a-z-]+\.)?(facebook|instagram)\.com\/(login|accounts\/login|checkpoint|challenge|two_step)/.test(url);
export function socialEmail(text, host) {
  const mails = extractEmails(text).filter((e) => !/@(.+\.)?(facebook|fb|instagram|meta|facebookmail)\.com$/.test(e));
  return rankEmails(mails, host)[0] || null;
}
export function extractPhone(html) {
  const raw = html.match(/href\s*=\s*["']tel:([^"']{7,40})["']/i)?.[1] || html.match(/"telephone"\s*:\s*"([^"]{7,40})"/i)?.[1];
  if (!raw)
    return "";
  let t = decodeEntities(raw);
  try {
    t = decodeURIComponent(t);
  } catch {}
  t = t.split(/[;,x]|ext/i)[0];
  const d = t.replace(/\D/g, "");
  if (d.length < 7 || d.length > 15)
    return "";
  const us = d.length === 11 && d[0] === "1" ? d.slice(1) : d.length === 10 && !t.trim().startsWith("+") ? d : null;
  return us ? `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}` : t.trim().replace(/^\+/, "").replace(/[^\d\s().-]/g, "");
}
export function expandSearches(form) {
  const split = (s) => s.split(",").map((x) => x.trim()).filter(Boolean).reduce((a, x) => {
    if (x.length <= 2 && a.length)
      a[a.length - 1] += ", " + x;
    else
      a.push(x);
    return a;
  }, []);
  const cities = split(form.city);
  return split(form.niche).flatMap((niche) => (cities.length ? cities : [""]).map((city) => ({ ...form, niche, city })));
}
