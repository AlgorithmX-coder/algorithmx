"use client";

/* Word's ribbon. Home, Insert, Layout, Review and View work where the
 * course needs them (and a little beyond); the contextual Table Design,
 * Table Layout and Header & Footer tabs appear when they apply. A button
 * this practice copy does not carry out opens a short note on what it does
 * at work, never a dead click. Built from Excel's ribbon blocks. */

import { memo, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSim } from "../ctx";
import type { MenuItem } from "../types";
import { Big, Combo, FONTS, Group, SIZES, STANDARD, Small, THEME } from "../excel/Ribbon";
import { XI } from "../excel/xlIcons";
import { changeList, fmtAt, paraOf, whereOf, type StyleName } from "./doc";
import { STYLE_SIZE } from "./wdController";
import type { WdTab, WordState } from "./state";
import { WI } from "./wdIcons";

type Ctl = ReturnType<typeof useSim>["ctl"];
type ToDesign = (x: number, y: number) => { x: number; y: number };
type Pop = { kind: "font" | "hl" | "styles" | "table"; x: number; y: number } | null;

const WORD_FONTS = ["Aptos", "Aptos Display", ...FONTS.filter((f) => !f.startsWith("Aptos"))];
const HIGHLIGHTS = ["#FFFF00", "#00FF00", "#00FFFF", "#FF00FF", "#0000FF", "#FF0000", "#000080", "#008080", "#008000", "#800080", "#800000", "#808000", "#808080", "#C0C0C0", "#000000"];
export const GALLERY: StyleName[] = ["Normal", "No Spacing", "Heading 1", "Heading 2", "Heading 3", "Title", "Subtitle", "Quote", "List Paragraph"];
const STYLE_FONT: Partial<Record<StyleName, string>> = { "Heading 1": "Aptos Display", "Heading 2": "Aptos Display", Title: "Aptos Display" };

function sig(w: WordState): string {
  const f = fmtAt(w.doc, w.sel);
  const p = paraOf(w.doc, w.sel.f.p);
  return [JSON.stringify(f), p?.style, p?.list?.kind, p?.align, p?.spacing, w.undo.length > 0, w.redo.length > 0, !!w.painter, w.doc.track, w.markup, w.zone, w.protectedView, JSON.stringify(w.pending), whereOf(w.doc, w.sel.f.p)?.r !== undefined, w.pane, changeList(w.doc).length, w.doc.comments.length, w.doc.page.margins, w.doc.page.orient, w.zoom].join("|");
}

export const WordRibbon = memo(Impl, (p, q) => p.id === q.id && p.tab === q.tab && p.ctl === q.ctl && sig(p.w) === sig(q.w));

interface TabProps {
  id: string;
  w: WordState;
  ctl: Ctl;
  note: (title: string, body: string) => void;
  below: (e: React.MouseEvent, items: MenuItem[], name: string) => void;
  popAt: (e: React.MouseEvent, kind: NonNullable<Pop>["kind"]) => void;
  level: number;
  toDesign: ToDesign;
  last: { font: string; hl: string };
}

function Impl({ id, w, tab, ctl, toDesign }: { id: string; w: WordState; tab: WdTab; ctl: Ctl; toDesign: ToDesign }) {
  const wd = ctl.word;
  const ref = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState(0);
  const [pop, setPop] = useState<Pop>(null);
  const [last, setLast] = useState({ font: "#FF0000", hl: "#FFFF00" });
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setWidth((v) => {
        if (Math.abs(v - el.clientWidth) > 1) {
          setLevel(0);
          return el.clientWidth;
        }
        return v;
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => setLevel(0), [tab]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.scrollWidth > el.clientWidth + 1 && level < 6) setLevel(level + 1);
  }, [level, width, tab]);

  const note = (title: string, body: string) => wd.message(id, title, body);
  const below = (e: React.MouseEvent, items: MenuItem[], name: string) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = toDesign(r.left, r.bottom);
    ctl.openMenu({ name, x: p.x, y: p.y + 2, dropdown: true, items });
  };
  const popAt = (e: React.MouseEvent, kind: NonNullable<Pop>["kind"]) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const host = ref.current!.closest(".xl")!.getBoundingClientRect();
    const k = (ref.current!.offsetWidth || 1) / (ref.current!.getBoundingClientRect().width || 1);
    setPop((p) => (p?.kind === kind ? null : { kind, x: (r.left - host.left) * k, y: (r.bottom - host.top) * k + 2 }));
  };
  const props: TabProps = { id, w, ctl, note, below, popAt, level, toDesign, last };
  let body: ReactNode = null;
  switch (tab) {
    case "home":
      body = <HomeTab {...props} />;
      break;
    case "insert":
      body = <InsertTab {...props} />;
      break;
    case "layout":
      body = <LayoutTab {...props} />;
      break;
    case "review":
      body = <ReviewTab {...props} />;
      break;
    case "view":
      body = <ViewTab {...props} />;
      break;
    case "tableDesign":
      body = <TableDesignTab {...props} />;
      break;
    case "tableLayout":
      body = <TableLayoutTab {...props} />;
      break;
    case "headerFooter":
      body = <HeaderFooterTab {...props} />;
      break;
    default:
      body = <OtherTab tab={tab} {...props} />;
  }
  return (
    <div className="xl-ribbon-wrap">
      <div className="xl-ribbon" ref={ref} data-level={level} data-sim={`word.ribbon.${tab}`}>
        {body}
        <button className="xl-rb-collapse" aria-label="Ribbon display options" onClick={() => note("Ribbon display options", "These choose whether the ribbon is always shown, shown as tabs only, or hidden until you need it.")}>
          {XI.chevron(9)}
        </button>
      </div>
      {pop && (
        <>
          <div className="xl-pop-back" onPointerDown={() => setPop(null)} />
          <div className="xl-pop" style={{ left: pop.x, top: pop.y }} data-sim={`word.pop.${pop.kind}`}>
            {pop.kind === "font" && (
              <Palette
                prefix="word.colour"
                pick={(c) => {
                  setPop(null);
                  if (c) setLast((l) => ({ ...l, font: c }));
                  wd.setFmt(id, "color", c);
                }}
                auto="Automatic"
              />
            )}
            {pop.kind === "hl" && (
              <div className="xl-palette wd-hlpal">
                <div className="xl-pal-grid wd-hl-grid">
                  {HIGHLIGHTS.map((c) => (
                    <button
                      key={c}
                      className="xl-sw"
                      style={{ background: c }}
                      title={c}
                      data-sim={`word.highlight.${c}`}
                      onClick={() => {
                        setPop(null);
                        setLast((l) => ({ ...l, hl: c }));
                        wd.setFmt(id, "hl", c);
                      }}
                    />
                  ))}
                </div>
                <button className="xl-pal-wide" data-sim="word.highlight.none" onClick={() => (setPop(null), wd.setFmt(id, "hl", null))}>
                  No Colour
                </button>
              </div>
            )}
            {pop.kind === "styles" && (
              <div className="wd-stylepop">
                <div className="wd-gallery wd-gallery-big">
                  {GALLERY.map((s) => (
                    <StyleTile key={s} name={s} on={paraOf(w.doc, w.sel.f.p)?.style === s} pick={() => (setPop(null), wd.style(id, s))} />
                  ))}
                </div>
                <button className="xl-pal-wide" onClick={() => (setPop(null), wd.clearFormatting(id))}>
                  Clear Formatting
                </button>
                <button className="xl-pal-wide" onClick={() => (setPop(null), note("Apply Styles", "The Apply Styles box lets you type a style's name. The gallery above holds the styles everyday documents use."))}>
                  Apply Styles...
                </button>
              </div>
            )}
            {pop.kind === "table" && <GridPicker pick={(r, c) => (setPop(null), wd.insertTable(id, r, c, "grid"))} more={() => (setPop(null), wd.setDialog(id, { kind: "table", rows: 2, cols: 5 }))} />}
          </div>
        </>
      )}
    </div>
  );
}

function Palette({ pick, prefix, auto }: { pick: (c: string | null) => void; prefix: string; auto: string }) {
  return (
    <div className="xl-palette">
      <button className="xl-pal-wide" data-sim={`${prefix}.auto`} onClick={() => pick(null)}>
        <i style={{ background: "#000" }} /> {auto}
      </button>
      <div className="xl-pal-h">Theme Colours</div>
      <div className="xl-pal-grid">
        {THEME[0].map((c) => (
          <button key={c} className="xl-sw" style={{ background: c }} title={c} data-sim={`${prefix}.${c}`} onClick={() => pick(c)} />
        ))}
      </div>
      <div className="xl-pal-grid xl-pal-tints">
        {THEME.slice(1)
          .flat()
          .map((c, i) => (
            <button key={`${c}${i}`} className="xl-sw" style={{ background: c }} title={c} onClick={() => pick(c)} />
          ))}
      </div>
      <div className="xl-pal-h">Standard Colours</div>
      <div className="xl-pal-grid">
        {STANDARD.map((c) => (
          <button key={c} className="xl-sw" style={{ background: c }} title={c} data-sim={`${prefix}.${c}`} onClick={() => pick(c)} />
        ))}
      </div>
    </div>
  );
}

function StyleTile({ name, on, pick }: { name: StyleName; on: boolean; pick: () => void }) {
  return (
    <button className="wd-style" data-on={on || undefined} data-style={name} data-sim={`word.style.${name}`} title={name} onClick={pick}>
      <span className="wd-style-sample" style={{ fontFamily: STYLE_FONT[name] ? `"${STYLE_FONT[name]}", var(--wd-body)` : undefined }}>
        AaBbCcDd
      </span>
      <span className="wd-style-name">{name === "List Paragraph" ? "List Para..." : name}</span>
    </button>
  );
}

/** Insert > Table: the grid of squares. */
function GridPicker({ pick, more }: { pick: (r: number, c: number) => void; more: () => void }) {
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);
  return (
    <div className="wd-grid">
      <div className="wd-grid-h">{hover ? `${hover.c} x ${hover.r} Table` : "Insert Table"}</div>
      <div className="wd-grid-cells" onPointerLeave={() => setHover(null)}>
        {Array.from({ length: 8 }, (_, r) =>
          Array.from({ length: 10 }, (_, c) => (
            <button
              key={`${r}-${c}`}
              data-sim={`word.tableGrid.${r + 1}x${c + 1}`}
              data-on={(hover && r < hover.r && c < hover.c) || undefined}
              aria-label={`${c + 1} by ${r + 1} table`}
              onPointerEnter={() => setHover({ r: r + 1, c: c + 1 })}
              onClick={() => pick(r + 1, c + 1)}
            />
          )),
        )}
      </div>
      <div className="wd-grid-sep" />
      <button className="xl-pal-wide" data-sim="word.insertTableDialog" onClick={more}>
        {WI.table(16)} Insert Table...
      </button>
    </div>
  );
}

/* ---------- Home ---------- */

function HomeTab({ id, w, ctl, note, below, popAt, level, toDesign, last }: TabProps) {
  const wd = ctl.word;
  const f = { ...fmtAt(w.doc, w.sel), ...(w.pending ?? {}) };
  const p = paraOf(w.doc, w.sel.f.p);
  const style = p?.style ?? "Normal";
  const size = f.size ?? STYLE_SIZE[style];
  const font = f.font ?? STYLE_FONT[style] ?? "Aptos";
  const pasteMenu: MenuItem[] = [
    { id: "p.keep", label: "Keep Source Formatting", run: () => wd.paste(id, "keep") },
    { id: "p.text", label: "Keep Text Only", run: () => wd.paste(id, "text") },
    { id: "s1", sep: true },
    { id: "p.special", label: "Paste Special...", run: () => note("Paste Special", "Paste Special chooses how a copied thing arrives, for example as a picture. Keep Text Only, in this list, pastes plain words with no formatting.") },
  ];
  const lineMenu: MenuItem[] = [1, 1.15, 1.5, 2, 2.5, 3].map((n) => ({ id: `ls.${n}`, label: n.toFixed(1).replace(".0", ".0"), checked: (p?.spacing ?? 1.15) === n, run: () => wd.spacing(id, n) }));
  return (
    <>
      {level < 3 && (
        <Group label="Undo" sim="word.group.undo">
          <div className="xl-col">
            <Small icon={XI.undo(16)} sim="word.rb.undo" title="Undo (Ctrl+Z)" onClick={() => wd.undo(id)} disabled={!w.undo.length} />
            <Small icon={XI.redo(16)} sim="word.rb.redo" title="Redo (Ctrl+Y)" onClick={() => wd.redo(id)} disabled={!w.redo.length} />
          </div>
        </Group>
      )}
      <Group label="Clipboard" sim="word.group.clipboard" launch={() => note("Clipboard", "The Clipboard pane keeps the last things you copied, so you can paste an older one.")}>
        <Big icon={XI.paste(32)} label="Paste" sim="word.rb.paste" onClick={() => wd.paste(id)} drop={(e) => below(e, pasteMenu, "word.paste")} />
        <div className="xl-col">
          <Small icon={XI.cut(16)} sim="word.rb.cut" title="Cut (Ctrl+X)" label={level < 2 ? "Cut" : undefined} onClick={() => wd.copy(id, true)} />
          <Small icon={XI.copy(16)} sim="word.rb.copy" title="Copy (Ctrl+C)" label={level < 2 ? "Copy" : undefined} onClick={() => wd.copy(id)} />
          <Small icon={XI.painter(16)} sim="word.rb.painter" title="Format Painter" label={level < 2 ? "Format Painter" : undefined} on={!!w.painter} onClick={() => wd.startPainter(id)} />
        </div>
      </Group>
      <Group label="Font" sim="word.group.font" launch={() => note("Font", "The Font box holds every letter setting in one place: font, size, colour, underline style and effects such as small capitals.")}>
        <div className="xl-col xl-col-font">
          <div className="xl-row">
            <Combo ctl={ctl} toDesign={toDesign} sim="word.rb.fontName" value={font} width={124} items={WORD_FONTS} onPick={(v) => wd.setFmt(id, "font", v === "Aptos" ? null : v)} />
            <Combo
              ctl={ctl}
              toDesign={toDesign}
              sim="word.rb.fontSize"
              value={String(size)}
              width={46}
              items={SIZES.map(String)}
              onPick={(v) => {
                const n = Number(v);
                if (n > 0 && n <= 1638) wd.setFmt(id, "size", n);
              }}
            />
            <Small icon={XI.growFont(16)} sim="word.rb.growFont" title="Increase Font Size (Ctrl+])" onClick={() => wd.growFont(id, 1)} />
            <Small icon={XI.shrinkFont(16)} sim="word.rb.shrinkFont" title="Decrease Font Size (Ctrl+[)" onClick={() => wd.growFont(id, -1)} />
            {level < 4 && <Small icon={WI.changeCase(16)} sim="word.rb.changeCase" title="Change Case" drop={(e) => below(e, [{ id: "cc", label: "Sentence case.", run: () => note("Change Case", "Change Case retypes the selected words in capitals, small letters or Sentence case, so you do not have to type them again.") }], "word.changeCase")} />}
            <Small icon={WI.clearFmt(16)} sim="word.rb.clearFormatting" title="Clear All Formatting" onClick={() => wd.clearFormatting(id)} />
          </div>
          <div className="xl-row">
            <Small icon={XI.bold(16)} sim="word.rb.bold" title="Bold (Ctrl+B)" on={!!f.b} onClick={() => wd.toggle(id, "b")} />
            <Small icon={XI.italic(16)} sim="word.rb.italic" title="Italic (Ctrl+I)" on={!!f.i} onClick={() => wd.toggle(id, "i")} />
            <Small icon={XI.underline(16)} sim="word.rb.underline" title="Underline (Ctrl+U)" on={!!f.u} onClick={() => wd.toggle(id, "u")} drop={(e) => below(e, [{ id: "u1", label: "Underline", run: () => wd.toggle(id, "u") }], "word.underline")} />
            <Small icon={WI.strike(16)} sim="word.rb.strike" title="Strikethrough" on={!!f.strike} onClick={() => wd.toggle(id, "strike")} />
            {level < 4 && <Small icon={WI.sub(16)} sim="word.rb.sub" title="Subscript (Ctrl+=)" onClick={() => note("Subscript", "Subscript makes small letters below the line, as in H2O.")} />}
            {level < 4 && <Small icon={WI.sup(16)} sim="word.rb.sup" title="Superscript (Ctrl+Shift++)" onClick={() => note("Superscript", "Superscript makes small letters above the line, as in 1st.")} />}
            <span className="xl-vsep" />
            <Small icon={WI.highlight(last.hl, 16)} sim="word.rb.highlight" title="Text Highlight Colour" onClick={() => wd.setFmt(id, "hl", last.hl)} drop={(e) => popAt(e, "hl")} />
            <Small icon={XI.fontColor(last.font, 16)} sim="word.rb.fontColor" title="Font Colour" onClick={() => wd.setFmt(id, "color", last.font)} drop={(e) => popAt(e, "font")} />
          </div>
        </div>
      </Group>
      <Group label="Paragraph" sim="word.group.paragraph" launch={() => note("Paragraph", "The Paragraph box sets indents and the space before and after paragraphs exactly, in centimetres and points.")}>
        <div className="xl-col">
          <div className="xl-row">
            <Small icon={WI.bullets(16)} sim="word.rb.bullets" title="Bullets" on={p?.list?.kind === "bullet"} onClick={() => wd.list(id, "bullet")} drop={(e) => below(e, [{ id: "b1", label: "Round bullet", run: () => wd.list(id, "bullet") }, { id: "b0", label: "None", run: () => p?.list?.kind === "bullet" && wd.list(id, "bullet") }], "word.bullets")} />
            <Small icon={WI.numbering(16)} sim="word.rb.numbering" title="Numbering" on={p?.list?.kind === "number"} onClick={() => wd.list(id, "number")} drop={(e) => below(e, [{ id: "n1", label: "1. 2. 3.", run: () => wd.list(id, "number") }, { id: "n0", label: "None", run: () => p?.list?.kind === "number" && wd.list(id, "number") }], "word.numbering")} />
            {level < 4 && <Small icon={WI.multilevel(16)} sim="word.rb.multilevel" title="Multilevel List" onClick={() => note("Multilevel List", "A multilevel list has sub-points under points, such as 1, then a, then i. Press Tab at the start of a list item to move it down a level.")} />}
            <span className="xl-vsep" />
            <Small icon={XI.indentDec(16)} sim="word.rb.indentDec" title="Decrease Indent" onClick={() => wd.indent(id, -1)} />
            <Small icon={XI.indentInc(16)} sim="word.rb.indentInc" title="Increase Indent" onClick={() => wd.indent(id, 1)} />
          </div>
          <div className="xl-row">
            <Small icon={XI.alignLeft(16)} sim="word.rb.alignLeft" title="Align Left (Ctrl+L)" on={!p?.align || p.align === "left"} onClick={() => wd.align(id, "left")} />
            <Small icon={XI.alignCenter(16)} sim="word.rb.alignCenter" title="Centre (Ctrl+E)" on={p?.align === "center"} onClick={() => wd.align(id, "center")} />
            <Small icon={XI.alignRight(16)} sim="word.rb.alignRight" title="Align Right (Ctrl+R)" on={p?.align === "right"} onClick={() => wd.align(id, "right")} />
            <Small icon={WI.justify(16)} sim="word.rb.justify" title="Justify (Ctrl+J)" on={p?.align === "justify"} onClick={() => wd.align(id, "justify")} />
            <span className="xl-vsep" />
            <Small icon={WI.lineSpacing(16)} sim="word.rb.lineSpacing" title="Line and Paragraph Spacing" drop={(e) => below(e, lineMenu, "word.lineSpacing")} />
            {level < 4 && <Small icon={WI.shading(16)} sim="word.rb.shading" title="Shading" onClick={() => note("Shading", "Shading colours the background behind a paragraph or table cell.")} />}
          </div>
        </div>
      </Group>
      <Group label="Styles" sim="word.group.styles" launch={() => note("Styles", "The Styles pane lists every style in the document. Change a style once and every paragraph in that style changes with it.")}>
        {level < 2 ? (
          <div className="wd-gallery" data-sim="word.styles">
            {GALLERY.slice(0, level < 1 ? 6 : 4).map((s) => (
              <StyleTile key={s} name={s} on={style === s} pick={() => wd.style(id, s)} />
            ))}
            <button className="wd-gal-more" data-sim="word.styles.more" aria-label="More styles" onClick={(e) => popAt(e, "styles")}>
              {XI.chevron(9)}
            </button>
          </div>
        ) : (
          <Big icon={WI.styles(32)} label="Styles" sim="word.styles.more" drop={(e) => popAt(e, "styles")} />
        )}
      </Group>
      <Group label="Editing" sim="word.group.editing">
        <div className="xl-col">
          <Small icon={WI.find(16)} sim="word.rb.find" label="Find" title="Find (Ctrl+F)" onClick={() => wd.setPane(id, "nav")} drop={(e) => below(e, [{ id: "f1", label: "Find", shortcut: "Ctrl+F", run: () => wd.setPane(id, "nav") }, { id: "f2", label: "Advanced Find...", run: () => wd.openReplace(id, "find") }], "word.find")} />
          <Small icon={WI.replace(16)} sim="word.rb.replace" label="Replace" title="Replace (Ctrl+H)" onClick={() => wd.openReplace(id, "replace")} />
          <Small icon={WI.select(16)} sim="word.rb.select" label="Select" drop={(e) => below(e, [{ id: "sa", label: "Select All", shortcut: "Ctrl+A", run: () => wd.selectAll(id) }], "word.select")} />
        </div>
      </Group>
      {level < 5 && (
        <Group label="Voice" sim="word.group.voice">
          <Big icon={WI.dictate(32)} label="Dictate" sim="word.rb.dictate" onClick={() => note("Dictate", "Dictate types what you say into the microphone. It needs a microphone and an internet connection.")} />
        </Group>
      )}
      <Group label="Editor" sim="word.group.editor">
        <Big icon={WI.editor(32)} label="Editor" sim="word.rb.editor" onClick={() => wd.openEditor(id)} />
      </Group>
      {level < 4 && (
        <Group label="Add-ins" sim="word.group.addins">
          <Big icon={WI.addins(32)} label="Add-ins" sim="word.rb.addins" onClick={() => note("Add-ins", "Add-ins are extra tools from other companies. Your IT team chooses which ones you can use.")} />
        </Group>
      )}
      {level < 3 && (
        <Group label="" sim="word.group.copilot">
          <Big icon={WI.copilot(32)} label="Copilot" sim="word.rb.copilot" onClick={() => note("Copilot", "Copilot is Microsoft's AI helper. It can draft and summarise, but you are still responsible for checking every word it writes against the source.")} />
        </Group>
      )}
    </>
  );
}

/* ---------- Insert ---------- */

function InsertTab({ id, ctl, note, below, popAt, level }: TabProps) {
  const wd = ctl.word;
  const hfMenu = (zone: "header" | "footer"): MenuItem[] => [
    { id: `${zone}.blank`, label: "Blank", run: () => wd.editZone(id, zone) },
    { id: `${zone}.edit`, label: zone === "header" ? "Edit Header" : "Edit Footer", run: () => wd.editZone(id, zone) },
  ];
  return (
    <>
      <Group label="Pages" sim="word.group.pages">
        {level < 3 ? (
          <div className="xl-col">
            <Small icon={WI.coverPage(16)} sim="word.rb.coverPage" label="Cover Page" drop={() => note("Cover Page", "A cover page is a ready-made first page with a big title, for reports.")} />
            <Small icon={WI.blankPage(16)} sim="word.rb.blankPage" label="Blank Page" onClick={() => wd.pageBreak(id)} />
            <Small icon={WI.pageBreak(16)} sim="word.rb.pageBreak" label="Page Break" onClick={() => wd.pageBreak(id)} />
          </div>
        ) : (
          <Big icon={WI.pageBreak(32)} label="Page Break" sim="word.rb.pageBreak" onClick={() => wd.pageBreak(id)} />
        )}
      </Group>
      <Group label="Tables" sim="word.group.tables">
        <Big icon={WI.table(32)} label="Table" sim="word.rb.table" drop={(e) => popAt(e, "table")} />
      </Group>
      <Group label="Illustrations" sim="word.group.illustrations">
        <Big icon={WI.picture(32)} label="Pictures" sim="word.rb.pictures" drop={(e) => below(e, [{ id: "pic.device", label: "This Device...", run: () => wd.pictureDialog(id) }, { id: "pic.stock", label: "Stock Images...", run: () => note("Stock Images", "Stock images are photos Microsoft lets you use in your documents.") }, { id: "pic.online", label: "Online Pictures...", run: () => note("Online Pictures", "Online Pictures searches the web. Only use pictures you have the right to use.") }], "word.pictures")} />
        {level < 3 && <Big icon={WI.shapes(32)} label="Shapes" sim="word.rb.shapes" drop={() => note("Shapes", "Shapes are lines, arrows and boxes you draw on the page.")} />}
      </Group>
      {level < 4 && (
        <Group label="Links" sim="word.group.links">
          <Big icon={WI.link(32)} label="Link" sim="word.rb.link" onClick={() => note("Link", "A link takes the reader to a web page or another file. Select the words first, then choose Link.")} />
        </Group>
      )}
      <Group label="Comments" sim="word.group.comments">
        <Big icon={WI.comment(32)} label="Comment" sim="word.rb.insertComment" onClick={() => wd.newComment(id)} />
      </Group>
      <Group label="Header & Footer" sim="word.group.headerFooter">
        <Big icon={WI.header(32)} label="Header" sim="word.rb.header" drop={(e) => below(e, hfMenu("header"), "word.header")} />
        <Big icon={WI.footer(32)} label="Footer" sim="word.rb.footer" drop={(e) => below(e, hfMenu("footer"), "word.footer")} />
        <Big icon={WI.pageNumber(32)} label="Page Number" sim="word.rb.pageNumber" drop={(e) => below(e, [{ id: "pn.top", label: "Top of Page", run: () => wd.pageNumber(id, "header") }, { id: "pn.bottom", label: "Bottom of Page", run: () => wd.pageNumber(id, "footer") }], "word.pageNumber")} />
      </Group>
      <Group label="Text" sim="word.group.text">
        <Big icon={WI.textBox(32)} label="Text Box" sim="word.rb.textBox" drop={() => note("Text Box", "A text box is a box of words you can place anywhere on the page.")} />
        <div className="xl-col">
          <Small icon={WI.dateTime(16)} sim="word.rb.dateTime" label={level < 2 ? "Date & Time" : undefined} title="Date & Time" onClick={() => wd.setDialog(id, { kind: "date", pick: 2 })} />
        </div>
      </Group>
      {level < 4 && (
        <Group label="Symbols" sim="word.group.symbols">
          <Big icon={WI.symbol(32)} label="Symbol" sim="word.rb.symbol" drop={() => note("Symbol", "Symbol inserts characters that are not on the keyboard, such as the euro sign or a tick.")} />
        </Group>
      )}
    </>
  );
}

/* ---------- Layout ---------- */

function LayoutTab({ id, w, ctl, note, below }: TabProps) {
  const wd = ctl.word;
  const m = w.doc.page.margins;
  return (
    <>
      <Group label="Page Setup" sim="word.group.pageSetup" launch={() => note("Page Setup", "Page Setup sets the margins, paper size and orientation exactly.")}>
        <Big
          icon={WI.margins(32)}
          label="Margins"
          sim="word.rb.margins"
          drop={(e) =>
            below(
              e,
              [
                { id: "m.normal", label: "Normal: Top 2.54 cm, Left 2.54 cm", checked: m === "normal", run: () => wd.margins(id, "normal") },
                { id: "m.narrow", label: "Narrow: Top 1.27 cm, Left 1.27 cm", checked: m === "narrow", run: () => wd.margins(id, "narrow") },
                { id: "m.moderate", label: "Moderate: Top 2.54 cm, Left 1.91 cm", checked: m === "moderate", run: () => wd.margins(id, "moderate") },
                { id: "m.wide", label: "Wide: Top 2.54 cm, Left 5.08 cm", checked: m === "wide", run: () => wd.margins(id, "wide") },
              ],
              "word.margins",
            )
          }
        />
        <Big
          icon={WI.orientation(32)}
          label="Orientation"
          sim="word.rb.orientation"
          drop={(e) =>
            below(
              e,
              [
                { id: "o.portrait", label: "Portrait", checked: w.doc.page.orient === "portrait", run: () => wd.orientation(id, "portrait") },
                { id: "o.landscape", label: "Landscape", checked: w.doc.page.orient === "landscape", run: () => wd.orientation(id, "landscape") },
              ],
              "word.orientation",
            )
          }
        />
        <Big icon={WI.size(32)} label="Size" sim="word.rb.size" drop={(e) => below(e, [{ id: "a4", label: "A4 (21 cm x 29.7 cm)", checked: true, run: () => undefined }, { id: "a5", label: "A5", run: () => note("Size", "A5 is half of A4. Northfield letters and forms use A4.") }], "word.size")} />
        <Big icon={WI.columns(32)} label="Columns" sim="word.rb.columns" drop={() => note("Columns", "Columns put text side by side, as in a newsletter.")} />
        <div className="xl-col">
          <Small icon={WI.pageBreak(16)} sim="word.rb.breaks" label="Breaks" drop={(e) => below(e, [{ id: "br.page", label: "Page", run: () => wd.pageBreak(id) }], "word.breaks")} />
        </div>
      </Group>
      <Group label="Paragraph" sim="word.group.layoutPara">
        <div className="xl-col">
          <Small icon={XI.indentInc(16)} sim="word.rb.layoutIndent" label="Indent" onClick={() => wd.indent(id, 1)} />
          <Small icon={WI.lineSpacing(16)} sim="word.rb.layoutSpacing" label="Spacing" drop={(e) => below(e, [1, 1.15, 1.5, 2].map((n) => ({ id: `sp${n}`, label: `${n.toFixed(2)}`, run: () => wd.spacing(id, n) })), "word.spacing")} />
        </div>
      </Group>
    </>
  );
}

/* ---------- Review ---------- */

function ReviewTab({ id, w, ctl, note, below, level }: TabProps) {
  const wd = ctl.word;
  const markupLabel = w.markup === "all" ? "All Markup" : w.markup === "simple" ? "Simple Markup" : "No Markup";
  const acceptMenu: MenuItem[] = [
    { id: "acc.next", label: "Accept and Move to Next", run: () => wd.resolve(id, true, "this") },
    { id: "acc.this", label: "Accept This Change", run: () => wd.resolve(id, true, "this", false) },
    { id: "acc.all", label: "Accept All Changes", run: () => wd.resolve(id, true, "all") },
    { id: "acc.allStop", label: "Accept All Changes and Stop Tracking", run: () => wd.resolve(id, true, "allStop") },
  ];
  const rejectMenu: MenuItem[] = [
    { id: "rej.next", label: "Reject and Move to Next", run: () => wd.resolve(id, false, "this") },
    { id: "rej.this", label: "Reject Change", run: () => wd.resolve(id, false, "this", false) },
    { id: "rej.all", label: "Reject All Changes", run: () => wd.resolve(id, false, "all") },
    { id: "rej.allStop", label: "Reject All Changes and Stop Tracking", run: () => wd.resolve(id, false, "allStop") },
  ];
  return (
    <>
      <Group label="Proofing" sim="word.group.proofing">
        <Big icon={WI.spelling(32)} label={level < 3 ? "Spelling & Grammar" : "Editor"} sim="word.rb.spelling" onClick={() => wd.openEditor(id)} />
        {level < 2 && <Big icon={WI.thesaurus(32)} label="Thesaurus" sim="word.rb.thesaurus" onClick={() => note("Thesaurus", "The Thesaurus suggests words that mean the same, for when you have used one word too often.")} />}
        {level < 3 && <Big icon={WI.wordCount(32)} label="Word Count" sim="word.rb.wordCount" onClick={() => note("Word Count", `This document has ${w.doc.blocks.length} paragraphs and tables. Word Count shows the words, characters and pages, for forms with a limit.`)} />}
      </Group>
      <Group label="Comments" sim="word.group.reviewComments">
        <Big icon={WI.newComment(32)} label="New Comment" sim="word.rb.newComment" onClick={() => wd.newComment(id)} />
        <div className="xl-col">
          <Small icon={WI.deleteComment(16)} sim="word.rb.deleteComment" title="Delete" label={level < 2 ? "Delete" : undefined} disabled={!w.doc.comments.length} onClick={() => w.doc.comments[0] && wd.deleteComment(id, w.doc.comments[w.doc.comments.length - 1].id)} />
          <Small icon={WI.prevComment(16)} sim="word.rb.prevComment" title="Previous" label={level < 2 ? "Previous" : undefined} disabled={!w.doc.comments.length} onClick={() => wd.setPane(id, "comments")} />
          <Small icon={WI.nextComment(16)} sim="word.rb.nextComment" title="Next" label={level < 2 ? "Next" : undefined} disabled={!w.doc.comments.length} onClick={() => wd.setPane(id, "comments")} />
        </div>
        {level < 3 && <Big icon={WI.showComments(32)} label="Show Comments" sim="word.rb.showComments" on={w.pane === "comments"} onClick={() => wd.setPane(id, "comments")} />}
      </Group>
      <Group label="Tracking" sim="word.group.tracking" launch={() => note("Track Changes Options", "These choose what Word marks up and how: insertions, deletions, formatting and the colours used for each reviewer.")}>
        <Big icon={WI.track(32)} label="Track Changes" sim="word.rb.trackChanges" on={w.doc.track} onClick={() => wd.toggleTrack(id)} drop={(e) => below(e, [{ id: "tc.everyone", label: "For Everyone", checked: w.doc.track, run: () => wd.toggleTrack(id) }, { id: "tc.lock", label: "Lock Tracking", run: () => note("Lock Tracking", "Lock Tracking needs a password to turn Track Changes off, so every change stays visible.") }], "word.trackMenu")} />
        <div className="xl-col">
          <button className="xl-combo xl-combo-nf wd-markup" data-sim="word.rb.markup" style={{ width: 128 }} onClick={(e) => below(e, [{ id: "mk.simple", label: "Simple Markup", checked: w.markup === "simple", run: () => wd.setMarkup(id, "simple") }, { id: "mk.all", label: "All Markup", checked: w.markup === "all", run: () => wd.setMarkup(id, "all") }, { id: "mk.none", label: "No Markup", checked: w.markup === "none", run: () => wd.setMarkup(id, "none") }], "word.markupMenu")}>
            {WI.markup(14)}
            <span>{markupLabel}</span>
            {XI.chevron(8)}
          </button>
          <Small icon={WI.showMarkup(16)} sim="word.rb.showMarkup" label="Show Markup" drop={(e) => below(e, [{ id: "sm.c", label: "Comments", checked: true, run: () => undefined }, { id: "sm.i", label: "Insertions and Deletions", checked: true, run: () => undefined }], "word.showMarkup")} />
          <Small icon={WI.reviewPane(16)} sim="word.rb.reviewingPane" label="Reviewing Pane" onClick={() => note("Reviewing Pane", "The Reviewing Pane lists every change and comment down the side, with who made it. The coloured marks in the document show the same changes.")} />
        </div>
      </Group>
      <Group label="Changes" sim="word.group.changes">
        <Big icon={WI.accept(32)} label="Accept" sim="word.rb.accept" onClick={() => wd.resolve(id, true, "this")} drop={(e) => below(e, acceptMenu, "word.acceptMenu")} />
        <Big icon={WI.reject(32)} label="Reject" sim="word.rb.reject" onClick={() => wd.resolve(id, false, "this")} drop={(e) => below(e, rejectMenu, "word.rejectMenu")} />
        <div className="xl-col">
          <Small icon={WI.prevChange(16)} sim="word.rb.prevChange" label="Previous" onClick={() => wd.nextChange(id, -1)} />
          <Small icon={WI.nextChange(16)} sim="word.rb.nextChange" label="Next" onClick={() => wd.nextChange(id, 1)} />
        </div>
      </Group>
      {level < 2 && (
        <Group label="Compare" sim="word.group.compare">
          <Big icon={WI.compare(32)} label="Compare" sim="word.rb.compare" drop={() => note("Compare", "Compare shows the differences between two versions of a document as tracked changes.")} />
        </Group>
      )}
      {level < 3 && (
        <Group label="Protect" sim="word.group.protect">
          <Big icon={WI.protect(32)} label="Restrict Editing" sim="word.rb.restrict" onClick={() => note("Restrict Editing", "Restrict Editing stops other people changing parts of a document, for example so a form can only be filled in.")} />
        </Group>
      )}
    </>
  );
}

/* ---------- View ---------- */

function ViewTab({ id, w, ctl, note }: TabProps) {
  const wd = ctl.word;
  return (
    <>
      <Group label="Views" sim="word.group.views">
        <Big icon={WI.readMode(32)} label="Read Mode" sim="word.rb.readMode" onClick={() => note("Read Mode", "Read Mode shows the document full screen for reading, with no ribbon. Press Esc to come back.")} />
        <Big icon={WI.printLayout(32)} label="Print Layout" sim="word.rb.printLayout" on onClick={() => undefined} />
        <Big icon={WI.webLayout(32)} label="Web Layout" sim="word.rb.webLayout" onClick={() => note("Web Layout", "Web Layout shows the document as a web page, without page breaks.")} />
      </Group>
      <Group label="Show" sim="word.group.show">
        <div className="xl-col wd-checks">
          <label onClick={() => note("Ruler", "The ruler shows the margins and tab stops above the page.")}>
            <input type="checkbox" readOnly checked={false} /> Ruler
          </label>
          <label onClick={() => note("Gridlines", "Gridlines draw a grid on the page to line things up. They do not print.")}>
            <input type="checkbox" readOnly checked={false} /> Gridlines
          </label>
          <label data-sim="word.rb.navPane" onClick={() => wd.setPane(id, "nav")}>
            <input type="checkbox" readOnly checked={w.pane === "nav"} /> Navigation Pane
          </label>
        </div>
      </Group>
      <Group label="Zoom" sim="word.group.zoom">
        <Big icon={XI.zoom(32)} label="Zoom" sim="word.rb.zoom" onClick={() => wd.setZoom(id, w.zoom === 100 ? 120 : 100)} />
        <Big icon={WI.printLayout(32)} label="100%" sim="word.rb.zoom100" onClick={() => wd.setZoom(id, 100)} />
      </Group>
    </>
  );
}

/* ---------- contextual tabs ---------- */

function TableDesignTab({ id, w, ctl, note }: TabProps) {
  const wd = ctl.word;
  const where = whereOf(w.doc, w.sel.f.p);
  const t = where ? w.doc.blocks[where.i] : undefined;
  const header = t?.kind === "table" && !!t.header;
  return (
    <>
      <Group label="Table Style Options" sim="word.group.tableOptions">
        <div className="xl-col wd-checks">
          <label data-sim="word.rb.headerRow" onClick={() => wd.tableOp(id, "header")}>
            <input type="checkbox" readOnly checked={header} /> Header Row
          </label>
          <label onClick={() => note("Total Row", "Total Row formats the last row for totals.")}>
            <input type="checkbox" readOnly checked={false} /> Total Row
          </label>
          <label onClick={() => note("Banded Rows", "Banded Rows shades every other row, so long tables are easier to read.")}>
            <input type="checkbox" readOnly checked /> Banded Rows
          </label>
        </div>
      </Group>
      <Group label="Table Styles" sim="word.group.tableStyles">
        <div className="wd-tstyles">
          {["#FFFFFF", "#D9E2F3", "#DEEAF6", "#E2EFD9"].map((c, i) => (
            <button key={c} className="wd-tstyle" title={i ? "Grid Table" : "Plain Table"} onClick={() => note("Table Styles", "Table styles colour the whole table in one click. The table keeps its rows and columns.")}>
              <svg width="54" height="38" viewBox="0 0 54 38" aria-hidden="true">
                <rect x="0.5" y="0.5" width="53" height="37" fill={c} stroke="#a6a6a6" />
                <rect x="1" y="1" width="52" height="8" fill={i ? "#4472C4" : "#fff"} />
                {[9, 18, 27].map((y) => (
                  <line key={y} x1="1" x2="53" y1={y} y2={y} stroke="#a6a6a6" strokeWidth="0.6" />
                ))}
                {[18, 36].map((x) => (
                  <line key={x} y1="1" y2="37" x1={x} x2={x} stroke="#a6a6a6" strokeWidth="0.6" />
                ))}
              </svg>
            </button>
          ))}
        </div>
      </Group>
    </>
  );
}

function TableLayoutTab({ id, ctl, below }: TabProps) {
  const wd = ctl.word;
  return (
    <>
      <Group label="Rows & Columns" sim="word.group.rowsCols">
        <Big
          icon={XI.deleteCells(32)}
          label="Delete"
          sim="word.rb.tableDelete"
          drop={(e) =>
            below(
              e,
              [
                { id: "td.col", label: "Delete Columns", run: () => wd.tableOp(id, "delCol") },
                { id: "td.row", label: "Delete Rows", run: () => wd.tableOp(id, "delRow") },
                { id: "td.table", label: "Delete Table", run: () => wd.tableOp(id, "delTable") },
              ],
              "word.tableDelete",
            )
          }
        />
        <Big icon={XI.insertCells(32)} label="Insert Above" sim="word.rb.rowAbove" onClick={() => wd.tableOp(id, "rowAbove")} />
        <div className="xl-col">
          <Small icon={XI.insertCells(16)} sim="word.rb.rowBelow" label="Insert Below" onClick={() => wd.tableOp(id, "rowBelow")} />
          <Small icon={XI.insertCells(16)} sim="word.rb.colLeft" label="Insert Left" onClick={() => wd.tableOp(id, "colLeft")} />
          <Small icon={XI.insertCells(16)} sim="word.rb.colRight" label="Insert Right" onClick={() => wd.tableOp(id, "colRight")} />
        </div>
      </Group>
    </>
  );
}

function HeaderFooterTab({ id, w, ctl, below }: TabProps) {
  const wd = ctl.word;
  return (
    <>
      <Group label="Header & Footer" sim="word.group.hf">
        <Big icon={WI.header(32)} label="Header" sim="word.rb.hfHeader" onClick={() => wd.editZone(id, "header")} />
        <Big icon={WI.footer(32)} label="Footer" sim="word.rb.hfFooter" onClick={() => wd.editZone(id, "footer")} />
        <Big icon={WI.pageNumber(32)} label="Page Number" sim="word.rb.hfPageNumber" drop={(e) => below(e, [{ id: "pn.top", label: "Top of Page", run: () => wd.pageNumber(id, "header") }, { id: "pn.bottom", label: "Bottom of Page", run: () => wd.pageNumber(id, "footer") }], "word.hfPageNumber")} />
      </Group>
      <Group label="Insert" sim="word.group.hfInsert">
        <Big icon={WI.dateTime(32)} label="Date & Time" sim="word.rb.hfDate" onClick={() => wd.setDialog(id, { kind: "date", pick: 2 })} />
      </Group>
      <Group label="Close" sim="word.group.hfClose">
        <Big
          icon={
            <span className="wd-closehf" aria-hidden="true">
              &#10005;
            </span>
          }
          label="Close Header and Footer"
          sim="word.rb.closeHeader"
          onClick={() => wd.editZone(id, "body")}
        />
      </Group>
      <span hidden>{w.zone}</span>
    </>
  );
}

function OtherTab({ tab, note }: TabProps & { tab: WdTab }) {
  const info: Record<string, [string, string, string[]]> = {
    draw: ["Draw", "Draw lets you write and sketch on the page with a pen or your finger, on a touch screen.", ["Pens", "Eraser", "Lasso"]],
    design: ["Design", "Design changes the look of the whole document at once: the theme, colours and fonts.", ["Themes", "Colours", "Fonts", "Watermark", "Page Colour", "Page Borders"]],
    references: ["References", "References builds a table of contents from your headings, and adds footnotes and citations.", ["Table of Contents", "Insert Footnote", "Insert Citation", "Insert Caption"]],
    mailings: ["Mailings", "Mailings makes many letters or labels at once from a list of names and addresses (a mail merge).", ["Envelopes", "Labels", "Start Mail Merge", "Select Recipients"]],
    help: ["Help", "Help opens Microsoft's guides and shows you what is new in Word.", ["Help", "Contact Support", "Feedback", "Show Training"]],
  };
  const [title, body, buttons] = info[tab] ?? ["", "", []];
  return (
    <Group label={title} sim={`word.group.${tab}`}>
      {buttons.map((b) => (
        <Big key={b} icon={WI.blankPage(32)} label={b} sim={`word.rb.${tab}.${b}`} onClick={() => note(b, body)} />
      ))}
    </Group>
  );
}
