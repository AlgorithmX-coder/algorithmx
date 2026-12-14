/* The simulators' streamed replies pass through this gate so a reply that
 * hits the output limit never leaves half a sentence on screen. Text is
 * released up to the last finished sentence or line; the unfinished tail is
 * held. When the model finishes normally the tail is released too; when it
 * stopped on max_tokens the tail is a cut sentence and is dropped. Pure, so
 * the routes and the tests share it. */

/* A boundary is a line break, or sentence-ending punctuation (with any
 * closing quote, bracket or markdown emphasis) followed by white space. */
const BOUNDARY = /(\n|[.!?:;](?:["')\]*_]*)\s)/g;

/* Where the releasable text ends: just after the last boundary, or 0. */
export function lastBoundary(text: string): number {
  let end = 0;
  for (const m of text.matchAll(BOUNDARY)) end = (m.index ?? 0) + m[0].length;
  return end;
}

export class ReplyGate {
  private held = "";
  private out = 0;

  /* Add streamed text; returns what can be shown now. */
  push(text: string): string {
    this.held += text;
    const end = lastBoundary(this.held);
    if (!end) return "";
    const ready = this.held.slice(0, end);
    this.held = this.held.slice(end);
    this.out += ready.length;
    return ready;
  }

  /* The stream ended. A natural stop releases the tail; a max_tokens stop
   * (or no stop reason, a broken stream) drops it, since it is a cut
   * sentence. */
  end(stopReason: string | null | undefined): string {
    const tail = this.held;
    this.held = "";
    if (stopReason === "end_turn" || stopReason === "stop_sequence") {
      this.out += tail.length;
      return tail;
    }
    return "";
  }

  /* How many characters have been released so far. */
  get sent(): number {
    return this.out;
  }
}
