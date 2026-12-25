"use client";

import { useRef } from "react";
import { StarIcon } from "./learn/SaveTopicButton";
import { moduleOfSavedTopic, savedTopicHref, TOPIC_TITLES } from "./learn/savedTopics";
import { useSavedTopics } from "./learn/useSavedTopics";
import "./learn/saved-topics.css";

/* Saved topics on the Cyber Pro course home: the topics the learner starred
 * to come back to, newest first, each one a link straight into its topic.
 * Read on the server by course/page.tsx (null when the read failed, and then
 * nothing is shown). With none saved, one quiet line says how to save one.
 * Styles: learn/saved-topics.css, prefix pro-saved. */

export default function SavedTopics({ initial, moduleTitle }: {
  initial: readonly string[] | null;
  moduleTitle: (n: number) => string | undefined;
}) {
  const { ids, toggle, message } = useSavedTopics(initial);
  const heading = useRef<HTMLHeadingElement | null>(null);
  if (ids === null) return null;

  const items = ids
    .map((id) => {
      const n = moduleOfSavedTopic(id);
      const href = savedTopicHref(id);
      const title = TOPIC_TITLES[id];
      return n !== null && href && title ? { id, n, href, title, mod: moduleTitle(n) } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <section className="pro-saved" aria-labelledby="pro-saved-h">
      <div className="pro-saved-head">
        <h2 id="pro-saved-h" ref={heading} tabIndex={-1} className="pro-saved-h"><StarIcon filled size={13} />Saved topics</h2>
        {items.length > 0 && <span className="pro-saved-count">{items.length} saved</span>}
      </div>
      {items.length === 0 ? (
        <p className="pro-saved-empty"><StarIcon filled={false} size={16} />Press Save on any topic and it will wait for you here, ready to come back to.</p>
      ) : (
        <ul className="pro-saved-list">
          {items.map((it) => (
            <li key={it.id} className="pro-saved-item">
              <a className="pro-saved-link" href={it.href}>
                <span className="pro-saved-mod">Module {it.n}{it.mod ? <> &middot; {it.mod}</> : null}</span>
                <span className="pro-saved-title">{it.title}</span>
              </a>
              <button
                type="button"
                className="pro-saved-remove"
                aria-label={`Remove from saved: ${it.title}`}
                onClick={() => { toggle(it.id); heading.current?.focus(); }}
              >
                <StarIcon filled size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div role="status" aria-live="polite">{message && <p className="pro-saved-msg">{message}</p>}</div>
    </section>
  );
}
