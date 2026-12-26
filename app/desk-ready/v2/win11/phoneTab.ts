/* Whether Jordan's phone stays small (PhonePanel). Pure, so it can be tested.
 *
 * What the phone is doing is one of: null (not on the desk), "" (on the
 * desk, nothing asked) or the id of the sign-in request it shows. The
 * learner may make it small at any time; it opens again by itself when a
 * new sign-in request arrives (that request is what the step is about), and
 * when it comes back onto the desk for a later step. */

export type PhoneAsk = string | null;

export function phoneSmallNext(small: boolean, was: PhoneAsk, now: PhoneAsk): boolean {
  if (now === was) return small;
  return now === "" ? small : false;
}
