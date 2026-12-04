"use client";

import type { ReactNode } from "react";
import type { IncomingCall } from "@/app/ai-cleared/engine/types";
import CallArt from "@/app/cyber-awareness/scenes/CallArt";
import { displayName } from "./logic";

/* What each person's camera shows on a Teams video call, one picture per
 * caller. Today every picture is the course's own drawing (CallArt: a room
 * and a plain head-and-shoulders shape, never a face), without its "You"
 * corner because Teams draws your own preview as a tile. Each person on
 * each call gets a room of their own, so two people never share one.
 *
 * To swap in photos later, pass the call component a `pictures` map with
 * the same keys (pictureKey below); anything not in it keeps the drawing. */

export type CallerPictures = Record<string, ReactNode>;

/* "<index of the call in the practice>:<name as Teams shows it>". */
export function pictureKey(callIndex: number, name: string): string {
  return `${callIndex}:${displayName(name)}`;
}

/* Every person on a video call, in tile order: the caller, then anyone
 * else on the call. */
export function videoPeople(call: IncomingCall, fill: (s: string) => string): string[] {
  return [fill(call.caller), ...(call.others ?? []).map(fill)].map(displayName);
}

/* Photos of the people on the calls (made for the course, nobody real).
 * Keyed by whether the call is the fake one, then the person's name, so
 * the fake Helen is in a car and the real Helen is in her Leeds hotel. */
const PHOTOS: Record<string, string> = {
  "fake:Helen Ashworth": "/corporate-v2/photos/m7-helen-car.webp",
  "fake:Tom Hale": "/corporate-v2/photos/m7-tom-office.webp",
  "real:Helen Ashworth": "/corporate-v2/photos/m7-helen-hotel.webp",
};

export function drawnPictures(calls: IncomingCall[], fill: (s: string) => string): CallerPictures {
  const out: CallerPictures = {};
  let room = 0;
  calls.forEach((c, ci) => {
    if (c.kind !== "video") return;
    for (const name of videoPeople(c, fill)) {
      const photo = PHOTOS[`${c.genuine === false ? "fake" : "real"}:${name}`];
      if (photo) {
        out[pictureKey(ci, name)] = (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="cm7-photo" src={photo} alt={`${name}'s camera`} draggable={false} />
        );
        room += 1;
        continue;
      }
      out[pictureKey(ci, name)] = (
        <span className="cm7-art">
          <CallArt kind="video" name={name} noSelf room={room} label={`${name}'s camera`} />
        </span>
      );
      room += 1;
    }
  });
  return out;
}
