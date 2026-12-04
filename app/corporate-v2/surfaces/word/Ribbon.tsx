"use client";

/* Word's Home ribbon, Microsoft 365 for Windows, 2025-2026: the floating
 * white card under the tab row, groups Clipboard, Font, Paragraph, Styles,
 * Editing, Voice, Sensitivity, Add-ins, Editor and (with a Copilot licence)
 * Copilot. Layout and labels from Microsoft's own captures (Learn
 * "copilot-summary-word.png", support "Welcome to Copilot in Word"); groups
 * drop off from the right as the window narrows, Copilot stays. */

import type { ReactNode } from "react";
import { XI } from "@/app/desk-ready/v2/win11/excel/xlIcons";
import { CopilotMark, FontSizeGlyph, Wx } from "./icons";

const STYLE_TILES = [
  { name: "Normal", sample: "AaBbCcDd", css: { fontSize: 13 } },
  { name: "No Spacing", sample: "AaBbCcDd", css: { fontSize: 13 } },
  { name: "Heading 1", sample: "AaBbCc", css: { fontSize: 15, color: "#0f4761" } },
  { name: "Heading 2", sample: "AaBbCcE", css: { fontSize: 13.5, color: "#0f4761" } },
  { name: "Title", sample: "AaB", css: { fontSize: 21, fontFamily: "'Aptos Display', Aptos, 'Segoe UI', sans-serif" } },
];

function Group({ k, label, launch, children }: { k: string; label: string; launch?: boolean; children: ReactNode }) {
  return (
    <div className="wdx-group" data-k={k}>
      <div className="wdx-group-body">{children}</div>
      <div className="wdx-group-label">
        {label}
        {launch && <span className="wdx-launch">{XI.launcher(9)}</span>}
      </div>
    </div>
  );
}

function Big({ icon, label, drop, on, onClick, title }: { icon: ReactNode; label: ReactNode; drop?: boolean; on?: boolean; onClick?: () => void; title?: string }) {
  return (
    <button type="button" className="wdx-big" data-on={on || undefined} aria-pressed={on} onClick={onClick} title={title}>
      <span className="wdx-big-ico">{icon}</span>
      <span className="wdx-big-label">
        {label}
        {drop && <Wx n="chevron_down_12_regular" s={10} />}
      </span>
    </button>
  );
}

function Sm({ n, icon, title, drop, label }: { n?: string; icon?: ReactNode; title: string; drop?: boolean; label?: string }) {
  return (
    <span className="wdx-sm" title={title}>
      {icon ?? (n ? <Wx n={n} s={16} /> : null)}
      {label && <span className="wdx-sm-label">{label}</span>}
      {drop && <Wx n="chevron_down_12_regular" s={10} className="wdx-sm-chev" />}
    </span>
  );
}

function Combo({ v, w }: { v: string; w: number }) {
  return (
    <span className="wdx-combo" style={{ width: w }}>
      <span>{v}</span>
      <Wx n="chevron_down_12_regular" s={10} />
    </span>
  );
}

export function WordRibbon({ copilot, paneOpen, onCopilot }: { copilot: boolean; paneOpen: boolean; onCopilot: () => void }) {
  return (
    <div className="wdx-ribbon-wrap">
      <div className="wdx-ribbon" data-copilot={copilot || undefined}>
        <Group k="clipboard" label="Clipboard" launch>
          <Big icon={XI.paste(32)} label="Paste" drop />
          <div className="wdx-col wdx-col-3">
            <Sm n="cut_20_regular" title="Cut (Ctrl+X)" />
            <Sm n="copy_20_regular" title="Copy (Ctrl+C)" />
            <Sm n="paint_brush_20_regular" title="Format Painter" />
          </div>
        </Group>

        <Group k="font" label="Font" launch>
          <div className="wdx-col">
            <div className="wdx-row">
              <Combo v="Aptos (Body)" w={128} />
              <Combo v="12" w={44} />
              <Sm icon={<FontSizeGlyph up s={16} />} title="Increase Font Size (Ctrl+>)" />
              <Sm icon={<FontSizeGlyph up={false} s={16} />} title="Decrease Font Size (Ctrl+<)" />
              <Sm n="text_change_case_20_regular" title="Change Case" drop />
              <Sm n="text_clear_formatting_20_regular" title="Clear All Formatting" />
            </div>
            <div className="wdx-row">
              <Sm n="text_bold_20_regular" title="Bold (Ctrl+B)" />
              <Sm n="text_italic_20_regular" title="Italic (Ctrl+I)" />
              <Sm n="text_underline_20_regular" title="Underline (Ctrl+U)" drop />
              <Sm n="text_strikethrough_20_regular" title="Strikethrough" />
              <Sm n="text_subscript_20_regular" title="Subscript (Ctrl+=)" />
              <Sm n="text_superscript_20_regular" title="Superscript (Ctrl+Shift++)" />
              <i className="wdx-vsep" />
              <Sm n="text_effects_20_regular" title="Text Effects and Typography" drop />
              <Sm icon={<span className="wdx-swatch" data-c="hl"><Wx n="highlight_20_regular" s={16} /></span>} title="Text Highlight Colour" drop />
              <Sm icon={<span className="wdx-swatch" data-c="font"><Wx n="text_color_20_regular" s={16} /></span>} title="Font Colour" drop />
            </div>
          </div>
        </Group>

        <Group k="paragraph" label="Paragraph" launch>
          <div className="wdx-col">
            <div className="wdx-row">
              <Sm n="text_bullet_list_ltr_20_regular" title="Bullets" drop />
              <Sm n="text_number_list_ltr_20_regular" title="Numbering" drop />
              <Sm n="text_bullet_list_tree_20_regular" title="Multilevel List" drop />
              <i className="wdx-vsep" />
              <Sm n="text_indent_decrease_ltr_20_regular" title="Decrease Indent" />
              <Sm n="text_indent_increase_ltr_20_regular" title="Increase Indent" />
              <i className="wdx-vsep" />
              <Sm n="text_sort_ascending_20_regular" title="Sort" />
              <Sm n="text_paragraph_20_regular" title="Show/Hide ¶ (Ctrl+*)" />
            </div>
            <div className="wdx-row">
              <span className="wdx-sm" data-on="true" title="Align Left (Ctrl+L)">
                <Wx n="text_align_left_20_regular" s={16} />
              </span>
              <Sm n="text_align_center_20_regular" title="Centre (Ctrl+E)" />
              <Sm n="text_align_right_20_regular" title="Align Right (Ctrl+R)" />
              <Sm n="text_align_justify_20_regular" title="Justify (Ctrl+J)" />
              <i className="wdx-vsep" />
              <Sm n="text_line_spacing_20_regular" title="Line and Paragraph Spacing" drop />
              <i className="wdx-vsep" />
              <Sm n="paint_bucket_20_regular" title="Shading" drop />
              <Sm n="border_bottom_20_regular" title="Borders" drop />
            </div>
          </div>
        </Group>

        <Group k="styles" label="Styles" launch>
          <div className="wdx-gallery" aria-label="Styles">
            {STYLE_TILES.map((t, i) => (
              <span key={t.name} className="wdx-tile" data-on={i === 0 || undefined} title={t.name}>
                <span className="wdx-tile-s" style={t.css}>
                  {t.sample}
                </span>
                <span className="wdx-tile-n">{t.name}</span>
              </span>
            ))}
            <span className="wdx-gallery-more" aria-hidden="true">
              <Wx n="chevron_up_12_regular" s={9} />
              <Wx n="chevron_down_12_regular" s={9} />
              <Wx n="chevron_down_12_regular" s={9} />
            </span>
          </div>
          <span className="wdx-styles-btn">
            <Big icon={<Wx n="text_edit_style_20_regular" s={30} />} label="Styles" drop />
          </span>
        </Group>

        <Group k="editing" label="Editing">
          <div className="wdx-col wdx-col-3 wdx-editing-col">
            <Sm n="search_20_regular" title="Find (Ctrl+F)" label="Find" drop />
            <Sm n="arrow_swap_20_regular" title="Replace (Ctrl+H)" label="Replace" />
            <Sm n="cursor_20_regular" title="Select" label="Select" drop />
          </div>
          <span className="wdx-editing-btn">
            <Big icon={<Wx n="search_20_regular" s={30} />} label="Editing" drop />
          </span>
        </Group>

        <Group k="voice" label="Voice">
          <Big icon={<Wx n="mic_20_regular" s={30} style={{ color: "#185abd" }} />} label="Dictate" drop />
        </Group>

        <Group k="sensitivity" label="Sensitivity">
          <Big icon={<Wx n="shield_checkmark_20_regular" s={30} style={{ color: "#185abd" }} />} label="Sensitivity" drop />
        </Group>

        <Group k="addins" label="Add-ins">
          <Big icon={<Wx n="apps_add_in_20_regular" s={30} style={{ color: "#c43e1c" }} />} label="Add-ins" />
        </Group>

        {/* Editor and Copilot share an unlabelled group in the captures. */}
        <Group k="assist" label="">
          <span className="wdx-editor-btn">
            <Big icon={<Wx n="pen_sparkle_20_regular" s={30} style={{ color: "#185abd" }} />} label="Editor" />
          </span>
          {copilot && <Big icon={<CopilotMark s={30} />} label="Copilot" on={paneOpen} onClick={onCopilot} title="Copilot" />}
        </Group>

        <span className="wdx-rb-collapse" title="Collapse the Ribbon (Ctrl+F1)">
          <Wx n="chevron_down_12_regular" s={12} />
        </span>
      </div>
    </div>
  );
}
