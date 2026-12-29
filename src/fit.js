import { SKIP_SITES, emailType } from "./core.js";

export const PRIMARY = /primary care|family (?:medicine|medical|practice|practi[ct]ioner|physician|doctor|health|clinic|care)|internal medicine|internist|general pract|geriatric|community health|medicina familiar/i;
export const PLAIN = /^(?:medical (?:clinic|center|group|office)|doctor|clinic|medical centre|nurse practitioner|physician assistant)$/i;
export const OTHER = /pa?ediatric|ob[\s/-]?gyn|gyna?ecolog|obstetric|women'?s (?:health|care|clinic|medical)|maternity|prenatal|pediatra|children'?s (?:clinic|medical|health)|dent(?:al|ist)|orthodon|dermat|gastro|pulmon|cardio|heart (?:center|institute)|urgent care|emergency|surg(?:ery|ical|eon)|ortho(?:p|b)|podiat|foot (?:&|and) ankle|chiropract|acupunc|physical therap|rehab|recovery|post[\s-]?acute|hospice|home health|nursing|convalescent|assisted living|psych|counsel|behavioral|mental health|optomet|ophthal|eye (?:care|center|clinic)|vision|optical|allerg|neuro|nephro|kidney|dialysis|urolog|oncolog|cancer|rheumat|arthritis|endocrin|imaging|radiolog|laborator|pharmac|veterin|animal|\bpet\b|med ?spa|medspa|aesthetic|cosmetic|weight loss|\blice\b|speech|audiolog|hearing|hair|skin|sleep center|pain (?:management|center)|fertility|plastic|vein|wound/i;
export const NEVER = /pa?ediatric (?:cardio|dent|therap|surg|urolog|neuro|gastro|ortho|eye|ophthal|speech|psych|allerg|derm)|\bdds\b|\bdmd\b|dent(?:al|ist)|orthodon|eye ?care|\bent\b|ear,? nose|counsel(?:or|ing)|marriage|holistic|therapy\b|convalescent|nursing (?:home|facility)|skilled nursing|(?:health ?care|care|wellness) (?:center|centre)\s*(?:\||-|$).{0,60}(?:skilled|nursing|rehab)|dexa|mobile physicians|post[\s-]?acute|assisted living|hospice/i;
export const SYSTEMS = /optum|networkofcare|davita|onemedical|corewell|stanfordhealth|medicalcenterhospital|emanatehealth|emanate health|kaiser|providence\.org|dignityhealth|commonspirit|cityofhope|city of hope|coh\.org|altamed|adventist|pihhealth|pih health|cedars|uclahealth|ucla health|keck|memorialcare|astrana|primehealthcare|prime healthcare|healthcarepartners|healthcare partners|regalmed|heritageprovider|lakesidecommunity|lakesidemed|pacificclinics|collegemedicalcenter|glendorahospital|ladowntownmc|molina|healthnet|health net|blueshield|anthem|lacare\.org|carbonhealth|onemedical|concentra|cvs\b|minuteclinic|walgreens|walmart|chla\.org|children'?s hospital|sutterhealth|scripps|sharp\.com|hoag|lluh|loma linda|pomona valley hospital|pvhmc|mypvhc|medical center hospital|agilonhealth|oakstreethealth|caremore|centerwell|villagemd|planned ?parenthood/i;
export const DIRECTORY = /(?:^|\.)(?:weence|yahoo|practo|healthdataatlas|healthlynked|patientfusion|followmyhealth|worldorgs|electrodiagnostics|findhelp|bookingclinic|docspot|turquoise|cortico|unicallmed|tebra|medicarelist|npi\w*|provider\w*|carelistings|doctor|md|vitals|sharecare|usnews|doximity|ratemds|findatopdoc|solvhealth|everydayhealth|healthcare4ppl|healthcare6|freeclinics?|freeclinicdirectory|needymeds|clinicslist|primarycarelist|medifind|cylex|hotfrog|yellowbook|superpages|whitepages|loopnet|bizapedia|dandb|dnb|buzzfile|zoominfo|rocketreach|apollo|signalhire|lensa|salary|simplyhired|monster|careerbuilder|jooble|talent|care|caring|seniorly|aplaceformom|patch|sgvtribune|latimes|issuu|scribd|goodrx|zoomcare|sesamecare|opencare|topdoctors|castleconnolly|insiderpages|local|merchantcircle|bark|alignable|waze|here|2findlocal|locable|loc8nearme|wheree|countyoffice|opennpi|healthcarecomps|hipaaspace|ama-assn|workers-compensation-doctors|abfm|theabfm|aafp|acponline)\.(?:com|net|org|co|us|info|io|gov|me|health|com\.br)$/i;
export const NOT_THEIRS = /(?:web|design|media|market|digital|agency|studio|host|seo\b|font|type(?:design|face)|software|support\.|creative|branding|practicefusion|trilogyir|patientfusion|electrodiagnostics|healthdataatlas|eclinicalworks|athena|patientpop|tebra|kareo|weebly|appliedga|tebra|experity|cortico|branchly|mahbal|ensignservices|solutionreach|officite|prosites|imatrix|doctible|yandex|impallari|privacyshield|trustarc|jamsadr|onetrust|hhs|adasitecompliance|userway|accessibe|audioeye)/i;
export const DESIGNER = /^impallari/i;
export const CASH = /(?:do(?:es)? not|don['\u2019]?t|no longer|not) (?:accept|take|bill|work with) (?:any )?(?:health |medical )?insurance|insurance[\s-]free|direct primary care|membership[\s-]based|monthly membership|concierge/i;
export const EMPLOYER = /(?!)/;
export const AREA = new Set("213 310 323 424 442 562 619 626 657 661 714 747 760 805 818 820 840 858 909 949 951 738 837".split(" "));
export const skipSite = (host, name = "") => {
  if (EMPLOYER.test(`${host} ${name}`))
    return "Your employer";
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
export function siteFit(s) {
  const label = `${s.maps?.name ?? ""} ${s.maps?.category ?? ""} ${s.name ?? ""} ${s.title ?? ""} ${s.host.replace(/[.-]/g, " ")}`;
  const skip = skipSite(s.host, `${s.maps?.name ?? ""} ${s.name ?? ""}`);
  if (skip)
    return skip;
  const text = s.text ?? "";
  if (/urgent care/i.test(label) && !/family|primary|internal|pediatric/i.test(label))
    return "Urgent care";
  if (NEVER.test(label) || !PRIMARY.test(label) && OTHER.test(label))
    return "Not primary care";
  if (!PRIMARY.test(label) && !PRIMARY.test(text) && !PLAIN.test(s.maps?.category ?? ""))
    return "Not primary care";
  if (!s.maps && !/patient|appointment|clinic|doctor|physician|cita/i.test(`${label} ${text}`))
    return "Not a clinic";
  if (CASH.test(text))
    return "Cash or membership only";
  if (!s.maps && !s.social?.own) {
    const codes = [s.phone, ...text.match(/\(?\b\d{3}\)?[\s.-]{0,3}\d{3}[\s.-]\d{4}\b/g) ?? []].map((x) => String(x || "").replace(/\D/g, "").slice(-10, -7));
    if (!codes.some((c) => AREA.has(c)))
      return "Outside Southern California";
  }
  return "";
}
export function emailFit(email, host) {
  const [local, domain] = email.split("@");
  if (DESIGNER.test(local))
    return "Web designer";
  if (/^(?:u003c|privacy|legal|dmca|abuse|webmaster|accessibility|(?:web_)?(?:careers?|jobs|hr|humanresources|employment|media|press)|recruit|medicaleducation|records|calaim)/.test(local))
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
  const no = new Set(city.toLowerCase().split(/\s+/));
  return name.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !COMMON.has(w) && !no.has(w));
};
export function sameClinic(text, m, city) {
  const digits = (m.phone || "").replace(/\D/g, "").slice(-10);
  if (digits.length === 10 && new RegExp(`${digits.slice(0, 3)}\\D{0,3}${digits.slice(3, 6)}\\D{0,3}${digits.slice(6)}`).test(text))
    return true;
  const w = nameWords(m.name, city), t = text.toLowerCase();
  return w.length >= 2 && w.every((x) => t.includes(x)) && t.includes(city.toLowerCase());
}
export const namedAfter = (host, name, city) => {
  const h = host.toLowerCase().replace(/[^a-z0-9]/g, "");
  return /^(?:facebook|instagram)\.com/.test(host) || nameWords(name, city).some((w) => h.includes(w));
};
