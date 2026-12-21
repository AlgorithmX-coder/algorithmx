/**
 * What a child types into the class code box, kept to the shape of a code.
 *
 * The login card draws the code as one key per character with a gap where
 * the hyphen goes, so children copy it with spaces ("W V M 9 3 X Y"). The
 * spaces used to fill the box before the hyphen could go in, and the page
 * then refused the code for having spaces in it (UAT 12-21). So spaces and
 * stray punctuation never reach the box, the hyphen always can, and the box
 * holds exactly one code: four characters, a hyphen, three. The hyphen is
 * optional; the server puts it back (tidyCode in pupilAuth.ts).
 */
export const CODE_LENGTH = 8;

export function typedCode(raw: string): string {
  return (raw ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, CODE_LENGTH);
}
