import type { ExtensionManifest, WriteCheck } from "./types";

/* What counts as making each point in the last task's opening, for the
 * modules whose own files still list bare words: plain-English wording of
 * the same point is recognised, and a word used about something else does
 * not tick it. The other modules carry their patterns in their own checks.
 *
 * Each rule belongs to one check, by module, id and label. A check whose
 * label has since changed says something new, so it keeps the words written
 * beside it until its rule here is updated too. */
const RULES: Record<number, (WriteCheck & { match: RegExp[] })[]> = {
  9: [
    { id: "top", label: "Names the database copy, the search box or the order pages as the most serious problem", match: [/\bdatabase\b|\bcop(y|ies) of\b[^.]{0,30}\b(customers?|list|data)\b|\bcustomer (list|data|details|records)\b|\bsearch\b|\border(s| pages?| numbers?)\b/] },
    { id: "first", label: "Says what to do first", match: [/\b(tak(e|es|ing)|remov(e|es|ing)|delet(e|es|ing)|mov(e|es|ing)|get|pull)\b[^.]{0,50}\b(copy|file|database|down|off|away)\b|parameter\w*|placeholders?|escap(e|es|ing)|\b(check(s|ing)?|make sure)\b[^.]{0,60}\b(orders?|belongs?|allowed|sign(ed)? ?in)\b|\bfix(es|ing)?\b[^.]{0,20}\bsearch\b|\bcheck\w*\b[^.]{0,30}\blogs?\b/] },
    { id: "next", label: "Mentions another finding: the reviews, the staff page or the order pages", match: [/\breviews?\b|\bscripts?\b|\bstaff (page|area)\b|\badmin\b|\b(each|every) order\b|\border(s| pages?| numbers?)\b/] },
  ],
  10: [
    { id: "top", label: "Names the flat office network, or last spring's break-in, as the most serious problem", match: [/\bflat\b|reception (pc|computer)|file server|guest lists?|last spring|sideways|\b(one|same|single|open)( big| flat| open)? network\b|\b(everything|every (pc|computer|machine)|all (our |the )?(pcs|computers|machines))\b[^.]{0,40}\b(connected|joined|reach|together)\b/] },
    { id: "first", label: "Says what to do first", match: [/\bsplit\w*|segment\w*|\bzones?\b|\bcut\b[^.]{0,30}\boff\b|separat\w*|divid\w*|\b(own|different|two|smaller) networks?\b|\bkeep\b[^.]{0,40}\b(apart|away from)\b|\b(cannot|can't|can no longer|not) reach\b|\bchang(e|es|ing)\b[^.]{0,40}\bpasswords?\b|\b(tell|telling|warn|warning)\b[^.]{0,20}\bclients?\b/] },
    { id: "next", label: "Mentions another door: venue Wi-Fi, the VPN, spoofed calls or the ticket site", match: [/\bvpn\b|wi ?fi|\bvenues?\b|\btrains?\b|hot ?spots?|\bcalls?\b|\bcallers?\b|\bbank\b|\btickets?\b|\bflood\w*|\bddos\b/] },
  ],
  11: [
    { id: "top", label: "Names the remote-access box as the most urgent problem", match: [/remote access|\bbox\b|\bvpn\b|advisory a\b|\b(connect|work)\w*\b[^.]{0,15}\bfrom home\b/] },
    { id: "first", label: "Says what to do first", match: [/\btonight\b|\bpatch(ed|ing)?\b|\binstall(ing)?\b|\bupdat(e|es|ing)\b|7\.2\.1|\bappl(y|ying)\b|\bput\b[^.]{0,20}\bfix\b|\b(fix|limit|close|shut)\b[^.]{0,30}\b(it|box|who|access)\b/] },
    { id: "next", label: "Mentions another fix: the plug-in, the file server or the camera PCs", match: [/plug ?ins?|\bbooking\b|file server|\bcameras?\b|windows 7|retinal/] },
  ],
  12: [
    { id: "top", label: "Names the open remote desktop or the leaver's account as the most serious gap", match: [/remote desktop|\bport\b|\b3389\b|firewall|\b(file )?server\b[^.]{0,50}\b(internet|open|anyone|outside)\b|\b(anyone|anybody|strangers?|internet|outside)\b[^.]{0,60}\bserver\b|\bleavers?\b|\b(old|former)\b[^.]{0,20}\b(account|staff|employee|colleague)\b|\b(someone|somebody|person)\b[^.]{0,15}\bleft\b|\baccount\b[^.]{0,50}\b(left|still works)\b/] },
    { id: "first", label: "Says what to do first", match: [/\bclos(e|es|ing)\b|\bshut(ting)?\b|\bremov(e|es|ing)\b|\bdelet(e|es|ing)\b|\bblock(ing)?\b|\bdisabl(e|es|ing)\b|\bcheck\w*\b[^.]{0,30}\blogs?\b|\b(switch|turn|tak)(e|es|ing)?\b[^.]{0,30}\b(off|away)\b/] },
    { id: "next", label: "Mentions another fix: admin rights, updates, the plotter PC or the checklist", match: [/\badmin\w*|\bupdat\w*|\bpatch\w*|\bplotter\b|check ?list|malware|anti ?virus|spread ?sheet/] },
  ],
  13: [
    { id: "top", label: "Names the HR manager's email as the most serious thing", match: [/\bhr\b|\bher (e ?mail|account|mail ?box|inbox)\b|\bmanager('s)? (e ?mail|account|mail ?box|inbox)\b|\bforward(ing|ed|s)?\b|mail ?box/] },
    { id: "did", label: "Says what you did: escalated it to Ravi", match: [/escalat\w*|\bravi\b|tier 2|\b(passed|sent|handed|raised|flagged) (it|this|that|them)\b/] },
    { id: "more", label: "Mentions the rest of the queue: the Taunton laptop, the web shop alert or the routine entries", match: [/taunton|\bshop\b|\blaptop\b|\broutine\b|\bthe rest\b|web ?shop|everything else|\bthe other\b/] },
  ],
  14: [
    { id: "top", label: "Names the way in: the admin password the server came with", match: [/\bpassword\b|\blog ?in\b/, /\badmin\w*|came with|\bdefault\b|\bfactory\b|never (been )?changed|\boriginal\b|\bguess\w*/] },
    { id: "out", label: "Says data left the server", match: [/\b2\.1\b|\b(sent|send|copied|took|taken|stole|stolen|left|leaving|downloaded|went|gone)\b[^.]{0,60}\b(data|drawings?|files?|outside|gb|gigabytes)\b|\b(data|drawings?|files?|gigabytes)\b[^.]{0,60}\b(sent|copied|took|taken|stolen|left|leaving|went|gone)\b/] },
    { id: "now", label: "Says what to do now", match: [/\bchang(e|es|ing)\b|\bremov(e|es|ing)\b|\bdelet(e|es|ing)\b|\breset(ting)?\b|\bclos(e|es|ing)\b|\bblock(ing)?\b|\bshut(ting)?\b|\bdisabl(e|es|ing)\b|\bfind out\b|\b(tak(e|es|ing)|cut(ting)?|get(ting)?|pull(ing)?)\b[^.]{0,40}\b(offline|off)\b/] },
  ],
  17: [
    { id: "top", label: "Names the top risk: the IT company's always-on access", match: [/\bit (company|support|provider|contractor)\b|\badmin (access|rights)\b|remote access|always on|\baccess to (every|all)\b/] },
    { id: "avoid", label: "Says the invoices stop going through the free site", match: [/\b(stop|stopping|no longer|not|never|instead of|rather than|end|avoid)\b[^.]{0,80}\b(invoices?|file sharing|free (site|service|website)|shared links?)\b|\b(invoices?|file sharing|free (site|service|website))\b[^.]{0,80}\b(stop\w*|no longer|not|never|instead|another way)\b/] },
    { id: "proof", label: "Says the hotel group gets evidence, not just policies", match: [/\bevidence\b|\bpro(of|ve|ves)\b|screen ?shots?|\bdated\b|\btest results\b|\bshow(s|ing)?\b[^.]{0,50}\b(work|works|done|switched on|real)\b/] },
  ],
  20: [
    { id: "top", label: "Names the first hire: an analyst for the unread alerts", match: [/\banalyst\b|\bsoc\b|\balerts?\b/] },
    { id: "outside", label: "Keeps the portal test with an outside specialist", match: [/\boutside\b|\bspecialists?\b|bought in|\bindependent\b|\bexternal\b|\banother company\b/] },
    { id: "grow", label: "Says how the accounts supervisor grows into it", match: [/\bfoundation\b|security ?\+|\bgrc\b|\brisk side\b|\bcertificat\w*|\bcourses?\b|\bqualif\w*|\b(train|study|learn)\w*\b/] },
  ],
};

/** The extension with its opening's checks read by the rules above. */
export function withOpeningRules(ext: ExtensionManifest): ExtensionManifest {
  const rules = RULES[ext.module];
  if (!rules) return ext;
  return {
    ...ext,
    tasks: ext.tasks.map((t) => (t.kind !== "write" ? t : {
      ...t,
      checks: t.checks.map((c) => (c.match ? c : rules.find((r) => r.id === c.id && r.label === c.label) ?? c)),
    })),
  };
}
