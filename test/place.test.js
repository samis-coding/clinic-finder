import { expect, test } from "bun:test";
import { findAddresses, locate, miles, parseCity, zipPoint } from "../src/place.js";
const walnut = parseCity("Walnut"), temple = parseCity("Temple City");

test("a small city gets its own ZIP code", () => {
  expect(walnut).toMatchObject({ city: "Walnut", zip: "91789" });
  expect(parseCity("walnut 91789").zip).toBe("91789");
  expect(parseCity("91776").city).toBe("San Gabriel");
  expect(parseCity("Temple City, CA").zip).toBe("91780");
});
test("a big city is not narrowed to one ZIP code", () => expect(parseCity("Los Angeles").zip).toBe(""));
test("places outside Southern California are refused", () => { expect(parseCity("Walnut Creek")).toBeNull(); expect(parseCity("94598")).toBeNull(); expect(parseCity("Nowhereville")).toBeNull(); });
test("addresses are read from page text", () => {
  expect(findAddresses("Visit us\n5807 Temple City Blvd Ste 201, Temple City, CA 91780\nCall")[0]).toEqual({ zip: "91780", city: "Temple City", address: "5807 Temple City Blvd Ste 201" });
  expect(findAddresses("1418 S San Gabriel Blvd\nSan Gabriel, California 91776")[0]).toMatchObject({ zip: "91776", address: "1418 S San Gabriel Blvd" });
  expect(findAddresses("call 90210 now, license A91776")).toEqual([]);
});
test("Walnut Creek is out of Southern California, Temple City is close", () => {
  expect(locate({ addresses: findAddresses("2637 Shadelands Dr, Walnut Creek, CA 94598") }, [walnut])).toMatchObject({ socal: false, city: "Walnut Creek" });
  const a = locate({ addresses: findAddresses("5807 Temple City Blvd, Temple City, CA 91780") }, [temple]);
  expect(a.miles).toBeLessThan(2); expect(a.socal).toBe(true);
});
test("a clinic with several offices counts as its nearest", () => expect(locate({ addresses: [{ zip: "92591", city: "Temecula" }, { zip: "91789", city: "Walnut" }] }, [walnut]).city).toBe("Walnut"));
test("the map pin wins over the website", () => {
  const p = zipPoint("91776");
  expect(locate({ maps: { at: { lat: p.lat, lng: p.lng }, address: "330 W Las Tunas Dr" }, addresses: [{ zip: "92591", city: "Temecula" }] }, [temple])).toMatchObject({ city: "San Gabriel", address: "330 W Las Tunas Dr" });
});
test("with no address, a far phone number still rules a clinic out and no phone does not", () => {
  expect(locate({ phone: "(925) 962-9120" }, [walnut])).toMatchObject({ miles: null, socal: false });
  expect(locate({}, [walnut])).toMatchObject({ miles: null, socal: true });
});
test("distance", () => expect(Math.round(miles(zipPoint("91776"), zipPoint("92591")))).toBeGreaterThan(60));
