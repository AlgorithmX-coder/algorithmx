/**
 * THE VAT SWITCH for everything one person buys for themselves.
 *
 * AlgorithmX is not VAT registered (owner, 2026-12-29; the company side
 * was settled in #1858). While this is false an individual is charged the
 * catalogue price and nothing about VAT: no tax on the Stripe checkout, no
 * VAT on the receipt, no word about it on the page. It is false in code on
 * purpose, so it holds whatever VAT_MODE says and even when nobody set it.
 *
 * On the day of registration, flip to true. The prices do not move: £99
 * stays £99 and £29 stays £29, now with the VAT inside. VAT_MODE then
 * decides how the receipt shows it (app/lib/stripe.ts), and Stripe's line
 * says "VAT included".
 *
 * Client-safe: a plain constant, no imports. Company invoices and seat
 * licences do not read this; see invoiceLines.ts and VAT_MODE.
 */
export const VAT_REGISTERED: boolean = false;
