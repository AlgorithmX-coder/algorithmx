"use client";

import { createContext, useContext } from "react";

/**
 * True while a game is played inside an optional extension (a week's
 * "Power-Up"). Extensions never count: no stars, badges, stickers or
 * progress. Shared engines read this to leave out anything that LOOKS like
 * a reward (the star row on a complete beat, an accuracy score), so a child
 * is never shown stars they did not earn anywhere.
 *
 * Defaults to false, so every normal week looks exactly as it did.
 */
const BonusPlayContext = createContext(false);

export const BonusPlayProvider = BonusPlayContext.Provider;

export function useBonusPlay(): boolean {
  return useContext(BonusPlayContext);
}
