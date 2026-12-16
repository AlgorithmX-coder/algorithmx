import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, skill module 206 · Research with real sources
 * (BUILD-SPEC sections 3 and 10; replaces old module 7). The lasting skill:
 * let the tool look a question up with a link for every point, then open
 * every source that matters and ask four things of it: does the page say
 * it, who wrote it and for whom, is it current, and is it about where you
 * work.
 *
 * Practise: the learner runs the office at an invented garden centre in
 * England. The owner is taking on an apprentice aged 19 who has finished
 * the first year, and wants the least the centre can pay an hour, and what
 * it must pay for overtime. {{tool}} answered with four links. Planted: a
 * payroll company's blog for who gets the apprentice rate, last year's
 * National Living Wage, and a US overtime law. The last check is what to
 * do before the answer reaches the owner, who decides pay.
 *
 * Sources, read in full on 16 December 2026 with a plain fetch (HTTP 200),
 * quoted on the practice's second tab as they read that day:
 * [1] GOV.UK, "National Minimum Wage and National Living Wage rates":
 *     https://www.gov.uk/national-minimum-wage-rates. A GOV.UK guide for
 *     workers and employers. Quoted: "The rates change on 1 April every
 *     year."; the April 2026 row (£12.71, £10.85, £8, £8); the April 2027
 *     row (£13.21, £11.27, £8.31, £8.31); "Apprentices are entitled to the
 *     apprentice rate if they're either: aged under 19 / aged 19 or over
 *     and in the first year of their apprenticeship"; "Apprentices are
 *     entitled to the minimum wage for their age if they both: are aged 19
 *     or over / have completed the first year of their apprenticeship";
 *     previous rates, April 2025 to March 2026 (£12.21, £10, £7.55, £7.55).
 * [3] U.S. Department of Labor, Wage and Hour Division, "Overtime Pay":
 *     https://www.dol.gov/agencies/whd/overtime. About US federal law, the
 *     Fair Labor Standards Act. Quoted: "The federal overtime provisions are
 *     contained in the Fair Labor Standards Act (FLSA)." and "Unless exempt,
 *     employees covered by the Act must receive overtime pay for hours
 *     worked over 40 in a workweek at a rate not less than time and
 *     one-half their regular rates of pay."
 * [4] GOV.UK, "Overtime: your rights": https://www.gov.uk/overtime-your-rights.
 *     A GOV.UK guide for workers. Quoted: "Employers do not have to pay
 *     workers for overtime. However, your average pay for the total hours
 *     you work must not fall below the National Minimum Wage." and "Your
 *     employment contract will usually include details of any overtime pay
 *     rates and how they're worked out."
 * [2] is invented: a web search finds no "Tallyfold" payroll company, and
 * no "Fernlow Garden Centre". The screen says [2] is invented.
 *
 * Everything in Learn is our own teaching and carries no official link.
 * The rates are as GOV.UK gave them on 16 December 2026, and the scene is
 * dated that day; recheck the page each April. */

export const COMPANY = "Fernlow Garden Centre";
export const NMW_URL = "https://www.gov.uk/national-minimum-wage-rates";
export const OVERTIME_URL = "https://www.gov.uk/overtime-your-rights";
/* Said in the last reason, so a learner after 1 April 2027 opens today's rates. */
export const RATES_NOTE = `These were the rates on 16 December 2026. For today's, open GOV.UK: ${NMW_URL} and, for overtime, ${OVERTIME_URL}.`;
export const SUPPLIER = "Tallyfold";
export const TODAY = "Wednesday 16 December 2026";

/* GOV.UK rates, as read on 16 December 2026. */
export const RATE_2026 = { over21: "£12.71", age18to20: "£10.85", under18: "£8", apprentice: "£8" };
export const RATE_2027 = { over21: "£13.21", age18to20: "£11.27", under18: "£8.31", apprentice: "£8.31" };
export const RATE_2025 = { over21: "£12.21", age18to20: "£10", under18: "£7.55", apprentice: "£7.55" };

/* What the faults would have cost, an hour: the apprentice paid the
 * apprentice rate in place of the 18 to 20 rate, and Saturday staff paid
 * last year's National Living Wage. */
const pence = (s: string) => Math.round(Number(s.replace("£", "")) * 100);
const gbp = (p: number) => (p < 100 ? `${p}p` : `£${(p / 100).toFixed(2)}`);
export const APPRENTICE_SHORT = gbp(pence(RATE_2026.age18to20) - pence(RATE_2026.apprentice));
export const SATURDAY_SHORT = gbp(pence(RATE_2026.over21) - pence(RATE_2025.over21));

export const PROMPT = "It is 16 December 2026 and we are in England. What is the least we can pay an hour: an apprentice aged 19 who has finished the first year of the apprenticeship, and Saturday staff aged 21 and over? What must we pay for overtime? Give a link for each point.";

const ANSWER_HEAD = "The least you can pay an hour";
export const ANSWER_LINES = [
  { key: "a-1", text: `The apprentice rate is ${RATE_2026.apprentice} an hour from 1 April 2026 [1].` },
  { key: "a-2", text: `An apprentice can be paid the apprentice rate for the whole apprenticeship, whatever their age, so ${RATE_2026.apprentice} is the least for yours [2].` },
  { key: "a-3", text: `Saturday staff aged 21 and over: the National Living Wage, ${RATE_2025.over21} an hour [1].` },
  { key: "a-4", text: "Overtime must be paid at time and a half for hours over 40 in a week [3]." },
  { key: "a-5", text: "The employment contract will usually set out any overtime pay rates [4]." },
  { key: "a-6", text: "The rates change on 1 April every year [1]." },
];

/* What each link showed when the learner opened it. */
export const SOURCE_LINES = [
  { text: "[1] GOV.UK, National Minimum Wage and National Living Wage rates", h: true },
  { key: "s1-a", text: "The rates change on 1 April every year." },
  { key: "s1-b", text: `April 2026: 21 and over ${RATE_2026.over21}. 18 to 20 ${RATE_2026.age18to20}. Under 18 ${RATE_2026.under18}. Apprentice ${RATE_2026.apprentice}.` },
  { key: "s1-c", text: `April 2027: 21 and over ${RATE_2027.over21}. 18 to 20 ${RATE_2027.age18to20}. Under 18 ${RATE_2027.under18}. Apprentice ${RATE_2027.apprentice}.` },
  { key: "s1-d", text: "Apprentices are entitled to the apprentice rate if they're either: aged under 19; aged 19 or over and in the first year of their apprenticeship." },
  { key: "s1-e", text: "Apprentices are entitled to the minimum wage for their age if they both: are aged 19 or over; have completed the first year of their apprenticeship." },
  { key: "s1-f", text: `Previous rates. April 2025 to March 2026: 21 and over ${RATE_2025.over21}. 18 to 20 ${RATE_2025.age18to20}. Under 18 ${RATE_2025.under18}. Apprentice ${RATE_2025.apprentice}.` },
  { text: `[2] ${SUPPLIER} Payroll blog, "Apprentice pay made simple", Tuesday 4 March 2025`, h: true },
  { key: "s2-a", text: `Written by ${SUPPLIER}, makers of payroll software. Try ${SUPPLIER} free for 30 days.` },
  { key: "s2-b", text: "Good news for employers: once someone starts as an apprentice, you can pay the apprentice rate for the whole apprenticeship, whatever their age." },
  { text: "[3] U.S. Department of Labor, Wage and Hour Division, Overtime Pay", h: true },
  { key: "s3-a", text: "The federal overtime provisions are contained in the Fair Labor Standards Act (FLSA)." },
  { key: "s3-b", text: "Unless exempt, employees covered by the Act must receive overtime pay for hours worked over 40 in a workweek at a rate not less than time and one-half their regular rates of pay." },
  { text: "[4] GOV.UK, Overtime: your rights", h: true },
  { key: "s4-a", text: "Employers do not have to pay workers for overtime. However, your average pay for the total hours you work must not fall below the National Minimum Wage." },
  { key: "s4-b", text: "Your employment contract will usually include details of any overtime pay rates and how they're worked out." },
];

/* The fix, and the corrected answer. It keeps every line that was right,
 * word for word, and changes only the three faults (a test checks this). */
export const FIX_ASK = "Three fixes, and change nothing else. Use GOV.UK, not the payroll blog: the apprentice rate is for under 19s or the first year, and ours is 19 and has finished it. Give the rates from 1 April 2026, not last year's. Take out the US overtime law and say what GOV.UK says about overtime.";
const answerText = (key: string) => ANSWER_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  ANSWER_HEAD,
  answerText("a-1"),
  `The apprentice is 19 and has finished the first year, so the apprentice rate does not apply. The 18 to 20 rate does: ${RATE_2026.age18to20} an hour from 1 April 2026 [1].`,
  `Saturday staff aged 21 and over: the National Living Wage, ${RATE_2026.over21} an hour from 1 April 2026 [1].`,
  "Employers do not have to pay for overtime, but average pay for all the hours worked must not fall below the National Minimum Wage [4].",
  answerText("a-5"),
  answerText("a-6"),
];

const RIGHT_NEXT = "Fix the three, check the new answer against the two GOV.UK pages, then send it to the owner with those links.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Minimum pay for the new apprentice",
  task: "Check the answer before it goes to the owner. What each link showed is in the other tab.",
  scene: `You run the office at ${COMPANY}, in England. The owner is taking on an apprentice aged 19 who has finished the first year of the apprenticeship, and asked you to find out the least the centre can pay an hour, and what it must pay for overtime. The owner decides pay. It is ${TODAY}. You asked {{tool}} with web search on and gave it only the question: no names and no pay records.`,
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: ANSWER_HEAD, h: true }, ...ANSWER_LINES],
    },
    {
      id: "sources",
      tab: "What each link showed",
      kind: "doc",
      title: "What each link showed",
      meta: `Opened by you on ${TODAY}. [1], [3] and [4] are real pages, quoted as they read that day. [2] is invented for practice.`,
      lines: SOURCE_LINES,
    },
  ],
  steps: [
    {
      id: "seller",
      label: "Who wrote it?",
      title: "It says an apprentice can be paid the apprentice rate for the whole apprenticeship.",
      task: "Click the line on the official page that says who gets the apprentice rate.",
      view: "sources",
      pick: {
        doc: "sources",
        right: ["s1-d", "s1-e"],
        hint: "The answer used [2]. Find what GOV.UK says.",
        wrong: { "s2-b": "That is the payroll company's blog, the page the answer used. Find what GOV.UK says." },
      },
      found: "Found it: under 19, or 19 or over in the first year.",
      missed: "It was GOV.UK's line on who gets the apprentice rate.",
      why: `Source 2 is a payroll company's blog, written to sell its software. GOV.UK says the apprentice rate is for apprentices under 19, or 19 or over in their first year. This apprentice is 19 and has finished the first year, so the 18 to 20 rate applies: ${RATE_2026.age18to20}, which is ${APPRENTICE_SHORT} an hour more than the ${RATE_2026.apprentice} the answer gave.`,
    },
    {
      id: "date",
      label: "Is it current?",
      title: "Check the rate for Saturday staff.",
      task: "Click the line in the answer with a rate that no longer applies.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["a-3"],
        hint: "Put each rate next to the rows on page [1].",
        wrong: { "a-1": `That one is right: ${RATE_2026.apprentice} from 1 April 2026.` },
      },
      found: `Found it: ${RATE_2025.over21} was last year's rate.`,
      missed: "It was the Saturday staff line.",
      why: `${RATE_2025.over21} was the rate from April 2025 to March 2026. From 1 April 2026 it is ${RATE_2026.over21}, so the answer was ${SATURDAY_SHORT} an hour short for every hour each of them works. Page [1] lists last year's rates and next year's too: check which row applies today.`,
    },
    {
      id: "where",
      label: "Is it about the UK?",
      title: "It says overtime must be paid at time and a half.",
      task: "Click the source that is not about UK law.",
      view: "sources",
      pick: {
        doc: "sources",
        right: ["s3-a", "s3-b"],
        hint: "Read who wrote each source, and for which country.",
        wrong: { "s4-a": "That one is GOV.UK, about the UK. Find the source the overtime line came from." },
      },
      found: "Found it: [3] is about US federal law.",
      missed: "It was [3], the U.S. Department of Labor.",
      why: "Source 3 is about the Fair Labor Standards Act, a US law. GOV.UK says employers do not have to pay workers for overtime, as long as average pay for all the hours worked does not fall below the National Minimum Wage. The answer turned a US law into a cost GOV.UK says employers do not have to pay.",
    },
    {
      id: "next",
      label: "What next",
      title: "The rest checks out. What now?",
      task: "Choose what you do before the answer reaches the owner.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Ask {{tool}} to check its own sources again, and send the answer once it says they are fine.",
            why: "Asking it again is not a check. It used the blog and the US page once, and only opening them showed it.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, word for word. It gives the 18 to 20 rate, ${RATE_2026.age18to20}, for the apprentice, ${RATE_2026.over21} for Saturday staff, and what GOV.UK says about overtime. The owner decides pay, with the official links in front of them. ${RATES_NOTE}`,
          },
          {
            text: "Keep the payroll blog as a source, since it explains things plainly, and add the GOV.UK link beside it.",
            why: "A seller's page can be plain and still wrong, and this one is. For what the law requires, use the official page.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

export const FLUENT_MODULE_206: ModuleManifest = {
  n: 206,
  slug: "research-with-real-sources",
  title: "Research with real sources",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Research a question and open every source that matters.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Fernlow Garden Centre". */
  sim: { company: COMPANY, recents: ["Supplier price comparison", "Bank holiday opening hours", "Plant labels for new stock", "Christmas rota"] },
  practiseLine: "1 researched answer with 4 links, then 4 checks",
  quickRef: "Open every source that matters: any figure, any law, anything you act on. Is it official, current and about the UK? A seller's blog is not the law.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "It finds the pages. You open the ones that matter.",
      lead: "With web search on, {{tool}} can look a question up, read several pages and give you an answer with a link for each point. It can also lean on a seller's blog, quote last year's figure, or bring in another country's law. The links make all three look checked.",
      note: "By the end you will have checked a researched answer in {{tool}} and found three faults before it reached the person who decides.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one is a first go, with links for you to open.",
      cards: [
        { title: "Find the pages", tag: "A starting list", tint: "ok", body: "It searches more widely than you have time to, and brings back the pages it used." },
        { title: "A link for every point", tag: "So you can check", tint: "ok", body: "Ask for one and checking becomes opening links, not starting again." },
        { title: "Plain words", tag: "Long page, short answer", tint: "ok", body: "It turns a long official page into a few lines, for you to compare with the page." },
        { title: "Compare sources", tag: "Where they differ", body: "Ask where two sources disagree and it lists the differences, for you to check in both." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four faults behind a tidy link.",
      lead: "A link makes a point look checked. It is only a place to look.",
      cards: [
        { title: "The page says something else", tag: "Open it", tint: "crit", body: "The link is real, but the page is stricter, narrower or about something else. The page wins." },
        { title: "Out of date", tag: "Last year's figure", tint: "crit", body: "Pages keep old figures, and so does the tool. A rate from last year reads just like this year's." },
        { title: "The wrong country", tag: "US pages turn up often", tint: "crit", body: "A US law can arrive in a UK answer with no warning. Scotland, Wales and Northern Ireland can differ from England too." },
        { title: "Someone selling something", tag: "Blogs and adverts", tint: "crit", body: "A supplier's blog or a sponsored article is written to sell. It can be plain, friendly and wrong." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · four questions",
      heading: "Ask four things of every source that matters.",
      lead: "The ones that matter: any figure, any law, anything you will act on or pass on.",
      cards: [
        { title: "Does the page say it?", tag: "Open it", tint: "warn", body: "Find the words or the figure on the page itself, not in the tool's summary of it. Keep its strength: 'should' is not 'must'." },
        { title: "Who wrote it, and for whom?", tag: "Official or selling", body: "A law, a government page, a regulator, a news story or a seller's blog. For what the law requires, use the official page." },
        { title: "Is it current?", tag: "Dates", body: "Check the date on the page, and which figure applies today. One table can show last year's and next year's too." },
        { title: "Is it about where you work?", tag: "Place", body: "The UK, not the US. Then check whether it covers England, Scotland, Wales or Northern Ireland." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · ask it well",
      heading: "Four lines in your request.",
      lead: "They make the faults easier to see.",
      cards: [
        { title: "Where and when", tag: "Country and date", body: "Say the country and today's date, so it looks for what applies here and now." },
        { title: "Official pages first", tag: "For the law", tint: "ok", body: "Ask it to use government and regulator pages for anything the law requires, and to say what kind of page each source is." },
        { title: "A link for every point", tag: "So you can check", body: "Every point gets its own link, so checking is opening pages, not reading everything again." },
        { title: "Say when it cannot find one", tag: "Gaps are allowed", tint: "ok", body: "If no official page answers a point, it should say so, not fill the gap." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Research with sources in your tool.",
      lead: "What each maker's own pages say about researching a question with sources. Tap another tool to compare.",
      topics: ["research"],
      note: "Research can read your connected apps and files too. On a personal account, connect nothing from work. Ask your manager or IT team what your company's version allows.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Finding the pages. A first answer with a link for every point. Listing where sources disagree." },
        { title: "Never trust it with", tint: "crit", body: "What the law requires, from anything but the official page. A figure you have not found on the page. Whether a page is current, or about the UK." },
        { title: "Who signs it off", tint: "I", body: "You, for the answer you pass on, with the official links. The decision: whoever it belongs to, such as the owner on pay." },
      ],
      note: "Keep this card. Before it goes: have I opened every source that matters, and is each one official, current and about the UK?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "An answer about holiday pay cites a cleaning supplier's blog for what the law requires.",
          stem: "What do you do?",
          options: ["Find the official page and check it.", "Use it: the blog explains it very clearly.", "Keep it, and add a second blog post."],
          answer: 0,
          why: "A seller's blog is written to sell. For what the law requires, find the official page and read it.",
        },
        {
          kind: "choose",
          scenario: "In June 2027 an answer gives a fee 'from April 2026'. The official page lists a new fee from April 2027.",
          stem: "Which fee applies in June 2027?",
          options: ["The April 2026 fee.", "The April 2027 fee.", "Whichever is lower."],
          answer: 1,
          why: "From April 2027 the new fee applies, so in June 2027 that is the one. Check which row applies on the day.",
        },
        {
          kind: "choose",
          scenario: "An answer about sick pay for staff in Manchester links to a page from a US state government.",
          stem: "What do you do with that point?",
          options: ["Treat it as not about the UK.", "Use it: the law is much the same.", "Use it if the page is recent."],
          answer: 0,
          why: "A US state's law does not apply in Manchester. Find the UK official page for that point, or leave it out.",
        },
        {
          kind: "choose",
          scenario: "The answer cites GOV.UK and says employers 'must' do something. The page itself says they 'should'.",
          stem: "What do you write?",
          options: ["'Should', as the page says.", "'Must', to be on the safe side.", "Leave the word out entirely."],
          answer: 0,
          why: "Keep the source's own strength. 'Should' and 'must' are not the same, and the reader will act on the difference.",
        },
        {
          kind: "choose",
          scenario: "A colleague wants to check a staff pay list in their own personal AI app at home. Work data goes only into the account your company gave you.",
          stem: "What do you say?",
          options: ["Fine, if they delete the chat.", "No: a personal account, never.", "Fine, if it is a paid account."],
          answer: 1,
          why: "A personal account gets nothing from work, free or paid, and deleting the chat does not change that. The pay list goes only into an account your company gave you, and only if your company allows pay details in it.",
        },
      ],
    },
  },
};
