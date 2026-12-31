import { NextRequest } from "next/server";
import { z } from "zod";
import { anthropicClient, safeErrorMessage } from "@/app/lib/anthropicClient";
import { auth } from "@/app/lib/auth";
import { holdsCourse, NOT_YOUR_COURSE } from "@/app/lib/courseHolder";
import { ReplyGate } from "@/app/lib/replyGate";
import { ALLOWANCE_MESSAGE, modelAllowance, recordModelCall } from "@/app/lib/modelAllowance";
import { getModule } from "@/app/ai-cleared/manifests";
import { realDataCheck } from "@/app/ai-cleared/engine/rules";
import { TRACKS, resolveTrack } from "@/app/ai-cleared/engine/types";
import { scriptedReply, voiceFor } from "@/app/ai-cleared/engine/voices";

/* POST /api/ai-cleared/reply
 * The assistant answers the prompt as sent, in the simulator's voice,
 * streamed back as chunked plain text (the client appends chunks to the
 * bubble). A refusal or an outage becomes the scripted reply, never a
 * blank bubble. For someone who holds AI Cleared. Nothing is stored. */

export const runtime = "nodejs";
/* A long reply streams for well under a minute; this stops the platform
   cutting a stream short. */
export const maxDuration = 60;

const Body = z.object({
  prompt: z.string().min(1).max(4000),
  module: z.number().int().min(1).max(5),
  track: z.enum(TRACKS),
  tool: z.enum(["copilot", "chatgpt", "gemini", "claude"]),
  firmName: z.string().max(120).optional(),
});

function anthropic() {
  return anthropicClient({ timeout: 20_000 });
}

const TEXT_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Accel-Buffering": "no",
};

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await holdsCourse(session.user.id, "ai-cleared"))) return Response.json({ error: NOT_YOUR_COURSE }, { status: 403 });
  if ((await modelAllowance(session.user.id)).over) return Response.json({ error: ALLOWANCE_MESSAGE }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });
  const { prompt, module, track, tool, firmName } = parsed.data;

  const manifest = getModule(module);
  if (!manifest) return Response.json({ error: "No such module." }, { status: 404 });
  const { block, track: resolvedTrack } = resolveTrack(manifest, track);
  if (!block.dataPack) return Response.json({ error: "This module has no sandbox." }, { status: 404 });
  if (realDataCheck(prompt, block.dataPack)) return Response.json({ error: "Halted: that looks like real data." }, { status: 422 });

  const fallback = scriptedReply(module, resolvedTrack, prompt);
  const ai = anthropic();
  if (!ai) return new Response(fallback, { headers: TEXT_HEADERS });
  await recordModelCall(session.user.id, "AI_CLEARED", "reply");

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const gate = new ReplyGate();
      try {
        /* Sonnet 5.5 (owner call: efficient model per task). On Sonnet 5.5
           thinking is on unless told otherwise, and max_tokens caps the
           thinking AND the reply together; the old 600 cut replies off
           mid-sentence when a learner asked for a longer piece (a one-page
           ask). Adaptive thinking at effort "low" is stated explicitly, and
           the cap leaves room for a page of text plus any thinking. Only
           tokens produced are billed, so the headroom costs nothing on a
           short reply. */
        const stream = ai.messages.stream({
          model: "claude-sonnet-5-5",
          max_tokens: 1500,
          thinking: { type: "adaptive" },
          output_config: { effort: "low" },
          system: [{ type: "text", text: voiceFor(tool, firmName ?? "the firm"), cache_control: { type: "ephemeral" } }],
          messages: [{ role: "user", content: prompt }],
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
          console.warn("[ai-cleared/reply] stop_reason", final.stop_reason, "output_tokens", final.usage.output_tokens, "shown chars", gate.sent);
        }
        if (final.stop_reason === "refusal" || gate.sent === 0) {
          controller.enqueue(encoder.encode((gate.sent ? "\n\n" : "") + fallback));
        }
      } catch (err) {
        console.error("[ai-cleared/reply] model call failed, scripted reply served:", safeErrorMessage(err));
        if (gate.sent === 0) controller.enqueue(encoder.encode(fallback));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: TEXT_HEADERS });
}
