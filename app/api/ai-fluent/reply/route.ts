import { NextRequest } from "next/server";
import { z } from "zod";
import { anthropicClient, safeErrorMessage } from "@/app/lib/anthropicClient";
import { auth } from "@/app/lib/auth";
import { ReplyGate } from "@/app/lib/replyGate";
import { ALLOWANCE_MESSAGE, modelAllowance, recordModelCall } from "@/app/lib/modelAllowance";
import { manifestFor } from "@/app/lib/courseModules";
import { practiceDataCheck, practiceStopLine } from "@/app/lib/practiceDataCheck";
import { ownWorkCheck, ownWorkStopLine } from "@/app/lib/ownWorkCheck";
import { TRACKS, practisesOf, resolveTrack, type AttachedDocument } from "@/app/ai-cleared/engine/types";
import { voiceFor } from "@/app/ai-cleared/engine/voices";
import { fluentTurnReply, turnIndexFor } from "@/app/ai-fluent/engine/scripted";
import { fluentEdition } from "@/app/lib/aiCleared";
import { moduleAllowed } from "@/app/lib/fluentLibrary";

/* POST /api/ai-fluent/reply
 * The assistant answers the latest prompt in the simulator's voice, with
 * the conversation so far and the practice's material in front of it,
 * streamed back as chunked plain text. A refusal or an outage becomes the
 * reply written for that turn of the practice (fluentTurnReply), never a
 * blank bubble. Nothing is stored.
 *
 * Every send runs the practice data check first (app/lib/practiceDataCheck):
 * the new prompt and the learner's earlier turns. The assistant turns in
 * the history are the tool's own words, not the learner's, so they are
 * not checked. A hit is a 422 before the model, the allowance or the
 * scripted reply. */

export const runtime = "nodejs";
/* A long reply streams for well under a minute; this stops the platform
   cutting a stream short. */
export const maxDuration = 60;

const Body = z.object({
  prompt: z.string().min(1).max(4000),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(6000) })).max(12).optional(),
  /* Any whole number here; whether this learner's edition has it is checked below. */
  module: z.number().int().min(1).max(999),
  track: z.enum(TRACKS),
  tool: z.enum(["copilot", "chatgpt", "gemini", "claude"]),
  practise: z.number().int().min(0).max(4).optional(),
  /* Which of the practice's turns this send is, counted from 0, as the
     player counts it (useLoop's turnIndex). Absent: the learner's turns in
     the history, as before. */
  turn: z.number().int().min(0).max(19).optional(),
  firmName: z.string().max(120).optional(),
});

const TEXT_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Accel-Buffering": "no",
};

function materialText(doc: AttachedDocument): string {
  return `${doc.title} (${doc.kind})\n${doc.sections.map((s) => `## ${s.heading}\n${s.paragraphs.map((p) => p.text).join("\n")}`).join("\n\n")}`;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if ((await modelAllowance(session.user.id)).over) return Response.json({ error: ALLOWANCE_MESSAGE }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });
  const { prompt, history = [], module, track, tool, firmName } = parsed.data;

  /* Every turn the learner typed runs the practice data check first, before
     anything else (app/lib/practiceDataCheck, app/lib/ownWorkCheck). */
  const real = practiceDataCheck({
    course: "ai-fluent",
    module,
    track,
    practise: parsed.data.practise,
    texts: [prompt, ...history.filter((h) => h.role === "user").map((h) => h.text)],
  });
  if (real) return Response.json({ error: practiceStopLine(real), halted: true }, { status: 422 });
  /* own work (the library's last module): real details in [square brackets] */
  const own = ownWorkCheck({ module, track, practise: parsed.data.practise, texts: [prompt, ...history.filter((h) => h.role === "user").map((h) => h.text)] });
  if (own) return Response.json({ error: ownWorkStopLine(own), halted: true }, { status: 422 });

  /* Only a module in this learner's edition (edition 1 for someone not enrolled). */
  if (!moduleAllowed("ai-fluent", (await fluentEdition(session.user.id)).edition, module)) return Response.json({ error: "No such module." }, { status: 404 });
  const manifest = manifestFor("ai-fluent", module);
  if (!manifest) return Response.json({ error: "No such module." }, { status: 404 });
  const { block } = resolveTrack(manifest, track);
  const list = practisesOf(block);
  const practise = list[parsed.data.practise ?? 0];
  const loop = practise?.kind === "loop" ? practise : null;

  const material = loop?.material ? materialText(loop.material) : undefined;
  /* The practice's own turn, found on the server: the index the player
     sent (a practice without follow-ups sends no history, so the history
     cannot tell the turns apart), kept inside the practice's turns. */
  const index = turnIndexFor(parsed.data.turn, history, loop?.turns.length ?? 0);
  const fallback = fluentTurnReply(loop?.turns[index], prompt, index + 1, loop?.material?.title);
  const ai = anthropicClient({ timeout: 20_000 });
  if (!ai) return new Response(fallback, { headers: TEXT_HEADERS });
  await recordModelCall(session.user.id, "AI_FLUENT", "reply");

  const system = [
    voiceFor(tool, firmName ?? "the firm"),
    material ? `The user has attached this document; answer from it and do not invent figures that are not in it:\n\n${material}` : "",
    loop?.webMode ? "Web search is on. When the user asks for sources, end with a numbered list of four sources, each with a publisher and a year; keep them plausible and specific." : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const gate = new ReplyGate();
      try {
        /* Sonnet 5.5 (owner call: efficient model per task). On Sonnet 5.5
           thinking is on unless told otherwise, and max_tokens caps the
           thinking AND the reply together; the old 700 cut replies off
           mid-sentence when a learner asked for a longer piece (a one-page
           ask). Adaptive thinking at effort "low" is stated explicitly, and
           the cap leaves room for a page of text plus any thinking. Only
           tokens produced are billed, so the headroom costs nothing on a
           short reply. */
        const stream = ai.messages.stream({
          model: "claude-sonnet-5-5",
          max_tokens: 2000,
          thinking: { type: "adaptive" },
          output_config: { effort: "low" },
          system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
          messages: [...history.map((h) => ({ role: h.role, content: h.text })), { role: "user" as const, content: prompt }],
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta" && event.delta.text) {
            /* Shown a finished sentence at a time, so a reply cut by the
               output limit never ends half-way through one. */
            const ready = gate.push(event.delta.text);
            if (ready) controller.enqueue(encoder.encode(ready));
          }
        }
        const final = await stream.finalMessage();
        const tail = gate.end(final.stop_reason);
        if (tail) controller.enqueue(encoder.encode(tail));
        if (final.stop_reason !== "end_turn") {
          console.warn("[ai-fluent/reply] stop_reason", final.stop_reason, "output_tokens", final.usage.output_tokens, "shown chars", gate.sent);
        }
        if (final.stop_reason === "refusal" || gate.sent === 0) {
          controller.enqueue(encoder.encode((gate.sent ? "\n\n" : "") + fallback));
        }
      } catch (err) {
        console.error("[ai-fluent/reply] model call failed, scripted reply served:", safeErrorMessage(err));
        if (gate.sent === 0) controller.enqueue(encoder.encode(fallback));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: TEXT_HEADERS });
}
