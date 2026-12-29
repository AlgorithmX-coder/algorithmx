"use client";

import { useRouter } from "next/navigation";
import InfoNarration from "@/app/components/lesson/InfoNarration";
import PixIcon from "@/app/components/lesson/PixIcon";
import { extensionHref } from "@/app/lesson/extensions";
import type { HeroesExtension } from "@/app/lesson/extensions/types";
import { MISSION_MAP_HREF } from "@/app/lib/lessonLeave";
import "./weekFinishChoice.css";

/**
 * The end of a Cyber Heroes week that has an extension: a choice of two, in
 * place of the single "Next Week" button. Both are big, and the narrator
 * reads both out (the offer narration lives in the extension's content file,
 * so it is recorded with the rest). "Cyber HQ" stays, smaller, underneath.
 *
 * The extension is optional and never counts: choosing it changes nothing
 * about the week just finished (its badge, stars and progress were saved
 * before this screen appeared).
 *
 * Week 20 is the last week, so there is no "Go to Week 21": the first card
 * goes back to the mission map instead.
 */
const LAST_WEEK = 20;

export default function WeekFinishChoice({
  week,
  ext,
  accent,
}: {
  week: number;
  ext: HeroesExtension;
  accent?: string;
}) {
  const router = useRouter();
  const next = week + 1;
  const isLast = week >= LAST_WEEK;
  return (
    <div className="wfc" style={accent ? ({ "--wfc-acc": accent } as React.CSSProperties) : undefined}>
      {/* Spoken, not shown: the two cards carry the words on screen. */}
      <div className="wfc-voice" aria-hidden="true">
        <InfoNarration lines={ext.offer.narration.lines} speaker={ext.offer.narration.speaker} />
      </div>
      <div className="wfc-cards" role="group" aria-label="What next?">
        {isLast ? (
          <button type="button" className="wfc-card" data-kind="next" onClick={() => router.push(MISSION_MAP_HREF)}>
            <span className="wfc-ic" aria-hidden="true">
              <PixIcon emoji="🏠" size={34} />
            </span>
            <span className="wfc-t">
              <b>Back to my map</b>
              <small>See every mission you have finished.</small>
            </span>
          </button>
        ) : (
          <button type="button" className="wfc-card" data-kind="next" onClick={() => router.push(`/lesson/${next}`)}>
            <span className="wfc-ic" aria-hidden="true">
              <PixIcon emoji="🚀" size={34} />
            </span>
            <span className="wfc-t">
              <b>Go to Week {next}</b>
              <small>Carry on with your missions.</small>
            </span>
          </button>
        )}
        <button type="button" className="wfc-card" data-kind="ext" onClick={() => router.push(extensionHref(week))}>
          <span className="wfc-tag">Bonus</span>
          <span className="wfc-ic" aria-hidden="true">
            <PixIcon emoji="⚡" size={34} />
          </span>
          <span className="wfc-t">
            <b>Power up what you learnt</b>
            <small>
              {ext.offer.blurb} About {ext.minutes} minutes.
            </small>
          </span>
        </button>
      </div>
      <button type="button" className="wfc-hq" onClick={() => router.push("/cyberhq")}>
        Or go to Cyber HQ
      </button>
    </div>
  );
}
