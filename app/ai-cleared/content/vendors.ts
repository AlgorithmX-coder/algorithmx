import type { SimTier } from "../sims/types";
import type { Tool } from "../engine/types";

/* The vendor matrix: what each tool does with what you type, per tier,
 * each fact carrying the date it was last checked against the vendor's own
 * page. This file is the "revised as fast as the tools change" promise made
 * concrete: the quarterly review edits it, the course shows the date, and
 * nothing about a vendor is written anywhere else.
 *
 * Wording rule: state what the vendor's page says, in plain words, with no
 * numbers we did not see on that page. Where a fact is unconfirmed, say so
 * on screen rather than guess. All entries below were checked against the
 * vendor pages on 2026-12-16 (scripts/vendor-check.ts holds each page to
 * its quoted sentence every quarter). */

export interface VendorFact {
  tool: Tool;
  tier: SimTier;
  /* How the tier is named in the product. */
  label: string;
  /* The on-screen tell that identifies the tier. */
  tell: string;
  /* Are prompts used to train the vendor's models by default, and can you turn it off. */
  trains: string;
  /* What "delete" does and how long chats are kept. */
  retention: string;
  /* Whether a workplace admin can see prompts or usage. */
  adminSees: string;
  /* Whether people at the vendor can read conversations. */
  humanReview: string;
  /* The page a member of staff can check themselves. */
  terms: { title: string; url: string; find: string };
  verifiedOn: string;
}

const CHECKED = "2026-12-16";

export const VENDORS: VendorFact[] = [
  /* ---- ChatGPT (OpenAI) ---- */
  {
    tool: "chatgpt",
    tier: "consumer-free",
    label: "ChatGPT Free (also Go, Plus and Pro)",
    tell: "Personal, with Free, Go, Plus or Pro after it, at the bottom of the rail. No company name anywhere.",
    trains: "Yes, by default. OpenAI's page says content from its services for individuals may be used to train its models. Switch it off under Settings, Data controls, “Improve the model for everyone”, or use the Privacy Portal. Giving a thumbs up or down can send that whole conversation for training even if you opted out.",
    retention: "Saved chats stay until you delete them. A deleted chat is scheduled for permanent deletion within 30 days unless it was already de-identified or must be kept for security or legal reasons. A Temporary chat stays out of your history, is not used to improve models while it stays temporary, and may be kept for up to 30 days for safety. It can use your memories if you leave it personalised; you can turn personalisation off when you start it. If you save it, it becomes a normal chat under your normal settings.",
    adminSees: "Nobody at your company. It is your account.",
    humanReview: "Not stated on the consumer pages we checked; the policy allows retention for fraud, abuse and safety reasons.",
    terms: { title: "Data controls in ChatGPT (OpenAI Help)", url: "https://help.openai.com/en/articles/7730893", find: "Improve the model for everyone" },
    verifiedOn: CHECKED,
  },
  {
    tool: "chatgpt",
    tier: "consumer-paid",
    label: "ChatGPT Go, Plus and Pro",
    tell: "Personal, with Go, Plus or Pro, at the bottom of the rail. Paying changes the model, not the account.",
    trains: "Same as Free. OpenAI groups Free, Plus and Pro together as services for individuals, with the same default and the same opt-out. Its training page does not name Go, so treat it the same and check the switch. Paying does not turn training off.",
    retention: "Same as Free.",
    adminSees: "Nobody at your company. It is your account.",
    humanReview: "Same as Free.",
    terms: { title: "How your data is used to improve model performance (OpenAI Help)", url: "https://help.openai.com/en/articles/5722486", find: "services for individuals" },
    verifiedOn: CHECKED,
  },
  {
    tool: "chatgpt",
    tier: "enterprise",
    label: "ChatGPT Business and Enterprise",
    tell: "Your company's name and a Business or Enterprise workspace at the bottom of the rail. OpenAI now calls the old Team tier Business.",
    trains: "No, not by default. OpenAI's enterprise page says business data is used for training only if your company has opted in to share it. Its help page says a thumbs up or down on these plans does not open that chat to training.",
    retention: "Workspace admins control how long data is kept. Deleted conversations are removed from OpenAI's systems within 30 days unless the law requires longer; on Business, also where needed to protect OpenAI's services or others from harm.",
    adminSees: "Yes. Business workspace admins can view, access, export and delete members' conversations. Enterprise admins get an audit log of conversations through the Compliance API.",
    humanReview: "Business: authorised staff for engineering support, abuse investigation and legal compliance, plus contractors bound by confidentiality who review only for abuse and misuse. Enterprise: authorised staff only, to resolve incidents, recover a conversation with your permission, or where the law requires.",
    terms: { title: "Enterprise privacy at OpenAI", url: "https://openai.com/enterprise-privacy/", find: "we do not use your business data for training our models" },
    verifiedOn: CHECKED,
  },

  /* ---- Gemini (Google) ---- */
  {
    tool: "gemini",
    tier: "consumer-free",
    label: "Gemini app, personal Google account",
    tell: "Nothing under your name at the foot of the nav, an Upgrade button top-right, and no Workspace domain.",
    trains: "Yes, by default, while the History setting is on: Google uses your chats to improve its services, including training its generative AI models. Turn History off and future chats are not used for training unless you send feedback. They are still kept for around two months, and people may still review them.",
    retention: "Chats are deleted after 18 months by default; you can choose 3 or 36 months, or keep them. With History off, new chats are still kept for around two months. A Temporary chat is also kept for around two months and is not used for training. Chats picked for human review are kept for up to three years and are not removed when you delete your history.",
    adminSees: "Nobody at your company. It is your account.",
    humanReview: "Yes, even with History off. A subset of chats is reviewed by people, including Google's service providers, separated from your account. Google's own page says not to enter confidential information you would not want a reviewer to see.",
    terms: { title: "Gemini Apps Privacy Hub (Google Support)", url: "https://support.google.com/gemini/answer/13594961", find: "reviewed by human reviewers" },
    verifiedOn: CHECKED,
  },
  {
    tool: "gemini",
    tier: "consumer-paid",
    label: "Google AI Plus, Pro and Ultra",
    tell: "Plus, Pro or Ultra under your name at the foot of the nav, but still no Workspace domain.",
    trains: "The same consumer Privacy Hub applies; no vendor page we checked gives a paid personal plan different data handling. Treat it as the free tier.",
    retention: "Same as the free Gemini app.",
    adminSees: "Nobody at your company. It is your account.",
    humanReview: "Same as the free Gemini app.",
    terms: { title: "Gemini Apps Privacy Hub (Google Support)", url: "https://support.google.com/gemini/answer/13594961", find: "What does the History setting control" },
    verifiedOn: CHECKED,
  },
  {
    tool: "gemini",
    tier: "enterprise",
    label: "Gemini in Google Workspace (work account)",
    tell: "Workspace and your company's domain at the bottom of the rail.",
    trains: "No. Google's Workspace page says your content is not human reviewed or used to train generative AI models outside your domain without permission. Prompts are customer data under the Workspace data processing terms.",
    retention: "Admins choose whether conversation history is kept and for how long: 3, 18 or 36 months, with 18 as the default. With history off, new chats are kept for up to 72 hours. Feedback may be kept for up to 18 months.",
    adminSees: "Yes. Admins get audit logs of Gemini activity, and can manage how long Workspace data is kept with Vault. Google says Vault does not cover team plan chats in Gemini for business.",
    humanReview: "No. Google's Workspace page says your content is not human reviewed or used for model training outside your domain without permission.",
    terms: { title: "Generative AI in Google Workspace Privacy Hub", url: "https://knowledge.workspace.google.com/admin/generative-ai/generative-ai-in-google-workspace-privacy-hub", find: "not human reviewed or otherwise used for Generative AI model training" },
    verifiedOn: CHECKED,
  },

  /* ---- Claude (Anthropic) ---- */
  {
    tool: "claude",
    tier: "consumer-free",
    label: "Claude Free",
    tell: "Free after your name in the account line, no company name.",
    trains: "If you allow it. Anthropic's privacy page says chats are used to improve Claude when the Model Improvement setting under Privacy is on, and flagged chats may be used for safety work. Its price page lists training as opt-out on Free, Pro, Max and Ultra, so check the switch in Settings, Privacy. Incognito chats are not used even when the setting is on.",
    retention: "If you allow training, chats are kept in de-identified form for up to 5 years. A deleted chat leaves your history at once and Anthropic's storage within 30 days. Chats flagged for a policy breach can be kept for up to 2 years, and safety scores for up to 7 years. A chat you rate with a thumbs up or down is kept for 5 years.",
    adminSees: "Nobody at your company. It is your account.",
    humanReview: "Not by default. Anthropic says its staff can see a chat only if you send it as feedback, or if designated Trust and Safety staff need to check it for a policy breach.",
    terms: { title: "Is my data used for model training? (Claude Privacy Center)", url: "https://privacy.claude.com/en/articles/10023580", find: "use your chats and coding sessions to improve Claude" },
    verifiedOn: CHECKED,
  },
  {
    tool: "claude",
    tier: "consumer-paid",
    label: "Claude Pro, Max and Ultra",
    tell: "Pro, Max or Ultra after your name in the account line, no company name.",
    trains: "Same as Free: your choice under Settings, Privacy, plus safety-flagged conversations. Paying does not turn training off.",
    retention: "Same as Free.",
    adminSees: "Nobody at your company. It is your account.",
    humanReview: "Same as Free.",
    terms: { title: "How long do you store my data? (Claude Privacy Center)", url: "https://privacy.claude.com/en/articles/10023548", find: "up to 5 years" },
    verifiedOn: CHECKED,
  },
  {
    tool: "claude",
    tier: "enterprise",
    label: "Claude Team and Enterprise",
    tell: "Your company's name and Team or Enterprise in the account line.",
    trains: "No, not by default. Anthropic's page says inputs and outputs from its commercial products, Claude for Work included, are not used to train its models. They can be if someone sends feedback with the thumbs up or down button, which an owner can switch off for the whole organisation, or if the organisation chooses to allow it.",
    retention: "Team: kept to run the product; a deleted chat leaves Anthropic's storage within 30 days. Enterprise: kept indefinitely by default unless an owner sets a retention period, minimum 30 days.",
    adminSees: "Partly on Team: an owner can request a data export that may contain conversations. On Enterprise: audit logs and, if an owner turns it on, a Compliance API that includes chat data.",
    humanReview: "Not stated on the commercial pages we checked. Anthropic says that for some models it requires limited data retention and review as part of its safety work.",
    terms: { title: "Is my data used for model training? Commercial products (Claude Privacy Center)", url: "https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training", find: "we will not use your inputs or outputs from our commercial products" },
    verifiedOn: CHECKED,
  },

  /* ---- Copilot (Microsoft) ---- */
  {
    tool: "copilot",
    tier: "consumer-free",
    label: "Microsoft Copilot app on a personal Microsoft account",
    tell: "A Personal badge in the rail, no company name, no Work label under your name and no green shield.",
    trains: "Depends on the app. Microsoft says the new Microsoft Copilot app, out since 18 August 2026, does not use your prompts, responses or files to train its foundation models. The older app did, unless you opted out. Sign in to the new app by 31 December 2026 to keep your older chats.",
    retention: "New app: how long chats are kept is not stated on Microsoft's pages. Older app: 18 months by default. You can delete chats in the app, or all activity from the Microsoft privacy dashboard.",
    adminSees: "Nobody at your company. It is your account.",
    humanReview: "Older app: some conversations are reviewed by people as well as automatically, and you cannot opt out of that. New app: not stated on the pages we checked.",
    terms: { title: "Microsoft Copilot app: your activity history (Microsoft Support)", url: "https://support.microsoft.com/en-us/privacy/microsoft-copilot/activity-history", find: "aren't used to train foundation models" },
    verifiedOn: CHECKED,
  },
  {
    tool: "copilot",
    tier: "consumer-paid",
    label: "Copilot with a Microsoft 365 home plan (Personal, Family, Premium or Pro)",
    tell: "Your home plan on a personal Microsoft account; no company name.",
    trains: "No. Inside Word, Excel and the other Microsoft 365 apps on a home plan, Microsoft says prompts, responses and file contents are not used to train foundation models. Chat in the Copilot app follows the same pages as the free personal account.",
    retention: "Not stated on the home apps page. You can export your activity from the Microsoft privacy dashboard.",
    adminSees: "Nobody at your company. It is your account.",
    humanReview: "Not stated on the home apps page.",
    terms: { title: "Copilot in Microsoft 365 apps for home: your data and privacy", url: "https://support.microsoft.com/en-us/privacy/copilot-in-microsoft-365-apps-for-home-your-data-and-privacy", find: "aren't used to train foundation models" },
    verifiedOn: CHECKED,
  },
  {
    tool: "copilot",
    tier: "enterprise",
    label: "Microsoft Copilot and Microsoft Copilot Chat on a work account",
    tell: "A Work label under your name and a green shield. The app once called Microsoft 365 Copilot is now Microsoft Copilot; the licence keeps the name Microsoft 365 Copilot.",
    trains: "No. Microsoft's page says prompts, responses and data reached through Microsoft Graph are not used to train foundation models, and they are covered by the same commitments as your company's email and files.",
    retention: "Prompts and responses are stored with your company's other Microsoft 365 content and kept for as long as its retention policy says. You can delete your Copilot activity history in the My Account portal.",
    adminSees: "Yes. Microsoft's own staff-facing page says your prompts and responses are logged and your IT admin can use Microsoft's search and audit tools to view them.",
    humanReview: "No. Microsoft says its Copilot services have opted out of the abuse monitoring that includes human review.",
    terms: { title: "Data, Privacy, and Security for Microsoft Copilot (Microsoft Learn)", url: "https://learn.microsoft.com/en-us/copilot/plan/microsoft-365-copilot-privacy", find: "aren't used to train foundation LLMs" },
    verifiedOn: CHECKED,
  },
];

export function vendorFact(tool: Tool, tier: SimTier): VendorFact | undefined {
  return VENDORS.find((v) => v.tool === tool && v.tier === tier);
}

export const VENDOR_TERMS_INTRO = "Every tool publishes what it does with your inputs. Here is where each one says it, and the sentence to look for. The date is when we last checked.";
