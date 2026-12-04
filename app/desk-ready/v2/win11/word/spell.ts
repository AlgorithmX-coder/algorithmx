/* The practice Word's proofing: a British English list of common
 * misspellings (and American spellings), plus two grammar checks ("a" before
 * a vowel sound, a word typed twice). Pure. */

import { finalText, index, paraOf, type WDoc } from "./doc";

/** Misspelling (lower case) to suggestions, best first. */
const MISSPELT: Record<string, string[]> = {
  recieve: ["receive"],
  recieved: ["received"],
  reciept: ["receipt"],
  remeber: ["remember"],
  rember: ["remember"],
  seperate: ["separate"],
  seperately: ["separately"],
  definately: ["definitely"],
  occured: ["occurred"],
  occurence: ["occurrence"],
  accomodate: ["accommodate"],
  accomodation: ["accommodation"],
  untill: ["until"],
  tommorow: ["tomorrow"],
  tommorrow: ["tomorrow"],
  wich: ["which", "wish"],
  beleive: ["believe"],
  goverment: ["government"],
  enviroment: ["environment"],
  neccessary: ["necessary"],
  necesary: ["necessary"],
  decmber: ["December"],
  janury: ["January"],
  wedensday: ["Wednesday"],
  wenesday: ["Wednesday"],
  febuary: ["February"],
  adress: ["address"],
  buisness: ["business"],
  bussiness: ["business"],
  collegue: ["colleague"],
  colleage: ["colleague"],
  managment: ["management"],
  arrangment: ["arrangement"],
  calender: ["calendar"],
  occassion: ["occasion"],
  sincerly: ["sincerely"],
  truely: ["truly"],
  wierd: ["weird"],
  freind: ["friend"],
  thier: ["their"],
  teh: ["the"],
  delivary: ["delivery"],
  deliverys: ["deliveries"],
  pallett: ["pallet"],
  warehous: ["warehouse"],
  procedue: ["procedure"],
  proceedure: ["procedure"],
  assembely: ["assembly"],
  // American spellings: Word set to English (United Kingdom) flags these.
  color: ["colour"],
  colors: ["colours"],
  organize: ["organise"],
  organized: ["organised"],
  organizing: ["organising"],
  organization: ["organisation"],
  center: ["centre"],
  favor: ["favour"],
  favorite: ["favourite"],
  analyze: ["analyse"],
  realize: ["realise"],
  behavior: ["behaviour"],
  catalog: ["catalogue"],
  gray: ["grey"],
  apologize: ["apologise"],
  recognize: ["recognise"],
  labor: ["labour"],
  neighbor: ["neighbour"],
  traveling: ["travelling"],
  canceled: ["cancelled"],
};

/** Words that start with a vowel letter but a consonant sound, and the other way round. */
const AN_EXCEPT = new Set(["one", "once", "unit", "union", "unique", "uniform", "university", "use", "used", "useful", "user", "usual", "usually", "euro", "european", "ubiquitous", "utility"]);
const AN_SILENT_H = new Set(["hour", "hours", "honest", "honour", "honourable", "heir"]);

export interface Issue {
  p: string;
  o: number;
  len: number;
  word: string;
  kind: "spelling" | "grammar";
  suggestions: string[];
  /** What the Editor pane says about it. */
  note: string;
}

const keepCase = (orig: string, sug: string) => {
  if (sug[0] === sug[0].toUpperCase() && sug[0] !== sug[0].toLowerCase()) return sug;
  if (orig === orig.toUpperCase() && orig.length > 1) return sug.toUpperCase();
  if (orig[0] === orig[0].toUpperCase()) return sug[0].toUpperCase() + sug.slice(1);
  return sug;
};

/** Issues in one line of text (offsets into that text). */
export function textIssues(text: string): Omit<Issue, "p">[] {
  const out: Omit<Issue, "p">[] = [];
  const re = /[\p{L}'’]+/gu;
  const words: { w: string; o: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) words.push({ w: m[0], o: m.index });
  words.forEach(({ w, o }, i) => {
    const low = w.toLowerCase();
    const sug = MISSPELT[low];
    if (sug && sug.length) {
      const american = ["color", "colors", "organize", "organized", "organizing", "organization", "center", "favor", "favorite", "analyze", "realize", "behavior", "catalog", "gray", "apologize", "recognize", "labor", "neighbor", "traveling", "canceled"].includes(low);
      out.push({ o, len: w.length, word: w, kind: "spelling", suggestions: sug.map((s) => keepCase(w, s)), note: american ? "This is the American spelling. In English (United Kingdom) it is spelt differently." : "This word may be misspelt." });
      return;
    }
    const prev = words[i - 1];
    if (prev && prev.w.toLowerCase() === low && text.slice(prev.o + prev.w.length, o).trim() === "" && !/^\d/.test(w)) {
      out.push({ o: prev.o + prev.w.length, len: o + w.length - (prev.o + prev.w.length), word: text.slice(prev.o + prev.w.length, o + w.length), kind: "grammar", suggestions: [""], note: `Repeated word: "${w}" is written twice.` });
      return;
    }
    if (prev && /^an?$/i.test(prev.w) && text.slice(prev.o + prev.w.length, o) === " ") {
      const vowelSound = (/^[aeiou]/i.test(w) && !AN_EXCEPT.has(low)) || AN_SILENT_H.has(low);
      const isAn = prev.w.toLowerCase() === "an";
      if (vowelSound && !isAn) out.push({ o: prev.o, len: prev.w.length, word: prev.w, kind: "grammar", suggestions: [keepCase(prev.w, "an")], note: `Use "an" before a word that starts with a vowel sound, such as "${w}".` });
      else if (!vowelSound && isAn && /^[a-z]/i.test(w)) out.push({ o: prev.o, len: prev.w.length, word: prev.w, kind: "grammar", suggestions: [keepCase(prev.w, "a")], note: `Use "a" before a word that starts with a consonant sound, such as "${w}".` });
    }
  });
  return out;
}

/** Every issue in the document, skipping text that is tracked as deleted and anything ignored. */
export function docIssues(doc: WDoc): Issue[] {
  const out: Issue[] = [];
  for (const id of index(doc).order) {
    const p = paraOf(doc, id)!;
    // Check the text as it reads now; map back to raw offsets.
    const map: number[] = [];
    let raw = 0;
    let txt = "";
    for (const r of p.runs) {
      if (r.ph || r.fld) {
        raw += r.t.length;
        txt += " ".repeat(r.t.length);
        for (let k = 0; k < r.t.length; k++) map.push(raw - r.t.length + k);
        continue;
      }
      for (let k = 0; k < r.t.length; k++) {
        if (!r.del) {
          map.push(raw + k);
          txt += r.t[k];
        }
      }
      raw += r.t.length;
    }
    map.push(raw);
    void finalText;
    for (const is of textIssues(txt)) {
      const low = is.word.toLowerCase();
      if (doc.ignored.includes(`all:${low}`) || doc.ignored.includes(`once:${id}:${low}`)) continue;
      const o = map[is.o];
      const end = map[is.o + is.len - 1] + 1;
      out.push({ ...is, p: id, o, len: end - o });
    }
  }
  return out;
}

export function isMisspelt(word: string): boolean {
  return !!MISSPELT[word.toLowerCase()]?.length;
}
