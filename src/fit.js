import { SKIP_SITES, emailType } from "./core.js";
import { parseCity } from "./place.js";

const cityName = (c) => parseCity(c)?.city ?? c;

export const PRIMARY = /primary care|family (?:medicine|medical|practice|practi[ct]ioner|physician|doctor|health|clinic|care)|internal medicine|internist|general pract|geriatric|community health|medicina familiar/i;
export const PLAIN = /^(?:medical (?:clinic|center|group|office)|doctor|clinic|medical centre|nurse practitioner|physician assistant)$/i;
export const OTHER = /pa?ediatric|ob[\s/-]?gyn|gyna?ecolog|obstetric|women'?s (?:health|care|clinic|medical)|maternity|prenatal|perinatal|pediatra|children'?s (?:clinic|medical|health)|dent(?:al|ist)|orthodon|dermat|gastro|digestive|pulmon|cardio|heart (?:center|institute)|urgent care|emergency|surg(?:ery|ical|eon)|ortho(?:p|b)|podiat|foot (?:&|and) ankle|chiropract|acupunc|physical therap|rehab|recovery|post[\s-]?acute|hospice|home health|nursing|convalescent|assisted living|psych|counsel|behavioral|mental health|optomet|ophthal|eye (?:care|center|clinic)|vision|optical|allerg|neuro|nephro|kidney|dialysis|urolog|oncolog|cancer|rheumat|arthritis|endocrin|imaging|radiolog|laborator|pharmac|veterin|animal|\bpet\b|med ?spa|medspa|aesthetic|cosmetic|weight loss|\blice\b|speech|audiolog|hearing|hair|skin|sleep center|\bpain\b|naturopath|natural health|fertility|plastic|vein|wound/i;
export const NEVER = /pa?ediatric (?:cardio|dent|therap|surg|urolog|neuro|gastro|ortho|eye|ophthal|speech|psych|allerg|derm)|\bdds\b|\bdmd\b|dent(?:al|ist)|orthodon|eye ?care|\bent\b|ear,? nose|counsel(?:or|ing)|marriage|holistic|therapy\b|convalescent|nursing (?:home|facility)|skilled nursing|(?:health ?care|care|wellness) (?:center|centre)\s*(?:\||-|$).{0,60}(?:skilled|nursing|rehab)|dexa|mobile physicians|perinatal|academy|school|college|university|naturopath|health plan\b|clinic association|post[\s-]?acute|assisted living|hospice/i;
export const SYSTEMS = /welbehealth|guide\.md|healingca\.org|prospectmedical|imperialhealth|ucihealth|uci\.edu|ochealthinfo|ochca|\bsarh\b|alhambrahospital|optum|networkofcare|davita|onemedical|corewell|stanfordhealth|medicalcenterhospital|emanatehealth|emanate health|kaiser|providence\.org|dignityhealth|commonspirit|cityofhope|city of hope|coh\.org|altamed|adventist|pihhealth|pih health|cedars|uclahealth|ucla health|keck|memorialcare|astrana|nmm\.cc|primehealthcare|prime healthcare|healthcarepartners|healthcare partners|regalmed|heritageprovider|lakesidecommunity|lakesidemed|pacificclinics|collegemedicalcenter|glendorahospital|ladowntownmc|molina|healthnet|health net|blueshield|anthem|lacare\.org|carbonhealth|onemedical|concentra|cvs\b|minuteclinic|walgreens|walmart|chla\.org|children'?s hospital|sutterhealth|scripps|sharp\.com|hoag|lluh|loma linda|pomona valley hospital|pvhmc|mypvhc|medical center hospital|agilonhealth|oakstreethealth|caremore|centerwell|villagemd|planned ?parenthood|unitedmd\.com|united medical doctors/i;
export const DIRECTORY = /^(?:jobs|careers)\.|(?:^|\.)(?:practicelink|weence|yahoo|practo|healthdataatlas|healthlynked|patientfusion|followmyhealth|worldorgs|electrodiagnostics|findhelp|bookingclinic|docspot|turquoise|cortico|unicallmed|tebra|medicarelist|npi\w*|provider\w*|carelistings|doctor|md|vitals|sharecare|usnews|doximity|ratemds|findatopdoc|solvhealth|everydayhealth|healthcare4ppl|healthcare6|freeclinics?|freeclinicdirectory|needymeds|clinicslist|primarycarelist|medifind|cylex|hotfrog|yellowbook|superpages|whitepages|loopnet|bizapedia|dandb|dnb|buzzfile|zoominfo|rocketreach|apollo|signalhire|lensa|salary|simplyhired|monster|careerbuilder|jooble|talent|care|caring|seniorly|aplaceformom|patch|sgvtribune|latimes|issuu|scribd|goodrx|zoomcare|sesamecare|opencare|topdoctors|castleconnolly|insiderpages|local|merchantcircle|bark|alignable|waze|here|2findlocal|locable|loc8nearme|wheree|countyoffice|opennpi|healthcarecomps|hipaaspace|ama-assn|workers-compensation-doctors|abfm|theabfm|doctoroptimum|aafp|acponline)\.(?:com|net|org|co|us|info|io|gov|me|health|com\.br)$/i;
export const NOT_THEIRS = /(?:web|design|media|market|digital|agency|studio|host|seo\b|font|type(?:design|face)|software|support\.|creative|branding|practicefusion|trilogyir|patientfusion|electrodiagnostics|healthdataatlas|eclinicalworks|athena|patientpop|tebra|kareo|weebly|appliedga|tebra|experity|cortico|branchly|mahbal|ensignservices|solutionreach|officite|prosites|imatrix|doctible|yandex|impallari|privacyshield|trustarc|jamsadr|onetrust|hhs|adasitecompliance|userway|accessibe|audioeye|cbre\.|realty|management|rankhigher)/i;
export const DESIGNER = /^impallari/i;
export const CASH = /(?:do(?:es)? not|don['\u2019]?t|no longer|not) (?:accept|take|bill|work with) (?:any )?(?:health |medical )?insurance|insurance[\s-]free|direct primary care|membership[\s-]based|monthly membership|concierge/i;
const SERVICES = /dent(?:al|ist\w*)|eye ?care|counsel(?:or|ing)|holistic|therapy\b/i;
const PEDIATRIC = /pa?ediatric|pediatra|children'?s (?:clinic|medical|health)/i;
const BOTH = /pa?ediatrics?\s*(?:-|&|and|,|\/)\s*(?:adult|internal|medicine)\b/i;
/** Names, websites or emails the person never wants to see, from "never show.txt". Kept out of the code because they are private. */
let never = [];
export function setNever(lines) {
  never = lines.map((l) => l.trim().toLowerCase()).filter((l) => l.length > 3 && !l.startsWith("#"));
}
const isNever = (text) => never.some((n) => text.toLowerCase().includes(n));
export const skipSite = (host, name = "") => {
  if (isNever(`${host} ${name}`))
    return "On your never-show list";
  if (SYSTEMS.test(`${host} ${name}`))
    return "Big health system or plan";
  if (DIRECTORY.test(host))
    return "Directory or job site";
  return "";
};
export const primaryListing = (m) => {
  const t = `${m.name} ${m.category}`;
  return !skipSite("", t) && (PRIMARY.test(t) || PLAIN.test(m.category) && !OTHER.test(t));
};
const isPrimary = (s, label) => PRIMARY.test(label) || PRIMARY.test(s.text ?? "") || PLAIN.test(s.maps?.category ?? "");
const MEDICAL_NAME = /\b(?:medical|clinic|clinics|health|healthcare|doctors?|physicians?|m\.?d\.?|d\.?o\.?)\b/i;
const looksMedical = (label, text) => MEDICAL_NAME.test(label) && /\bpatients?\b|appointment/i.test(text);
/** A medical practice that never says what kind it is. A person should decide. */
export function unsure(s) {
  const label = labelOf(s);
  return !isPrimary(s, label) && looksMedical(label, s.text ?? "");
}
const labelOf = (s) => `${s.maps?.name ?? ""} ${s.maps?.category ?? ""} ${s.name ?? ""} ${s.title ?? ""} ${s.host.replace(/[.-]/g, " ")}`;
/** The few words of a page that the rules look at. Saved, so new rules can judge a site without opening it again. */
export const evidence = (text) => [PRIMARY, CASH, /\bpatients?\b/i, /appointment/i, /clinic|doctor|physician|cita/i].map((r) => text.match(r)?.[0] ?? "").filter(Boolean).join(" . ");
const ENOUGH = "family medicine . patient . appointment . clinic";
const JUDGED = /^(?:Not primary care|Urgent care|Not a clinic|Doctor network \(IPA\)|Big health system or plan|Directory or job site)$/;
/** Judges a saved site by today's rules. */
export function refit(s) {
  // Before 5.5.2 Chrome's refusal of http websites was final.
  if (s.status === "failed" && /BLOCKED_BY_CLIENT/.test(s.why ?? "") && s.url?.startsWith("http:"))
    return void Object.assign(s, { status: "waiting", retried: false });
  if (s.status !== "done" || s.fit && !JUDGED.test(s.fit) && !(s.words && /^Cash/.test(s.fit)))
    return;
  const fit = siteFit({ ...s, text: s.words ?? ENOUGH });
  if (s.words !== undefined) {
    s.fit = fit;
    s.unsure = !fit && unsure({ ...s, text: s.words });
  } else if (fit)
    s.fit = fit;
  else if (s.fit && (PRIMARY.test(labelOf(s)) || MEDICAL_NAME.test(labelOf(s))))
    Object.assign(s, { status: "waiting", retried: false });
}
export function siteFit(s) {
  const label = labelOf(s);
  const skip = skipSite(s.host, `${s.maps?.name ?? ""} ${s.name ?? ""}`);
  if (skip)
    return skip;
  if (/\bIPA\b|independent (?:physicians?|practice) association/i.test(`${s.maps?.name ?? ""} ${s.name ?? ""}`) || /[a-z]{3}ipa\.[a-z]+$/i.test(s.host))
    return "Doctor network (IPA)";
  const own = `${s.maps?.name ?? ""} ${s.name ?? ""} ${s.host}`;
  const names = `${own} ${s.title ?? ""} ${s.host.replace(/[.-]/g, " ")}`.replace(new RegExp(BOTH, "gi"), " ");
  if (OTHER.test(own.replace(new RegExp(BOTH, "gi"), " ").replace(/urgent[\s-]?care/gi, " ")) && !PRIMARY.test(own) && (!s.maps?.category || !PRIMARY.test(s.maps.category) || /^internist$/i.test(s.maps.category)))
    return "Not primary care";
  const text = s.text ?? "";
  if (/urgent care/i.test(label) && !/family|primary|internal|pediatric/i.test(label))
    return "Urgent care";
  if (PEDIATRIC.test(names) && !PRIMARY.test(names))
    return "Not primary care";
  // "Primary, Dental & Women's Care" in a title is one clinic with several services, so only its name can rule it out.
  const services = PRIMARY.test(own) && !SERVICES.test(own);
  if (NEVER.test(services ? label.replace(new RegExp(SERVICES, "gi"), " ") : label) || !PRIMARY.test(label) && OTHER.test(label) && !BOTH.test(own))
    return "Not primary care";
  if (!isPrimary(s, label) && !looksMedical(label, text))
    return "Not primary care";
  if (!s.maps && !/patient|appointment|clinic|doctor|physician|cita/i.test(`${label} ${text}`))
    return "Not a clinic";
  if (CASH.test(text))
    return "Cash or membership only";
  return "";
}
export function emailFit(email, host) {
  const [local, domain] = email.split("@");
  if (isNever(email))
    return "On your never-show list";
  if (DESIGNER.test(local))
    return "Web designer";
  if (/^(?:u003c|privacy|legal|dmca|abuse|webmaster|accessibility|(?:web_)?(?:careers?|jobs|hr|humanresources|employment|media|press)|recruit|medicaleducation|records|calaim)/.test(local))
    return "Not a contact address";
  if (/^fax|fax$|propert(?:y|ies)|realty/.test(local))
    return "Not a contact address";
  const type = emailType(email, host);
  if (type === "Other domain") {
    if (DIRECTORY.test(domain) || SKIP_SITES.some((d) => domain === d || domain.endsWith(`.${d}`)))
      return "Directory or job site";
    if (NOT_THEIRS.test(domain))
      return "Web designer or software company";
    if (SYSTEMS.test(domain))
      return "Big health system or plan";
  }
  return "";
}
export const COMMON = new Set("the and of for inc md do dr mr mrs np pa fnp corp corporation llc apc a an medical medicine clinic clinics center centers group family practice primary care health healthcare doctor doctors physician physicians internal pediatric pediatrics pediatrician associates office offices services community general wellness women womens children childrens obgyn gynecology obstetrics california southern west east north south valley los angeles".split(" "));
export const nameWords = (name, city = "") => {
  const no = new Set(cityName(city).toLowerCase().split(/\s+/));
  return name.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !COMMON.has(w) && !no.has(w));
};
export function sameClinic(text, m, city) {
  const digits = (m.phone || "").replace(/\D/g, "").slice(-10);
  if (digits.length === 10 && new RegExp(`${digits.slice(0, 3)}\\D{0,3}${digits.slice(3, 6)}\\D{0,3}${digits.slice(6)}`).test(text))
    return true;
  const w = nameWords(m.name, city), t = text.toLowerCase();
  return w.length >= 2 && w.every((x) => t.includes(x)) && t.includes(cityName(city).toLowerCase());
}
export const namedAfter = (host, name, city) => {
  const h = host.toLowerCase().replace(/[^a-z0-9]/g, "");
  return /^(?:facebook|instagram)\.com/.test(host) || nameWords(name, city).some((w) => h.includes(w));
};

/** Area codes written on a page, for clinics whose address cannot be read. */
/** Without an address, a phone match or a medical name there is nothing to say a site is a clinic at all. */
export const nothingToGoOn = (s, where, listed) => where.miles === null && !s.maps && !listed && !MEDICAL_NAME.test(`${s.name} ${s.title ?? ""}`) && !/\b(?:medicine|practice|care)\b/i.test(`${s.name} ${s.title ?? ""}`) && !PRIMARY.test(labelOf(s));
export const phoneCodes = (text) => [...new Set((String(text ?? "").match(/\(?\b\d{3}\)?[\s.-]{0,3}\d{3}[\s.-]\d{4}\b/g) ?? []).map((x) => x.replace(/\D/g, "").slice(0, 3)))].slice(0, 30);

const WRONG_INBOX = /^(?:.*(?:medical-?records|healthinformation)|contribut|donat|giving|events?$|volunteer|member-?services|recovery|billing|compliance|claims|fax|.*fax$)/;

/** Doubts that a person should settle. Nothing here is thrown away. */
export function doubts(s, e, where, { radius = 15, confirmed = false } = {}) {
  const out = [];
  if (s.unsure)
    out.push("Primary care not confirmed");
  if (/AI overview/i.test(e.source) && e.type !== "Own domain" && !confirmed)
    out.push("Email from Google's AI answer, not confirmed");
  if (where.miles === null)
    out.push("Location not found");
  else if (radius && where.miles > radius)
    out.push(`${Math.round(where.miles)} miles away`);
  if (e.type === "Other domain")
    out.push("Email is on another company's domain");
  if (WRONG_INBOX.test(e.email.split("@")[0]))
    out.push("Not a general inbox");
  if (/\bclosing\b|permanently closed/i.test(`${s.name} ${s.title ?? ""}`))
    out.push("May be closing");
  return out;
}
