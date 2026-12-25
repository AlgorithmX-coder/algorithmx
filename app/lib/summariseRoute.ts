import type { CourseKey } from "@prisma/client";
import { anthropicClient, safeErrorMessage } from "@/app/lib/anthropicClient";
import { auth } from "@/app/lib/auth";
import { ALLOWANCE_MESSAGE, modelAllowance, recordModelCall } from "@/app/lib/modelAllowance";
import { SummariseBody, summariseSystem, summariseUserTurn, tidy } from "@/app/lib/summariseNote";

/* The note maker behind "Summarise to notes", shared by every course that
 * offers it (Cyber Pro, Cyber Awareness). The learner highlights a passage
 * in a lesson and this condenses it into a short revision note, streamed
 * back as chunked plain text (the client shows a note that fills in live).
 *
 * Signed in, holding the course (the route's own check), and counted
 * against the per-person daily model allowance. When the model key is
 * missing it hands back the tidied highlight, so a note is always made;
 * a refusal, an empty reply or a failed call does the same. Nothing is
 * stored here. */

export const SUMMARISE_TEXT_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Accel-Buffering": "no",
};

export type SummariseRouteOptions = {
  /* Does this account hold the course? */
  hasAccess: (userId: string) => Promise<boolean>;
  /* The 403 message when it does not. */
  noAccess: string;
  /* Which course the model call is counted under. */
  course: CourseKey;
  /* The log prefix for a failed model call, e.g. "[pro/summarise]". */
  logTag: string;
};

export async function summariseRequest(req: Request, opts: SummariseRouteOptions): Promise<Response> {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in to make notes." }, { status: 401 });
  /* Every call costs money, so only an account holding the course may use it. */
  if (!(await opts.hasAccess(session.user.id))) return Response.json({ error: opts.noAccess }, { status: 403 });
  if ((await modelAllowance(session.user.id)).over) return Response.json({ error: ALLOWANCE_MESSAGE }, { status: 429 });

  const parsed = SummariseBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });
  const { title, text } = parsed.data;

  const ai = anthropicClient({ timeout: 20_000 });
  // No model key configured: hand back the tidied highlight so a note is still made.
  if (!ai) return new Response(tidy(text), { headers: SUMMARISE_TEXT_HEADERS });
  await recordModelCall(session.user.id, opts.course, "summarise");

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let sent = 0;
      try {
        /* Sonnet 5.5 at effort "low": fast and cheap for a short condense.
           System prompt cached across calls. */
        const stream = ai.messages.stream({
          model: "claude-sonnet-5-5",
          max_tokens: 320,
          output_config: { effort: "low" },
          system: [{ type: "text", text: summariseSystem(), cache_control: { type: "ephemeral" } }],
          messages: [{ role: "user", content: summariseUserTurn(title, text) }],
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta" && event.delta.text) {
            controller.enqueue(encoder.encode(event.delta.text));
            sent += event.delta.text.length;
          }
        }
        const final = await stream.finalMessage();
        // Refusal or an empty reply: fall back to the tidied highlight.
        if (final.stop_reason === "refusal" || sent === 0) {
          controller.enqueue(encoder.encode(sent === 0 ? tidy(text) : ""));
        }
      } catch (err) {
        console.error(`${opts.logTag} model call failed:`, safeErrorMessage(err));
        if (sent === 0) controller.enqueue(encoder.encode(tidy(text)));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: SUMMARISE_TEXT_HEADERS });
}
