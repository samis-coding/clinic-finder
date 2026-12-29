import { expect, test } from "bun:test";
import { zipSync, strToU8 } from "fflate";
import { Known, readKnown } from "../src/known.js";
const csv = strToU8('Name,Email,Website,Phone\n"Oak Clinic, Inc",info@oakclinic.com,https://www.oakclinic.com/about,(626) 555-0101\nElm,"elm.clinic@gmail.com; b@elm.org",,\n');

test("csv: matched by email, site, own domain and phone", () => {
  const k = new Known(readKnown(csv, "x.csv"));
  expect(k.size).toBe(3);
  expect(k.has({ email: "info@oakclinic.com" })).toBe(true);
  expect(k.has({ email: "other@oakclinic.com" })).toBe(true);
  expect(k.has({ host: "oakclinic.com" })).toBe(true);
  expect(k.has({ phones: ["6265550101"] })).toBe(true);
  expect(k.has({ email: "someone.else@gmail.com", host: "pine.com", phones: ["", "6265550199"] })).toBe(false);
});
test("xlsx: shared and inline strings", () => {
  const x = zipSync({ "xl/sharedStrings.xml": strToU8('<sst><si><t>a&amp;b</t></si><si><r><t>front@</t></r><r><t>birch.org</t></r></si></sst>'), "xl/worksheets/sheet1.xml": strToU8('<row><c t="inlineStr"><is><t>ash@gmail.com</t></is></c></row>') });
  expect(readKnown(x).emails.sort()).toEqual(["ash@gmail.com", "front@birch.org"]);
});
test("saved and loaded again", () => expect(new Known(JSON.parse(JSON.stringify(new Known(readKnown(csv))))).has({ email: "b@elm.org" })).toBe(true));
test("a file with nothing useful is refused", () => { expect(() => readKnown(strToU8("a,b\n1,2"))).toThrow("No emails"); expect(() => readKnown(new Uint8Array([0xd0, 0xcf, 1]))).toThrow(".xls"); });
