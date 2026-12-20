"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { OutlookSurface } from "@/app/corporate-v2/surfaces/outlook";
import { attachmentOf, promptFor, threadOn, toggleRecipe, type ToggleRecipe } from "./logic";
import { newMail, outlookInbox, people, replyDraft } from "./office";
import { Screen, ToolInEdge } from "./parts";
import "./fln.css";

export { toggleRecipe } from "./logic";

/* AI Fluent Learn "toggles" (M2, M5): three prompt elements. The left
 * screen is the prompt itself, in the learner's tool's composer, built
 * from the manifest's own words: each switch adds its element to the
 * prompt or takes it out. M5 happens in Outlook, so with Copilot the
 * prompt is in Draft with Copilot, in the reply to the chaser when "Give
 * it the thread" is on and in a new message when it is off; with any other
 * tool the thread is pasted into the prompt or not. The manifest describes
 * what each element does to the reply but gives no reply, so no reply is
 * drawn: the coach carries the switches and the manifest's off and on
 * sentences. Continue waits until each switch has been flipped once, as in
 * the live player. */

export default function TogglesLearn({ screen, t, learnerName, firm, tool, setCoach, sim }: SoftwareLearnProps<"toggles">) {
  const recipe = useMemo(() => toggleRecipe(screen), [screen]);
  const [on, setOn] = useState<boolean[]>(() => screen.toggles.map(() => false));
  const [touched, setTouched] = useState<boolean[]>(() => screen.toggles.map(() => false));
  const [last, setLast] = useState<number | null>(null);
  const done = touched.every(Boolean);

  const flip = useCallback((i: number) => {
    setOn((o) => o.map((v, j) => (j === i ? !v : v)));
    setTouched((o) => o.map((v, j) => (j === i ? true : v)));
    setLast(i);
  }, []);

  useEffect(() => {
    setCoach({
      hold: !done,
      body: (
        <div className="fln-sws">
          {screen.toggles.map((g, i) => (
            <section key={i} className="fln-sw" data-on={on[i] ? "1" : "0"} data-last={last === i ? "1" : "0"}>
              <button type="button" role="switch" className="fln-switch" aria-checked={on[i]} aria-label={t(g.label)} onClick={() => flip(i)} />
              <div className="fln-sw-head">
                <b>{t(g.label)}</b>
                <span className="fln-sw-state">{on[i] ? "On" : "Off"}</span>
              </div>
              <p className="fln-sw-says">{t(on[i] ? g.on : g.off)}</p>
            </section>
          ))}
          {!done && <p className="fln-hint">Flip each switch once</p>}
        </div>
      ),
    });
  }, [setCoach, done, on, last, screen.toggles, flip, t]);

  if (!recipe) return null;
  return (
    <div className="fln" data-learn="toggles" data-tool={tool} data-on={on.map((v) => (v ? "1" : "0")).join("")}>
      <Prompt recipe={recipe} on={on} tool={tool} learnerName={learnerName} firmName={sim?.company ?? firm.name} recents={sim?.recents} t={t} />
    </div>
  );
}

function Prompt({ recipe, on, tool, learnerName, firmName, recents, t }: { recipe: ToggleRecipe; on: boolean[]; tool: SoftwareLearnProps<"toggles">["tool"]; learnerName: string; firmName: string; recents?: string[]; t: (s: string) => string }) {
  const inOutlook = recipe.office === "outlook" && tool === "copilot";
  const text = t(promptFor(recipe, on, { pasteThread: !inOutlook }));
  const attachment = recipe.material ? attachmentOf(recipe.material) : undefined;
  const edge = <ToolInEdge tool={tool} tier="enterprise" firmName={firmName} recents={recents} learnerName={learnerName} messages={[]} draft={inOutlook ? "" : text} attachment={inOutlook ? undefined : attachment} />;
  return <Screen office={recipe.office} start={inOutlook ? "outlook" : "edge"} edge={edge} app={recipe.thread && <InOutlook recipe={recipe} on={on} prompt={text} copilot={inOutlook} learnerName={learnerName} firmName={firmName} />} />;
}

/** Outlook with the chaser. With Copilot, Draft with Copilot holds the
 * prompt: in the reply when the thread is on, in a new message when it is
 * off. Without Copilot it is the chaser, open, as the learner left it. */
function InOutlook({ recipe, on, prompt, copilot, learnerName, firmName }: { recipe: ToggleRecipe; on: boolean[]; prompt: string; copilot: boolean; learnerName: string; firmName: string }) {
  const who = useMemo(() => people(learnerName, firmName), [learnerName, firmName]);
  const items = useMemo(() => (recipe.thread ? outlookInbox(recipe.thread, who) : []), [recipe.thread, who]);
  const thread = threadOn(recipe, on);
  if (!copilot) return <OutlookSurface me={who.me} module="mail" folder="inbox" items={items} openId="chaser" people={[who.marion, who.helen, who.sam]} tool="chatgpt" />;
  return (
    <OutlookSurface
      key={thread ? "reply" : "new"}
      me={who.me}
      module="mail"
      folder="inbox"
      items={items}
      openId={null}
      people={[who.marion, who.helen, who.sam]}
      compose={thread ? { draft: replyDraft(items[0], who.me), where: "inline", quoted: items[0] } : { draft: newMail(who.me), where: "inline" }}
      tool="copilot"
      copilot={{ draft: { stage: "prompt", prompt }, draftHandlers: {} }}
    />
  );
}
