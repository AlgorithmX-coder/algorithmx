"use client";

import "./fakeupdate.css";

/* A news site that has been broken into, showing a fake "your browser is
 * out of date" pop-up made to look like Edge's own. Criminals copy the
 * browser's real logo and colours, so this does too. The site's name and
 * stories and the pop-up's wording all come from props. Nothing here
 * downloads; the button only calls onButton. */

export type NewsSite = {
  name: string;
  sections: string[];
  headline: string;
  standfirst?: string;
  byline?: string;
  paragraphs: string[];
  /** Short headlines for the side column. */
  more?: string[];
};

export type FakeUpdatePopup = {
  title: string;
  body: string;
  button: string;
  /** Small print under the button, if the pop-up has any. */
  note?: string;
};

export default function FakeUpdatePage({
  site,
  popup,
  onButton,
  onHover,
  buttonHref,
}: {
  site: NewsSite;
  /** Leave out to show the news page alone. */
  popup?: FakeUpdatePopup | null;
  onButton?: () => void;
  onHover?: (text: string | null) => void;
  /** Where the button really points, shown in the status line on hover. */
  buttonHref?: string;
}) {
  return (
    <div className="fup">
      <div className="fup-page" aria-hidden={popup ? true : undefined}>
        <header className="fup-mast">
          <span className="fup-name">{site.name}</span>
          <span className="fup-date">Subscribe</span>
        </header>
        <nav className="fup-nav">
          {site.sections.map((s, i) => <span key={s} className={i === 0 ? "on" : ""}>{s}</span>)}
        </nav>
        <div className="fup-cols">
          <article className="fup-art">
            <h1>{site.headline}</h1>
            {site.standfirst && <p className="fup-stand">{site.standfirst}</p>}
            {site.byline && <p className="fup-by">{site.byline}</p>}
            <div className="fup-hero" />
            {site.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </article>
          <aside className="fup-side">
            <div className="fup-ad">Advertisement</div>
            {site.more && site.more.length > 0 && (
              <div className="fup-more">
                <b>Most read</b>
                <ol>{site.more.map((m) => <li key={m}>{m}</li>)}</ol>
              </div>
            )}
          </aside>
        </div>
      </div>

      {popup && (
        <div className="fup-veil">
          <div className="fup-card" role="dialog" aria-label={popup.title}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="fup-logo" src="/corporate-v2/inbox/edge.svg" alt="" width={72} height={72} />
            <div className="fup-brand">Microsoft Edge</div>
            <h2 className="fup-title">{popup.title}</h2>
            <p className="fup-body">{popup.body}</p>
            <button
              type="button"
              className="fup-btn"
              onClick={onButton}
              onMouseEnter={() => onHover?.(buttonHref ?? null)}
              onMouseLeave={() => onHover?.(null)}
            >
              {popup.button}
            </button>
            {popup.note && <p className="fup-note">{popup.note}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
