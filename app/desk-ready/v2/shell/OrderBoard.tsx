"use client";

import { useEffect, useState } from "react";
import { Btn, useShuffled } from "./ui";

/* Put-in-order: drag a card up or down, or use its arrow buttons (which
 * also work by keyboard and on a phone). The items arrive in the RIGHT
 * order and are shuffled once after mount. */

export function OrderBoard({ items, onCheck, locked, checkLabel = "Check my order" }: { items: string[]; onCheck: (order: string[]) => void; locked?: boolean; checkLabel?: string }) {
  /* a board that opens already right (done for you, or a step passed
   * before) shows the right order, never a shuffled one */
  const shuffled = useShuffled(items, !locked);
  const [order, setOrder] = useState(shuffled);
  const [drag, setDrag] = useState<number | null>(null);
  useEffect(() => setOrder(shuffled), [shuffled]);

  const move = (from: number, to: number) => {
    if (locked || to < 0 || to >= order.length || from === to) return;
    setOrder((o) => {
      const n = [...o];
      const [x] = n.splice(from, 1);
      n.splice(to, 0, x);
      return n;
    });
  };

  return (
    <div className="dr2-order">
      <ol className="dr2-order-list">
        {order.map((it, i) => (
          <li
            key={it}
            className="dr2-order-item"
            data-drag={drag === i ? "" : undefined}
            data-locked={locked ? "" : undefined}
            draggable={!locked}
            onDragStart={() => setDrag(i)}
            onDragOver={(e) => {
              e.preventDefault();
              if (drag !== null && drag !== i) {
                move(drag, i);
                setDrag(i);
              }
            }}
            onDragEnd={() => setDrag(null)}
          >
            <span className="dr2-order-n">{i + 1}</span>
            <span className="dr2-order-grip" aria-hidden>
              <svg width="10" height="16" viewBox="0 0 10 16">
                {[2, 8, 14].map((y) => (
                  <g key={y}>
                    <circle cx="2.5" cy={y} r="1.5" fill="currentColor" />
                    <circle cx="7.5" cy={y} r="1.5" fill="currentColor" />
                  </g>
                ))}
              </svg>
            </span>
            <span className="dr2-order-text">{it}</span>
            {!locked && (
              <span className="dr2-order-btns">
                <button type="button" className="dr2-order-mv" aria-label={`Move "${it}" up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                    <path d="M3 9 L7 5 L11 9" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                  </svg>
                </button>
                <button type="button" className="dr2-order-mv" aria-label={`Move "${it}" down`} disabled={i === order.length - 1} onClick={() => move(i, i + 1)}>
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                    <path d="M3 5 L7 9 L11 5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                  </svg>
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {!locked && (
        <div style={{ marginTop: 12 }}>
          <Btn onClick={() => onCheck(order)}>{checkLabel}</Btn>
        </div>
      )}
    </div>
  );
}
