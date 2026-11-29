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
  it("shows first names when nobody shares one", () => {
    const shown = shownNames([
      { id: "1", name: "Priya", familyName: "Nair" },
      { id: "2", name: "Sam", familyName: null },
    ]);
    expect(shown.get("1")).toBe("Priya");
    expect(shown.get("2")).toBe("Sam");
  });

  it("adds an initial, no full stop, only where a first name is shared", () => {
    const shown = shownNames([
      { id: "1", name: "Tom", familyName: "Baker" },
      { id: "2", name: "Tom", familyName: "Reid" },
      { id: "3", name: "Priya", familyName: "Nair" },
    ]);
    expect([shown.get("1"), shown.get("2"), shown.get("3")]).toEqual(["Tom B", "Tom R", "Priya"]);
  });

  it("matches the first name case-insensitively", () => {
    const shown = shownNames([
      { id: "1", name: "tom", familyName: "baker" },
      { id: "2", name: "TOM", familyName: "Reid" },
    ]);
    expect(shown.get("1")).toBe("tom B");
    expect(shown.get("2")).toBe("TOM R");
  });

  it("a shared first name with no family name stays a first name", () => {
    const shown = shownNames([
      { id: "1", name: "Tom", familyName: "Baker" },
      { id: "2", name: "Tom", familyName: null },
    ]);
    expect(shown.get("1")).toBe("Tom B");
    expect(shown.get("2")).toBe("Tom");
  });

  it("never returns the family name itself", () => {
    const shown = shownNames([
      { id: "1", name: "Lily", familyName: "van Dyke" },
      { id: "2", name: "Lily", familyName: "Okafor" },
    ]);
    for (const v of shown.values()) {
      expect(v).not.toContain("Dyke");
      expect(v).not.toContain("Okafor");
    }
    expect(shown.get("1")).toBe("Lily V");
  });

  it("extends the prefix one letter at a time when the initials match too", () => {
    const shown = shownNames([
      { id: "1", name: "Tom", familyName: "Baker" },
      { id: "2", name: "Tom", familyName: "Brown" },
    ]);
    expect(shown.get("1")).toBe("Tom Ba");
    expect(shown.get("2")).toBe("Tom Br");
  });

  it("gives each pupil in a three-way tie only as much as they need", () => {
    const shown = shownNames([
      { id: "1", name: "Tom", familyName: "Baker" },
      { id: "2", name: "Tom", familyName: "Brown" },
      { id: "3", name: "Tom", familyName: "Reid" },
    ]);
    expect([shown.get("1"), shown.get("2"), shown.get("3")]).toEqual(["Tom Ba", "Tom Br", "Tom R"]);
  });

  it("stops at three letters and numbers what still clashes", () => {
    const shown = shownNames([
      { id: "1", name: "Sam", familyName: "Barker" },
      { id: "2", name: "Sam", familyName: "Barnes" },
      { id: "3", name: "Sam", familyName: "Bates" },
      { id: "4", name: "Sam", familyName: null },
    ]);
    expect([shown.get("1"), shown.get("2"), shown.get("3"), shown.get("4")]).toEqual([
      "Sam B (1)",
      "Sam B (2)",
      "Sam Bat",
      "Sam",
    ]);
  });

  it("gives two children of the same full name an initial and a number, never the name", () => {
    const at = (d: number) => new Date(2026, 0, d);
    const shown = shownNames([
      { id: "z", name: "Ada", familyName: "Okafor", createdAt: at(1) },
      { id: "a", name: "Ada", familyName: "okafor", createdAt: at(2) },
    ]);
    expect([shown.get("z"), shown.get("a")]).toEqual(["Ada O (1)", "Ada O (2)"]);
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

  it("does not give away a short name that starts a longer one", () => {
    const shown = shownNames([
      { id: "1", name: "Tom", familyName: "Li" },
      { id: "2", name: "Tom", familyName: "Lin" },
    ]);
    expect([shown.get("1"), shown.get("2")]).toEqual(["Tom L (1)", "Tom L (2)"]);
  });

  it("numbers two with no family name", () => {
    const shown = shownNames([{ id: "1", name: "Tom" }, { id: "2", name: "Tom" }]);
    expect([shown.get("1"), shown.get("2")]).toEqual(["Tom (1)", "Tom (2)"]);
  });

  it("is unique, and never a whole family name, over every mix of a hard set", () => {
    const fams = ["Li", "Lin", "Ling", "Baker", "Bakers", "baker", "Ng", "Okafor", null];
    for (let mask = 1; mask < 1 << fams.length; mask++) {
      const set = fams
        .filter((_, i) => mask & (1 << i))
        .map((familyName, i) => ({ id: String(i), name: "Tom", familyName }));
      const map = shownNames(set);
      const shown = set.map((p) => map.get(p.id)!);
      expect(new Set(shown).size).toBe(set.length);
      set.forEach((p, i) => {
        if (p.familyName) expect(shown[i].toLowerCase()).not.toContain(p.familyName.toLowerCase());
      });
    }
  });
});
