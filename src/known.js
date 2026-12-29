/** Reads a leads file so clinics already in it can be recognised. The file itself is never changed. */
import { unzipSync, strFromU8 } from "fflate";
import { FREE_MAIL, cleanHost, extractEmails, toSite } from "./core.js";

const unxml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, "&");
const texts = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unxml(m[1])).join("");

/** All cell texts, whatever the columns are called. */
export function readCells(bytes) {
  const b = new Uint8Array(bytes);
  if (b[0] !== 0x50 || b[1] !== 0x4b) {
    if (b[0] === 0xd0 && b[1] === 0xcf)
      throw new Error("This is an old .xls file. Save it as .xlsx or .csv and load it again.");
    return new TextDecoder().decode(b).split(/[\r\n]+|(?:^|,)"|"(?:,|$)|,/).filter(Boolean);
  }
  const files = unzipSync(b, { filter: (f) => /^xl\/(?:sharedStrings|worksheets\/(?:sheet\d+|_rels\/.*))\.(?:xml|xml\.rels)$/.test(f.name) });
  const get = (n) => files[n] ? strFromU8(files[n]) : "";
  const cells = [...get("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => texts(m[1]));
  for (const [n, f] of Object.entries(files)) {
    const x = strFromU8(f);
    if (n.endsWith(".rels"))
      cells.push(...[...x.matchAll(/Target="([^"]+)"/g)].map((m) => unxml(m[1])));
    else if (n.includes("sheet"))
      cells.push(...[...x.matchAll(/<is>([\s\S]*?)<\/is>/g)].map((m) => texts(m[1])), ...[...x.matchAll(/<v>(\d{10,11})<\/v>/g)].map((m) => m[1]));
  }
  return cells;
}

export function readKnown(bytes, name = "") {
  const emails = new Set, hosts = new Set, phones = new Set;
  for (const c of readCells(bytes)) {
    if (c.length > 5000)
      continue;
    const found = extractEmails(c.replace(/</g, " "));
    for (const e of found)
      emails.add(e);
    if (!found.length)
      for (const w of c.split(/[\s,;]+/))
        if (/^(?:https?:\/\/|www\.)/i.test(w) || /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|us|care|health|clinic|md)(?:\/\S*)?$/i.test(w)) {
          const s = toSite(/^https?:/i.test(w) ? w : `https://${w}`);
          if (s)
            hosts.add(s.host);
        }
    for (const m of c.matchAll(/(?<!\d)(?:\+?1[\s.-]?)?\(?([2-9]\d{2})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})(?!\d)/g))
      phones.add(m[1] + m[2] + m[3]);
  }
  if (!emails.size && !hosts.size)
    throw new Error("No emails or websites were found in that file.");
  return { name, emails: [...emails], hosts: [...hosts], phones: [...phones] };
}

export class Known {
  constructor(o) {
    this.name = o?.name ?? "";
    this.emails = new Set(o?.emails ?? []);
    this.hosts = new Set(o?.hosts ?? []);
    this.phones = new Set(o?.phones ?? []);
    for (const e of this.emails) {
      const d = e.split("@")[1];
      if (!FREE_MAIL.has(d))
        this.hosts.add(cleanHost(d));
    }
  }
  get size() { return this.emails.size; }
  toJSON() { return { name: this.name, emails: [...this.emails], hosts: [...this.hosts], phones: [...this.phones] }; }
  has({ email = "", host = "", phones = [] }) {
    const d = email.split("@")[1] ?? "";
    return this.emails.has(email) || this.hosts.has(host) || !!d && !FREE_MAIL.has(d) && this.hosts.has(d) || phones.some((p) => p && this.phones.has(p));
  }
}
