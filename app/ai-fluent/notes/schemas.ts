import { z } from "zod";
import { MAX_NOTE_BODY, MAX_NOTE_TITLE, plainText } from "./notes";

/* What /api/ai-fluent/notes accepts (server only). */

const body = z
  .string()
  .transform((s) => plainText(s).trim())
  .pipe(z.string().min(1).max(MAX_NOTE_BODY));
const title = z
  .string()
  .transform((s) => plainText(s).replace(/\s+/g, " ").trim())
  .pipe(z.string().max(MAX_NOTE_TITLE))
  .nullable()
  .optional();

export const CreateNote = z.object({
  body,
  title,
  /* Any whole number here; the route checks it is in the learner's edition. */
  module: z.number().int().min(1).max(999).nullable().optional(),
  source: z.enum(["card", "typed"]).optional(),
});
export const UpdateNote = z.object({ id: z.string().min(1).max(64), body, title });
export const RemoveNote = z.object({ id: z.string().min(1).max(64) });
