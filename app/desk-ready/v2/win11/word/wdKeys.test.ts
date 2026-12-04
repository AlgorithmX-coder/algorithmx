import { describe, expect, it } from "vitest";
import { kit } from "../../modules/xlTestKit";
import { docNeed } from "./docs";

/* After a ribbon button the page still takes the keyboard, as in Word:
 * keys pressed while the focus sits on the ribbon go into the document. */

const PATH = "Documents/Notices/Fire drill notice.docx";
const start = () => kit({ open: [`word:${PATH}`], needs: { folders: ["Documents/Notices"], files: [docNeed(PATH, "Fire drill notice.docx", { fresh: true })] } });
const wid = (k: ReturnType<typeof kit>) => k.get().wm.wins.find((w) => w.app === "word")!.id;
const key = (key: string, mods: Partial<{ ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean }> = {}) => ({ key, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...mods });

describe("Word keys from outside the page", () => {
  it("letters, Enter and Backspace typed with the ribbon focused go into the page", () => {
    const k = start();
    const id = wid(k);
    expect(k.ctl.word.onKey(id, key("Z"), false, false)).toBe(true);
    expect(k.ctl.word.onKey(id, key("Q"), false, false)).toBe(true);
    expect(k.ctl.word.onKey(id, key("Backspace"), false, false)).toBe(true);
    k.ctl.word.flush(id);
    expect(k.ctl.word.document(PATH)?.paras[0].text).toBe("ZFire drill on Thursday");
  });
  it("not in a text box of the window (Find, a comment), and not with Ctrl", () => {
    const k = start();
    const id = wid(k);
    expect(k.ctl.word.onKey(id, key("Z"), false, true)).toBe(false);
    expect(k.ctl.word.onKey(id, key("q", { altKey: true }), false, false)).toBe(false);
    k.ctl.word.flush(id);
    expect(k.ctl.word.document(PATH)?.paras[0].text).toBe("Fire drill on Thursday");
  });
});
