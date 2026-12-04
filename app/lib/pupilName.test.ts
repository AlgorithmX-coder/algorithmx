import { describe, expect, it } from "vitest";
import { fullName, repeatedNames, shownNames, splitPupilList, splitPupilName, tooLongPart, unclearLines } from "./pupilName";

describe("splitPupilName", () => {
  it("one word is a first name with no family name", () => {
    expect(splitPupilName("Ada")).toEqual({ name: "Ada", familyName: null });
  });

  it("two words are a first name and a family name", () => {
    expect(splitPupilName("Tom Baker")).toEqual({ name: "Tom", familyName: "Baker" });
  });

  it("three words keep the family name whole", () => {
    expect(splitPupilName("Lily van Dyke")).toEqual({ name: "Lily", familyName: "van Dyke" });
  });

  it("stray spaces and tabs are tidied away", () => {
    expect(splitPupilName("   Tom \t  Baker  ")).toEqual({ name: "Tom", familyName: "Baker" });
    expect(splitPupilName("Lily   van    Dyke")).toEqual({ name: "Lily", familyName: "van Dyke" });
    expect(splitPupilName("   ")).toBeNull();
  });
});

describe("splitPupilList", () => {
  it("is one pupil per line, or per semicolon", () => {
    expect(splitPupilList("Tom Baker\r\nPriya Nair; Ada\n\n;")).toEqual([
      { name: "Tom", familyName: "Baker" },
      { name: "Priya", familyName: "Nair" },
      { name: "Ada", familyName: null },
    ]);
  });

  it("reads a school system's Family, First as ONE pupil", () => {
    expect(splitPupilList("Evans, Maya\nvan Dyke, Lily Rose")).toEqual([
      { name: "Maya", familyName: "Evans" },
      { name: "Lily Rose", familyName: "van Dyke" },
    ]);
  });

  it("ignores a trailing comma, which a copied column often has", () => {
    expect(splitPupilList("Tom Baker,\nAda,")).toEqual([
      { name: "Tom", familyName: "Baker" },
      { name: "Ada", familyName: null },
    ]);
  });
});

describe("unclearLines", () => {
  it("points at a line that could be several pupils", () =>
    expect(unclearLines("Tom Baker\nTom, Sam, Ada\nEvans, Maya,")).toEqual(["Tom, Sam, Ada"]));
});

describe("repeatedNames", () => {
  it("finds one already in the class, whatever the case", () =>
    expect(repeatedNames([{ name: "ada", familyName: "OKAFOR" }], [{ name: "Ada", familyName: "Okafor" }])).toEqual(["ada OKAFOR"]));
  it("finds one twice in the same paste, once", () =>
    expect(repeatedNames(splitPupilList("Tom Baker\nBaker, Tom\nTom Baker"), [])).toEqual(["Tom Baker"]));
  it("leaves two different children alone", () =>
    expect(repeatedNames(splitPupilList("Tom Baker\nTom Brown"), [{ name: "Tom", familyName: null }])).toEqual([]));
});

describe("tooLongPart", () => {
  it("is null when both parts fit", () => {
    expect(tooLongPart([{ name: "a".repeat(30), familyName: "b".repeat(30) }])).toBeNull();
  });

  it("names a first name that is too long", () => {
    expect(tooLongPart([{ name: "a".repeat(31), familyName: null }])).toEqual({ part: "first", text: "a".repeat(31) });
  });

  it("names a family name that is too long", () => {
    const long = "b".repeat(31);
    expect(tooLongPart([{ name: "Tom", familyName: "Baker" }, { name: "Sam", familyName: long }])).toEqual({
      part: "family",
      text: long,
    });
  });
});

describe("fullName", () => {
  it("joins the two parts, or gives the first name alone", () => {
    expect(fullName({ name: "Tom", familyName: "Baker" })).toBe("Tom Baker");
    expect(fullName({ name: "Ada", familyName: null })).toBe("Ada");
    expect(fullName({ name: "Ada" })).toBe("Ada");
  });
});

describe("shownNames", () => {
  it("shows the full name", () => {
    const shown = shownNames([
      { id: "1", name: "Priya", familyName: "Nair" },
      { id: "2", name: "Sam", familyName: null },
    ]);
    expect(shown.get("1")).toBe("Priya Nair");
    expect(shown.get("2")).toBe("Sam");
  });

  it("tells two Toms apart by their family names, with nothing added", () => {
    const shown = shownNames([
      { id: "1", name: "Tom", familyName: "Baker" },
      { id: "2", name: "Tom", familyName: "Brown" },
      { id: "3", name: "Tom", familyName: null },
    ]);
    expect([shown.get("1"), shown.get("2"), shown.get("3")]).toEqual(["Tom Baker", "Tom Brown", "Tom"]);
  });

  it("numbers two children of the same full name, oldest first, ignoring case", () => {
    const at = (d: number) => new Date(2026, 0, d);
    const shown = shownNames([
      { id: "z", name: "Ada", familyName: "Okafor", createdAt: at(1) },
      { id: "a", name: "Ada", familyName: "okafor", createdAt: at(2) },
    ]);
    expect([shown.get("z"), shown.get("a")]).toEqual(["Ada Okafor (1)", "Ada okafor (2)"]);
  });

  it("keeps a number when somebody else joins later", () => {
    const at = (d: number) => new Date(2026, 0, d);
    const two = [
      { id: "z", name: "Ada", familyName: "Okafor", createdAt: at(1) },
      { id: "m", name: "Ada", familyName: "Okafor", createdAt: at(2) },
    ];
    const three = shownNames([{ id: "a", name: "Ada", familyName: "Okafor", createdAt: at(3) }, ...two]);
    for (const [id, label] of shownNames(two)) expect(three.get(id)).toBe(label);
  });

  it("numbers two with no family name", () => {
    const shown = shownNames([{ id: "1", name: "Tom" }, { id: "2", name: "Tom" }]);
    expect([shown.get("1"), shown.get("2")]).toEqual(["Tom (1)", "Tom (2)"]);
  });

  it("is unique over every mix of a hard set", () => {
    const fams = ["Li", "Lin", "Ling", "Baker", "Bakers", "baker", "Ng", "Okafor", null];
    for (let mask = 1; mask < 1 << fams.length; mask++) {
      const set = fams
        .filter((_, i) => mask & (1 << i))
        .map((familyName, i) => ({ id: String(i), name: "Tom", familyName }));
      const map = shownNames(set);
      expect(new Set(set.map((p) => map.get(p.id)!)).size).toBe(set.length);
    }
  });
});
