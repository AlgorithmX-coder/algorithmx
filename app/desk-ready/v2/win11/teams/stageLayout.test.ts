import { describe, expect, it } from "vitest";
import { callPeople, galleryGrid } from "./stageLayout";
import { newRun } from "./tmMeeting";
import { HARLOW_SCRIPT } from "./scripts";
import { MAIL_PEOPLE as P } from "../seed";
import { ME } from "../outlook/mail";

describe("the stage of a call", () => {
  it("shows the script's people, then anyone else invited, never Jordan, never twice", () => {
    const run = newRun("e1", "Harlow Packaging visit", HARLOW_SCRIPT);
    expect(callPeople(run, undefined)).toHaveLength(4);
    const ev = { organiser: P.daniel, required: [ME, P.sarah, P.priya, P.tom, P.emma] };
    expect(callPeople(run, ev)).toEqual([P.daniel.address, P.tom.address, P.sarah.address, P.priya.address, P.emma.address]);
  });

  it("lays 4 people out 2 by 2 and 5 or 6 people 3 by 2", () => {
    expect(galleryGrid(4)).toEqual({ cols: 2, rows: 2 });
    expect(galleryGrid(5)).toEqual({ cols: 3, rows: 2 });
    expect(galleryGrid(6)).toEqual({ cols: 3, rows: 2 });
    expect(galleryGrid(2)).toEqual({ cols: 2, rows: 1 });
  });
});
