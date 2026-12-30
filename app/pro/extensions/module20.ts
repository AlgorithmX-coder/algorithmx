import type { ExtensionManifest } from "./types";

/* Module 20 Extension: "Our first security hire". Nothing new is taught: all
 * five Module 20 topics (the real entry roles; what each job actually does;
 * the certification roadmap; the honest market; your background as an
 * asset) are used at once by one small freight company planning its first
 * security hire and growing one of its own staff into the field. Dunmarsh
 * Freight is made up, and so are the applicants. No salaries or prices.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Dunmarsh Freight arranges shipping for importers and exporters: 60
 *   staff, one office by the port.
 * - An outside IT company patches and hardens every laptop and server, and
 *   sets up and removes staff access, under contract. The EDR raises alerts,
 *   but nobody reads them: 40 went unread last month.
 * - Two big customers now send security questionnaires, and one asks for a
 *   yearly, independent test of the customer portal.
 * - The accounts supervisor has asked to move into security, towards the
 *   risk and audit side. She has no certificates yet.
 * - The draft advert for the first hire, an entry-level role, asks for an
 *   advanced certificate and five years' experience.
 * - The shortlist: four applicants (task 2), each described there.
 * - What the operations director has been told (task 4): six claims, each
 *   shown there. */

const module20Extension: ExtensionManifest = {
  module: 20,
  unit: "module-20-ext",
  title: "Our first security hire",
  rowTitle: "Extension: our first security hire",
  rowSummary: "Help a small freight company plan its first security hire: match its security work to the roles, weigh four applicants' backgrounds, set a colleague's certificate path, sort the hype from the honest, and write a one-page hiring plan. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 20 mapped the way in: the real entry roles, what each job does day to day, the certificate roadmap, the honest market, and your background as an asset. Here you see it from the other side of the desk, as a small company plans its first security hire.",
  brief: {
    from: "From the operations director",
    initials: "OD",
    quote: "\"We have never had anyone in security. Customers are asking questions we cannot answer, and our accounts supervisor wants to move into it. I have a shortlist and a draft advert, and a lot of advice I am not sure about. Can you give me one page: who we hire first, and how we grow our own?\"",
    note: "Dunmarsh Freight is a made-up company of 60 people, built for this exercise, and so are the applicants. Everything happens on paper and in your browser: you read the notes and make the calls.",
  },
  notes: {
    file: "dunmarsh-hiring.txt \u00b7 your notes",
    place: "Dunmarsh Freight",
    items: [
      { lead: "The company", text: "arranges shipping for importers and exporters: 60 staff, one office by the port." },
      { lead: "The outside IT company", text: "patches and hardens every laptop and server, and sets up and removes staff access, under contract." },
      { lead: "The EDR", text: "raises alerts, but nobody reads them: 40 went unread last month." },
      { lead: "Customers", text: ": two big ones now send security questionnaires, and one asks for a yearly, independent test of the customer portal." },
      { lead: "The accounts supervisor", text: "has asked to move into security, towards the risk and audit side. She has no certificates yet." },
      { lead: "The draft advert", text: "for the first hire, an entry-level role, asks for an advanced certificate and five years' experience." },
    ],
  },
  tasks: [
    {
      id: "work",
      kind: "classify",
      title: "Match the work to the roles",
      minutes: 8,
      summary: "Six pieces of security work Dunmarsh needs done. For each, say which role does it, and who should do it at Dunmarsh.",
      label: "The security work \u00b7 six pieces",
      itemHead: "Work",
      fields: [
        {
          id: "role",
          label: "Which role",
          name: "the role",
          miss: "Not quite. Think about each role's real day: alerts and investigation, risk and paperwork, hands-on systems, or scoped testing.",
          options: [
            { id: "soc", label: "SOC analyst", short: "SOC analyst" },
            { id: "grc", label: "GRC: governance, risk and compliance", short: "GRC" },
            { id: "itsec", label: "IT security", short: "IT security" },
            { id: "pentest", label: "Penetration tester", short: "Penetration tester" },
          ],
        },
        {
          id: "who",
          label: "Who does it at Dunmarsh",
          name: "who does it",
          miss: "Not quite. Check the notes: what does the IT company already do, and what does the accounts supervisor want to move towards?",
          options: [
            { id: "hire", label: "The first hire", short: "The first hire" },
            { id: "grow", label: "The accounts supervisor, as she grows into it", short: "The accounts supervisor" },
            { id: "itco", label: "The outside IT company, as now", short: "The IT company, as now" },
            { id: "outside", label: "An outside specialist, once a year", short: "An outside specialist" },
          ],
        },
      ],
      items: [
        {
          id: "alerts",
          label: "Work through the EDR's alerts each morning, decide which are real, escalate what matters, and write it up",
          short: "the EDR alerts",
          sheet: "Work through the EDR's alerts",
          accept: { role: ["soc"], who: ["hire"] },
          why: "Triage, investigation and notes are the SOC analyst's day, and nobody does it now: 40 alerts went unread. This is the gap the first hire fills.",
          notes: {
            role: {
              grc: "GRC assesses risk and runs audits; it does not work through alerts as they come in.",
              itsec: "IT security builds and fixes systems. Deciding which alerts are real is the analyst's day.",
              pentest: "A tester attacks on purpose, with permission. Reading the alerts that come in is the defender's job.",
            },
            who: {
              grow: "She is moving towards risk and audit, not alert work.",
              itco: "The notes say what the IT company does: patching, hardening and access. Nobody reads the alerts.",
              outside: "Alerts come in every day. Once a year would leave them unread, as now.",
            },
          },
        },
        {
          id: "questions",
          label: "Answer customers' security questionnaires, and keep the risk register up to date",
          short: "the questionnaires",
          sheet: "Customer questionnaires and the risk register",
          accept: { role: ["grc"], who: ["grow"] },
          why: "Risk, policy and explaining security in business terms is GRC, the side the accounts supervisor wants to move towards.",
          notes: {
            role: {
              soc: "Alerts are the analyst's day. Questionnaires and the risk register are paperwork and judgement: GRC.",
              itsec: "IT security changes systems. Answering customers about risk is GRC.",
              pentest: "Nothing is being tested here: it is risk and paperwork.",
            },
            who: {
              hire: "The first hire is needed for the unread alerts. This is the risk side, where the accounts supervisor is heading.",
              itco: "The IT company does patching and access. Answering customers about risk is not in its contract.",
              outside: "Questionnaires arrive through the year, and they need someone who knows Dunmarsh.",
            },
          },
        },
        {
          id: "suppliers",
          label: "Check a new supplier's security before the contract is signed",
          short: "the supplier checks",
          sheet: "Check suppliers before signing",
          accept: { role: ["grc"], who: ["grow"] },
          why: "Third-party risk is classic GRC work: due diligence before trust. It suits someone who already knows contracts and accounts.",
          notes: {
            role: {
              soc: "No alert is involved: it is checking a supplier before trusting it. That is GRC.",
              itsec: "Nothing is configured: it is judging a supplier's risk. That is GRC.",
              pentest: "Testing a supplier's systems would need their permission. This is reviewing their answers: GRC.",
            },
            who: {
              hire: "The first hire is for the alerts. Supplier checks are risk work, the accounts supervisor's direction.",
              itco: "It is not in the IT company's contract, and it is judging a supplier's risk, not fixing systems.",
              outside: "New suppliers come along through the year; checking them is ongoing risk work.",
            },
          },
        },
        {
          id: "patch",
          label: "Patch and harden every laptop and server",
          short: "patching and hardening",
          sheet: "Patch and harden the machines",
          accept: { role: ["itsec"], who: ["itco"] },
          why: "Hands-on hardening and patching is IT security's daily bread, and the IT company already does it under contract.",
          notes: {
            role: {
              soc: "An analyst investigates alerts. Patching and hardening is hands-on systems work: IT security.",
              grc: "GRC might check it is done. Doing it is IT security.",
              pentest: "A tester finds weaknesses; patching fixes them. That is IT security.",
            },
            who: {
              hire: "The IT company already does this under contract. The first hire is needed for what nobody does: the alerts.",
              grow: "She is heading for risk and audit, and the IT company already does this.",
              outside: "Patching is ongoing, not once a year, and the IT company already does it.",
            },
          },
        },
        {
          id: "access",
          label: "Set up access for new starters, and remove it for leavers",
          short: "starters and leavers",
          sheet: "Access for starters and leavers",
          accept: { role: ["itsec"], who: ["itco"] },
          why: "Configuring access is IT security work, and the notes say the IT company already does it.",
          notes: {
            role: {
              soc: "Nothing is being investigated: it is setting up accounts. That is IT security.",
              grc: "GRC writes the rule; setting up the access is IT security.",
              pentest: "Nothing is being tested: it is everyday access work.",
            },
            who: {
              hire: "The IT company already sets up and removes access. The first hire is for the alerts.",
              grow: "The IT company already does this, under contract.",
              outside: "Starters and leavers come all year: it cannot wait for a yearly visit.",
            },
          },
        },
        {
          id: "portal",
          label: "A scoped, authorised test of the customer portal once a year, with a written report",
          short: "the yearly portal test",
          sheet: "Yearly test of the customer portal",
          accept: { role: ["pentest"], who: ["outside"] },
          why: "Scoped, authorised testing and a clear report is the penetration tester's day: a role reached with experience, so it is bought in once a year.",
          notes: {
            role: {
              soc: "An analyst defends and investigates. A scoped test is the tester's job.",
              grc: "GRC might arrange it and read the report. Doing the test is the tester's job.",
              itsec: "IT security fixes what the test finds. The test itself is the tester's.",
            },
            who: {
              hire: "Penetration testing is usually a destination, reached with experience: not a first job.",
              grow: "She is heading for risk and audit, and testing takes deep, experienced skill.",
              itco: "The customer asks for an independent test: not by the company that looks after the systems.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each piece of work ask what the day looks like: alerts, paperwork and risk, hands-on systems, or a scoped test. Then check the notes for who already does it.",
        hint: "Two pieces are GRC, for the accounts supervisor. Two are IT security, which the IT company already does. One is the unread alerts. One is a yearly test.",
        why: "Cyber security is many jobs, not one. Match the work to the role's real day, and remember penetration testing is usually reached later, with experience.",
        answer: [
          "The EDR alerts: SOC analyst, the first hire",
          "Questionnaires and the risk register: GRC, the accounts supervisor",
          "Supplier checks: GRC, the accounts supervisor",
          "Patching and hardening: IT security, the IT company as now",
          "Starters and leavers: IT security, the IT company as now",
          "The yearly portal test: penetration tester, an outside specialist",
        ],
      },
    },
    {
      id: "fit",
      kind: "rate",
      title: "Weigh the shortlist",
      minutes: 8,
      summary: "Four applicants, none from security. Rate how well each background fits the SOC analyst's day, the GRC day and the IT security day.",
      words: {
        label: "How well each background fits \u00b7 low, medium or high",
        rowHead: "Applicant",
        dominant: "The role this background fits best should be High.",
        flat: "If every role is High, nothing stands out. Which day does this background fit best?",
        far: "Read the background again against what each role does day to day.",
        note: "L = low, M = medium, H = high. One step either way counts as close enough, except the role each background fits best: that one must be High.",
      },
      rows: [
        { id: "a", label: "Applicant A: eight years as a ward nurse. Calm in emergencies, works through a queue of patients, writes careful notes at every handover.", short: "applicant A", why: "A queue to work through, calm when something is real, careful notes at every handover: that is the SOC analyst's day. Some of it carries to GRC; little to hands-on IT." },
        { id: "b", label: "Applicant B: a paralegal. Drafted contracts, checked suppliers' terms, and explained rules to people who are not lawyers.", short: "applicant B", why: "Contracts, supplier checks and explaining rules in plain words are the GRC day. Little of it is alert work or hands-on systems." },
        { id: "c", label: "Applicant C: three years on an IT helpdesk. Sets up laptops, applies updates, and enjoys fixing things.", short: "applicant C", why: "Building and fixing real systems is IT security's day. Helpdesk tickets are a queue too, so the SOC fits in part; GRC least." },
        { id: "d", label: "Applicant D: a warehouse shift manager. Plans rotas, runs stock audits, trains new staff, and stays calm when a lorry is late.", short: "applicant D", why: "Audits, process and organising people are GRC strengths, and calm under pressure helps in a SOC too. Little is hands-on IT." },
      ],
      cols: [
        { id: "soc", label: "SOC analyst", short: "SOC" },
        { id: "grc", label: "GRC", short: "GRC" },
        { id: "itsec", label: "IT security", short: "IT sec" },
      ],
      scale: ["Low", "Medium", "High"],
      answer: {
        a: { soc: 2, grc: 1, itsec: 0 },
        b: { soc: 0, grc: 2, itsec: 0 },
        c: { soc: 1, grc: 0, itsec: 2 },
        d: { soc: 1, grc: 2, itsec: 0 },
      },
      dominant: { a: ["soc"], b: ["grc"], c: ["itsec"], d: ["grc"] },
      stuck: {
        nudge: "For each applicant, picture the role's real day: a queue of alerts and careful notes, risk and paperwork, or building and fixing systems. Which day would they be good at?",
        hint: "The nurse's queue and handover notes are an analyst's day. The paralegal and the shift manager both lean to GRC. The helpdesk worker builds and fixes things.",
        why: "Many people come to cyber from elsewhere. Match the strengths a background really brings to what each role does day to day.",
        answer: [
          "Applicant A, the nurse: SOC High, GRC Medium, IT security Low",
          "Applicant B, the paralegal: SOC Low, GRC High, IT security Low",
          "Applicant C, the helpdesk: SOC Medium, GRC Low, IT security High",
          "Applicant D, the shift manager: SOC Medium, GRC High, IT security Low",
        ],
      },
    },
    {
      id: "path",
      kind: "chain",
      title: "Set the certificate path",
      minutes: 7,
      summary: "The accounts supervisor's certificates, shuffled. Put them in a sensible order, then say what the draft advert for the first hire should ask for.",
      orderLabel: "Her certificate path \u00b7 first step at the top",
      steps: [
        { id: "found", label: "A foundation certificate, such as ISC2's Certified in Cybersecurity" },
        { id: "secplus", label: "CompTIA Security+, the entry standard most UK junior roles ask for" },
        { id: "grc", label: "A GRC-focused certificate, towards the risk and audit work" },
        { id: "adv", label: "Advanced certificates later, with experience, often paid for by the employer" },
      ],
      start: ["adv", "grc", "found", "secplus"],
      pick: {
        question: "The draft advert for the first hire, an entry-level role, asks for an advanced certificate and five years' experience. What should it ask for instead?",
        noun: "change",
        cue: "pick the change",
        wrongLine: "is not the change it needs",
        answer: "entry",
        options: [
          { id: "keep", label: "Keep it: asking for more always finds better people", reason: "For an entry-level role it asks for what entry-level people do not have yet, so the right people do not apply." },
          { id: "entry", label: "Security+, or working towards it, and real work to show", reason: "Right. Security+ is the entry standard, and employers skills-test: a portfolio shows what someone can do." },
          { id: "none", label: "No certificates at all: employers ignore them now", reason: "Certificates do open doors, and many adverts ask for Security+. They help; they just do not guarantee a job." },
          { id: "degree", label: "A computer science degree in place of any certificate", reason: "Many people come in from other fields. A degree is not the entry standard for this role." },
        ],
      },
      stuck: {
        nudge: "Build the base before the prestige names. Which one is the basics, which is the widely asked-for entry standard, and which come later?",
        hint: "Foundation first, then Security+, then specialise towards GRC, and advanced ones with experience. For the advert: what does an entry-level person actually have?",
        why: "Foundation, then the recognised entry standard, then specialise, then advanced: that matches how hiring works. Certificates help, but skill shown in real work matters as much.",
        answer: [
          "A foundation certificate, such as ISC2's Certified in Cybersecurity",
          "CompTIA Security+",
          "A GRC-focused certificate",
          "Advanced certificates later, with experience",
          "The advert should ask for Security+, or working towards it, and real work to show",
        ],
      },
    },
    {
      id: "claims",
      kind: "classify",
      title: "Sort the hype from the honest",
      minutes: 7,
      summary: "Six things the operations director has been told about getting into security. For each, say whether it is hype, gloom or honest.",
      label: "What the director was told \u00b7 six claims",
      itemHead: "Claim",
      fields: [
        {
          id: "verdict",
          label: "Hype, gloom or honest?",
          name: "whether it is hype, gloom or honest",
          miss: "Not quite. Hype promises an easy walk in; gloom says it cannot be done; honest says what it really takes.",
          options: [
            { id: "hype", label: "Hype: it promises too much", short: "Hype" },
            { id: "gloom", label: "Gloom: it says it cannot be done", short: "Gloom" },
            { id: "honest", label: "Honest: it says what it really takes", short: "Honest" },
          ],
        },
      ],
      items: [
        {
          id: "millions",
          label: "\"There are millions of unfilled jobs, so anyone can walk straight in.\"",
          short: "the millions of jobs",
          sheet: "Millions of unfilled jobs, walk straight in",
          accept: { verdict: ["hype"] },
          why: "Headline figures like this are widely debated. Entry-level roles are real but competitive: nobody simply walks in.",
          notes: {
            verdict: {
              gloom: "It is the opposite of gloom: it makes getting in sound easy, which it is not.",
              honest: "The real picture is real demand but a competitive entry level, not a walk-in.",
            },
          },
        },
        {
          id: "degree",
          label: "\"Nobody gets in without a computer science degree.\"",
          short: "the degree claim",
          sheet: "Nobody gets in without a degree",
          accept: { verdict: ["gloom"] },
          why: "Many people come in from teaching, healthcare, law and more. A degree is one route, not the only one.",
          notes: {
            verdict: {
              hype: "It does not promise too much: it shuts a door that is open.",
              honest: "Many security people came from other fields without that degree.",
            },
          },
        },
        {
          id: "portfolio",
          label: "\"Entry-level roles are real but competitive: a portfolio helps you stand out.\"",
          short: "the portfolio claim",
          sheet: "Real but competitive; a portfolio helps",
          accept: { verdict: ["honest"] },
          why: "That is the honest middle: real demand, real competition, and proof of skill sets people apart.",
          notes: {
            verdict: {
              hype: "It promises nothing easy: it says entry is competitive.",
              gloom: "It says roles are real and says how to stand out: that is not gloom.",
            },
          },
        },
        {
          id: "cert",
          label: "\"Get one certificate and the job is guaranteed.\"",
          short: "the guaranteed job",
          sheet: "One certificate guarantees a job",
          accept: { verdict: ["hype"] },
          why: "Certificates open doors, but employers skills-test. No certificate guarantees a job.",
          notes: {
            verdict: {
              gloom: "It is not gloomy: it promises far too much.",
              honest: "Certificates help, but they do not guarantee anything on their own.",
            },
          },
        },
        {
          id: "age",
          label: "\"After 40 it is too late to change into security.\"",
          short: "the age claim",
          sheet: "Too late after 40",
          accept: { verdict: ["gloom"] },
          why: "Career-changers are everywhere in security, and their earlier work is often an asset.",
          notes: {
            verdict: {
              hype: "It promises nothing: it says a door is shut that is not.",
              honest: "People change into security at every age; their background often helps.",
            },
          },
        },
        {
          id: "network",
          label: "\"Talking to people in the field turns up roles that are never advertised.\"",
          short: "the networking claim",
          sheet: "Networking finds unadvertised roles",
          accept: { verdict: ["honest"] },
          why: "Networking surfaces opportunities and relationships that lead to jobs: one of the things that really helps.",
          notes: {
            verdict: {
              hype: "It promises no easy job: it says where some jobs are found.",
              gloom: "It is hopeful and practical, not gloomy.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each claim ask: does it make it sound easy, impossible, or does it say what it really takes?",
        hint: "Two are hype, two are gloom, and two are honest.",
        why: "Beyond the hype and the gloom: real demand, a competitive entry level, and what helps is a portfolio, the right certificates, networking and persistence.",
        answer: [
          "Millions of unfilled jobs, walk straight in: hype",
          "Nobody gets in without a degree: gloom",
          "Real but competitive; a portfolio helps: honest",
          "One certificate guarantees a job: hype",
          "Too late after 40: gloom",
          "Networking finds unadvertised roles: honest",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the operations director",
      minutes: 5,
      summary: "Your answers become a one-page hiring plan. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your one-pager for the operations director: who Dunmarsh hires first and why, and how the accounts supervisor grows into security.",
      placeholder: "Our first hire should be...",
      minWords: 20,
      mention: {
        anyOf: ["analyst", "soc", "alert", "edr", "grc", "accounts supervisor", "security+", "foundation", "applicant", "nurse", "portal", "dunmarsh", "advert", "risk"],
        hint: "name something from Dunmarsh's own situation: such as the unread alerts, the applicants or the accounts supervisor",
      },
      model: "Our first hire should be an entry-level security analyst to work through the EDR alerts nobody reads, and of the four applicants the former ward nurse fits that day best. The yearly portal test stays with an outside specialist, and our accounts supervisor grows into the risk side with a foundation certificate first, then Security+.",
      checks: [
        { id: "top", label: "Names the first hire: an analyst for the unread alerts", anyOf: ["analyst", "soc", "alerts"] },
        { id: "outside", label: "Keeps the portal test with an outside specialist", anyOf: ["outside", "specialist", "bought in", "independent"] },
        { id: "grow", label: "Says how the accounts supervisor grows into it", anyOf: ["foundation", "security+", "grc", "risk side", "certificate"] },
      ],
      stuck: {
        nudge: "Write it for a director who has never hired for security. What gap does the first hire fill, and who fits it?",
        hint: "Lead with the unread alerts and the analyst role, and which applicant fits. Then the portal test, and the accounts supervisor's path.",
        why: "Match the role to the real work and the person to the role's real day, and grow people in a sensible order, rather than chasing titles.",
        answer: [
          "Our first hire should be an entry-level security analyst to work through the EDR alerts nobody reads, and of the four applicants the former ward nurse fits that day best.",
          "The yearly portal test stays with an outside specialist, and our accounts supervisor grows into the risk side with a foundation certificate first, then Security+.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m20t1", title: "The real entry roles" },
      question: "Why is the yearly portal test not a job for Dunmarsh's first hire?",
      options: [
        { id: "a", label: "Testing a portal is against the law in the UK", reason: "Scoped, authorised testing is lawful. The point is that it takes experience." },
        { id: "b", label: "Customers will only accept a test from a big company", reason: "The customer asks for an independent test, not a big name. The reason here is the skill it takes." },
        { id: "c", label: "Pen testing is usually reached later, with experience", reason: "Right. It is a destination, not a start: the first hire's open door is the analyst role." },
        { id: "d", label: "A first hire is never allowed near the portal", reason: "Nothing says that. It is about the deep skill a test needs, which comes with experience." },
      ],
      answer: "c",
    },
    {
      id: "q2",
      topic: { id: "m20t2", title: "What each job actually does" },
      question: "Why did the ward nurse fit the SOC analyst's day best?",
      options: [
        { id: "a", label: "A queue, calm when it is real, careful notes", reason: "Right. Triage, staying calm and documenting as you go are the analyst's day, whatever the field." },
        { id: "b", label: "Nurses already know how computer networks work", reason: "Nothing says that. It is the way of working that carries over, not IT knowledge." },
        { id: "c", label: "Hospitals use exactly the same EDR software", reason: "Nothing says that. The strengths that carry over are calm, triage and careful notes." },
        { id: "d", label: "Analysts mostly need to be good with patients", reason: "Not patients: a steady queue of alerts, judgement and notes. Those habits carry over." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "m20t3", title: "The certification roadmap" },
      question: "Why does the accounts supervisor start with a foundation certificate, not an advanced one?",
      options: [
        { id: "a", label: "Advanced certificates are only for people in the US", reason: "They are not tied to a country. They come later because they assume experience." },
        { id: "b", label: "A foundation certificate guarantees her the GRC work", reason: "No certificate guarantees work. It builds the base the next steps stand on." },
        { id: "c", label: "Foundation certificates are the only ones she can afford", reason: "Cost is not the reason given. Order is: the base first, then Security+, then specialise." },
        { id: "d", label: "The base comes first; advanced ones need experience", reason: "Right. Foundation, then Security+, then specialise, then advanced is how hiring actually works." },
      ],
      answer: "d",
    },
    {
      id: "q4",
      topic: { id: "m20t4", title: "The honest market" },
      question: "Why was \"millions of unfilled jobs, walk straight in\" hype?",
      options: [
        { id: "a", label: "There are almost no security jobs in the UK at all", reason: "That is the gloom side. Demand is real; it is the walk-straight-in part that is wrong." },
        { id: "b", label: "Entry roles are real, but competitive to get", reason: "Right. Headline figures are widely debated: beginners find a competitive entry level, not open doors." },
        { id: "c", label: "Every security job now goes to people with degrees", reason: "That is gloom, and untrue: many people come in from other fields." },
        { id: "d", label: "All of the jobs are filled by computers instead", reason: "Nothing supports that. The point is entry is competitive, not that jobs have gone." },
      ],
      answer: "b",
    },
    {
      id: "q5",
      topic: { id: "m20t5", title: "Your background as an asset" },
      question: "Applicant B has never worked in IT. Why is B still a strong GRC applicant?",
      options: [
        { id: "a", label: "GRC needs no understanding of security at all", reason: "It does: it is learnt as you go. B is strong because the work itself carries over." },
        { id: "b", label: "Anyone at all can do GRC without any training", reason: "GRC takes real skill. B's contract and supplier work is the strength." },
        { id: "c", label: "Contracts, supplier checks and plain words carry over", reason: "Right. A non-technical background is an asset when its strengths match the role's real work." },
        { id: "d", label: "Paralegals are given security jobs by law", reason: "No law does that. B's strengths simply match the GRC day." },
      ],
      answer: "c",
    },
  ],
  deliverable: {
    title: "Dunmarsh Freight: our first security hire",
    subtitle: "For the operations director \u00b7 practice exercise \u00b7 Cyber Pro Module 20 Extension",
    fileName: "dunmarsh-hiring-plan",
    heading: "A one-page hiring plan, written by you",
    tables: [
      { from: "work", heading: "The security work, and who does it" },
      { from: "claims", heading: "What we were told, sorted" },
    ],
    sections: [
      {
        heading: "The shortlist, and who we hire first",
        top: true,
        lines: [
          "Applicant A, the former ward nurse: hire first. A steady queue, calm when it is real and careful notes are the security analyst's day.",
          "Applicant C, from the IT helpdesk: a part fit for the analyst's day, and a better one for IT security, which the IT company covers.",
          "Applicant D, the shift manager: a part fit for the analyst's day, and a better one for the risk side (GRC).",
          "Applicant B, the paralegal: a strong fit for the risk side, and little of the analyst's day.",
        ],
      },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same first hire as the model answer: an analyst for the alerts nobody reads.",
      missed: "The model answer leads with the gap nobody fills, the unread EDR alerts, and an analyst to work through them: compare your opening with it.",
    },
    notes: [
      "The advert asks for Security+, or working towards it, and real work to show, not an advanced certificate.",
      "We weigh applicants on how their background fits the role's real day, not on titles.",
      "Our accounts supervisor's path: a foundation certificate, then Security+, then a GRC-focused one.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module20Extension;
