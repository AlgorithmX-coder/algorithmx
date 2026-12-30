import type { ExtensionManifest } from "./types";

/* Module 21 Extension: "Review a portfolio". Module 21 is where the learner
 * assembles their own portfolio, so this extension does not repeat that: the
 * learner reviews and strengthens a made-up candidate's portfolio, CV,
 * interview answer and capstone, and writes the candidate's cover summary.
 * All five Module 21 topics are used (your portfolio; CV and LinkedIn;
 * interview prep; your home lab and staying current; the capstone). Casey
 * Wardle is made up, and so is everything in Casey's drafts.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Casey Wardle: a career-changer after ten years on a hotel front desk.
 *   Casey has finished this course and wants an entry-level SOC analyst role.
 * - The advert Casey is applying for: an entry-level SOC analyst, to "triage
 *   alerts, investigate, and document findings clearly".
 * - Casey has never done a penetration test, and has never worked in IT.
 * - Casey's home lab: two virtual machines on Casey's own laptop, and a
 *   training app built to be practised on.
 * - The capstone: Casey's investigation of a made-up ransomware case, to be
 *   written up twice, as a technical write-up and an executive summary.
 * - Six portfolio pieces (task 1), six CV lines (task 2), the interview
 *   scenario (task 3) and the capstone's contents (task 4) are each shown in
 *   their task. */

const module21Extension: ExtensionManifest = {
  module: 21,
  unit: "module-21-ext",
  title: "Review a portfolio",
  rowTitle: "Extension: review a portfolio",
  rowSummary: "Review a made-up career-changer's job pack before it goes out: judge six portfolio pieces, six CV lines, an interview answer and what goes in each version of the capstone, then write the portfolio's cover summary. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 21 is where you assemble your own portfolio: the portfolio itself, your CV, interview preparation, your home lab, and the capstone. Here you practise the reviewer's eye on someone else's first, a career-changer about to apply for an analyst role.",
  brief: {
    from: "From Casey Wardle, the candidate",
    initials: "CW",
    quote: "\"I have finished the course and found an analyst job I really want. I have put my portfolio and CV together, but I have never applied for anything like this. Could you go through it all with a hard eye, and write the short cover summary an employer reads first?\"",
    note: "Casey Wardle is a made-up candidate, built for this exercise, and so is everything in Casey's drafts. Everything happens on paper and in your browser: you read the drafts and make the calls.",
  },
  notes: {
    file: "casey-job-pack.txt \u00b7 your notes",
    place: "Casey Wardle",
    items: [
      { lead: "The candidate", text: "is a career-changer after ten years on a hotel front desk, who has finished this course and wants an entry-level SOC analyst role." },
      { lead: "The advert", text: "is for an entry-level SOC analyst, to \"triage alerts, investigate, and document findings clearly\"." },
      { lead: "Never done", text: ": Casey has never done a penetration test, and has never worked in IT." },
      { lead: "Casey's home lab", text: "is two virtual machines on Casey's own laptop, and a training app built to be practised on." },
      { lead: "The capstone", text: "is Casey's investigation of a made-up ransomware case, to be written up twice: a technical write-up and an executive summary." },
    ],
  },
  tasks: [
    {
      id: "pieces",
      kind: "classify",
      title: "Judge the portfolio pieces",
      minutes: 8,
      summary: "Six pieces in Casey's portfolio draft. For each, say whether it is strong, weak, or should be left out, and why.",
      label: "Casey's portfolio draft \u00b7 six pieces",
      itemHead: "Piece",
      fields: [
        {
          id: "verdict",
          label: "Keep it, and why?",
          name: "whether to keep it",
          miss: "Not quite. Ask: is it Casey's own work, can Casey show and discuss it, and is it Casey's to share?",
          options: [
            { id: "strong", label: "Strong: real work Casey can show and discuss", short: "Strong: real work" },
            { id: "claim", label: "Weak: a claim, with no work to see", short: "Weak: a claim, no work" },
            { id: "notown", label: "Weak: someone else's work, not Casey's", short: "Weak: not Casey's work" },
            { id: "private", label: "Leave out: it is not Casey's to share", short: "Leave out: not Casey's to share" },
          ],
        },
      ],
      items: [
        {
          id: "audit",
          label: "A dated security audit of Casey's own home network: what was found, and what was fixed",
          short: "the home audit",
          sheet: "Home network security audit",
          accept: { verdict: ["strong"] },
          why: "Real work, on Casey's own network, that Casey can walk an interviewer through: exactly what a portfolio is for.",
          notes: {
            verdict: {
              claim: "It is the opposite of a claim: it shows the work, what was found and what was fixed.",
              notown: "It is Casey's own audit, of Casey's own network.",
              private: "It is Casey's own network, so it is Casey's to share.",
            },
          },
        },
        {
          id: "guide",
          label: "A phishing field guide Casey wrote for a made-up company during the course",
          short: "the phishing guide",
          sheet: "Phishing field guide",
          accept: { verdict: ["strong"] },
          why: "A real deliverable of the kind a security team produces, written by Casey, and about a made-up company, so nothing private is in it.",
          notes: {
            verdict: {
              claim: "It is a finished piece of work, not a claim.",
              notown: "Casey wrote it.",
              private: "The company is made up, so nothing private is in it.",
            },
          },
        },
        {
          id: "badge",
          label: "A certificate of completion for a two-hour online video, on its own",
          short: "the completion certificate",
          sheet: "Completion certificate on its own",
          accept: { verdict: ["claim"] },
          why: "It says Casey watched something. It shows no work, and employers skills-test.",
          notes: {
            verdict: {
              strong: "There is no work in it to show or discuss: it only says a video was watched.",
              notown: "It is Casey's certificate. The trouble is that it shows no work.",
              private: "It is fine to share. It just proves very little.",
            },
          },
        },
        {
          id: "employer",
          label: "An incident report on a real breach at Casey's old hotel, with its system names and staff names",
          short: "the hotel incident report",
          sheet: "Real incident at the old hotel",
          accept: { verdict: ["private"] },
          why: "A real employer's systems and staff are confidential. Sharing them would worry any employer about what Casey might share of theirs.",
          notes: {
            verdict: {
              strong: "It may be real work, but it holds a real employer's system names and staff names: not Casey's to share.",
              claim: "There is work in it. The trouble is whose details are in it.",
              notown: "Casey may have written it. The trouble is that the details belong to the hotel and its staff.",
            },
          },
        },
        {
          id: "article",
          label: "A news article about a famous breach, pasted in with no comment of Casey's",
          short: "the pasted article",
          sheet: "Pasted news article",
          accept: { verdict: ["notown"] },
          why: "Someone else wrote it, and Casey added nothing. It shows reading, not ability.",
          notes: {
            verdict: {
              strong: "It is not Casey's work: there is not a word of Casey's in it.",
              claim: "It does not claim anything for Casey: it is simply someone else's writing.",
              private: "A published article is public. The trouble is that it is not Casey's work.",
            },
          },
        },
        {
          id: "script",
          label: "The password-rating script from the Code Lab, with a short note on how it works",
          short: "the script",
          sheet: "Password-rating script, with a note",
          accept: { verdict: ["strong"] },
          why: "Working code Casey wrote, with a note a stranger can follow: real, discussable work.",
          notes: {
            verdict: {
              claim: "It is working code, with a note: real work to see.",
              notown: "Casey wrote it, in the Code Lab.",
              private: "It holds nothing private: it rates made-up passwords.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each piece ask: did Casey do this work, could Casey talk an interviewer through it, and is it Casey's to share?",
        hint: "Three are strong. One is a claim with no work in it, one is someone else's work, and one holds a real employer's private details.",
        why: "Employers skills-test, so a portfolio is real work you can show and discuss: your own, presented clearly, and honest. Quality over quantity.",
        answer: [
          "Home network audit: strong",
          "Phishing field guide: strong",
          "Completion certificate on its own: weak, a claim with no work",
          "Real incident at the old hotel: leave out, not Casey's to share",
          "Pasted news article: weak, not Casey's work",
          "Password-rating script with a note: strong",
        ],
      },
    },
    {
      id: "cv",
      kind: "classify",
      title: "Mark up the CV",
      minutes: 7,
      summary: "Six lines from Casey's CV draft. For each, say whether it helps or hurts the application, and why.",
      label: "Casey's CV draft \u00b7 six lines",
      itemHead: "CV line",
      fields: [
        {
          id: "verdict",
          label: "Helps or hurts, and why?",
          name: "whether it helps or hurts",
          miss: "Not quite. Ask: is it specific and true, does it link to proof, does it connect Casey's past to this role, and is it free of mistakes?",
          options: [
            { id: "specific", label: "Helps: specific, with proof to see", short: "Helps: specific, with proof" },
            { id: "reframe", label: "Helps: an earlier career linked to this role", short: "Helps: background linked to the role" },
            { id: "vague", label: "Hurts: too vague to mean anything", short: "Hurts: too vague" },
            { id: "untrue", label: "Hurts: it claims something that is not true", short: "Hurts: not true" },
            { id: "errors", label: "Hurts: careless mistakes", short: "Hurts: careless mistakes" },
          ],
        },
      ],
      items: [
        {
          id: "passion",
          label: "\"Skilled in cyber security and passionate about technology.\"",
          short: "the skills line",
          sheet: "Skilled and passionate",
          accept: { verdict: ["vague"] },
          why: "Anyone could write it. It names nothing Casey did and links to nothing.",
          notes: {
            verdict: {
              specific: "Nothing in it is specific, and nothing links to proof.",
              reframe: "It says nothing about Casey's past or this role.",
              untrue: "It may be true. The trouble is it says nothing a reader can check.",
              errors: "It is spelt correctly. The trouble is it is empty.",
            },
          },
        },
        {
          id: "report",
          label: "\"Wrote an incident report and timeline for a ransomware case study: link to the portfolio below.\"",
          short: "the incident report line",
          sheet: "Incident report, with a portfolio link",
          accept: { verdict: ["specific"] },
          why: "A real thing Casey did, with a link so the reader can see it.",
          notes: {
            verdict: {
              reframe: "It is about the course work itself, not Casey's earlier career. It helps because it is specific and linked.",
              vague: "It names exactly what Casey did, and where to see it.",
              untrue: "It is in Casey's portfolio, so it is true and can be checked.",
              errors: "There are no mistakes in it.",
            },
          },
        },
        {
          id: "expert",
          label: "\"Expert penetration tester.\"",
          short: "the penetration tester line",
          sheet: "Expert penetration tester",
          accept: { verdict: ["untrue"] },
          why: "Casey has never done a penetration test. Inflating is caught, and it costs the trust everything else depends on.",
          notes: {
            verdict: {
              specific: "It sounds specific, but Casey has never done a penetration test.",
              reframe: "Nothing in Casey's past is linked here, and it is not true.",
              vague: "It is not vague: it is a clear claim that is not true.",
              errors: "It is spelt correctly. The trouble is that it is not true.",
            },
          },
        },
        {
          id: "hotel",
          label: "\"Ten years on a busy hotel front desk: calm with upset guests, careful with records, and trained new staff.\"",
          short: "the hotel line",
          sheet: "Ten years on a hotel front desk",
          accept: { verdict: ["reframe"] },
          why: "Calm under pressure and careful records are what an analyst's day needs. The background is presented as the asset it is.",
          notes: {
            verdict: {
              specific: "It is specific, but what makes it work is linking the hotel years to an analyst's strengths.",
              vague: "It names real strengths: calm, careful records, training people.",
              untrue: "It is Casey's real career.",
              errors: "There are no mistakes in it.",
            },
          },
        },
        {
          id: "typos",
          label: "\"Strong atention to detial and excellent comunication.\"",
          short: "the detail line",
          sheet: "Attention to detail, misspelt",
          accept: { verdict: ["errors"] },
          why: "Three spelling mistakes in a line about attention to detail. Small things tip close decisions.",
          notes: {
            verdict: {
              specific: "It is not specific, and it is misspelt three times.",
              reframe: "It links nothing to Casey's past, and the spelling undercuts it.",
              vague: "It is vague too, but the first thing a reader sees is three spelling mistakes.",
              untrue: "Casey may well be careful. The spelling makes the reader doubt it.",
            },
          },
        },
        {
          id: "triage",
          label: "\"Triaged practice alerts in a training lab and wrote up each decision, as this role asks.\"",
          short: "the triage line",
          sheet: "Triaged practice alerts, wrote each up",
          accept: { verdict: ["specific"] },
          why: "Tailored to the advert's own words, triage and documenting, and it is something Casey really did.",
          notes: {
            verdict: {
              reframe: "It is about course practice, not Casey's earlier career. It helps because it is specific and tailored.",
              vague: "It names what Casey did, in the advert's own terms.",
              untrue: "It is practice in a training lab, and it says so honestly.",
              errors: "There are no mistakes in it.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Read each line as a stranger would. Could you check it? Is it true? Does it connect Casey's past to the job? Is it clean?",
        hint: "Three lines help: two are specific, one links Casey's hotel years to the role. Three hurt, each for a different reason.",
        why: "A good CV is specific, linked to proof, tailored to the role, honest and free of errors. Your genuine work is enough.",
        answer: [
          "Skilled and passionate: hurts, too vague",
          "Incident report with a portfolio link: helps, specific with proof",
          "Expert penetration tester: hurts, not true",
          "Ten years on a hotel front desk: helps, background linked to the role",
          "Attention to detail, misspelt: hurts, careless mistakes",
          "Triaged practice alerts, wrote each up: helps, specific with proof",
        ],
      },
    },
    {
      id: "interview",
      kind: "chain",
      title: "Shape the interview answer",
      minutes: 8,
      summary: "The interviewer asks: \"An alert shows a sign-in to the finance director's mailbox from another country at 03:00. What do you do?\" Put Casey's steps in order, then pick the best answer to the follow-up.",
      orderLabel: "Casey's answer \u00b7 first step at the top",
      steps: [
        { id: "context", label: "Gather context: is the director travelling, and has this happened before?" },
        { id: "weigh", label: "Weigh the evidence: other sign-ins, MFA prompts, any new mailbox rules" },
        { id: "decide", label: "Decide: real, a false alarm, or not yet clear" },
        { id: "escalate", label: "Escalate what matters, with what you found, to the right person" },
        { id: "record", label: "Write down what you saw, what you decided, and why" },
      ],
      start: ["escalate", "context", "record", "decide", "weigh"],
      pick: {
        question: "The interviewer then asks about a log tool Casey has never used. What is the best answer?",
        noun: "answer",
        cue: "pick the best answer",
        wrongLine: "is not the best answer",
        answer: "honest",
        options: [
          { id: "bluff", label: "Say yes, and describe what such tools usually do", reason: "Bluffing is spotted quickly, and it destroys the trust the rest of the interview built." },
          { id: "skip", label: "Move quickly on to a tool Casey knows better", reason: "Dodging looks like hiding. Saying so honestly, with a way to learn it, is stronger." },
          { id: "honest", label: "Say not yet, then how Casey would learn it fast", reason: "Right. Honesty about a gap, plus a method for closing it, shows integrity and problem-solving." },
          { id: "dismiss", label: "Say the tool is not important for an analyst", reason: "It may matter to them, and it sounds defensive. Admit the gap and show how you would learn." },
        ],
      },
      stuck: {
        nudge: "It is the triage you practised: what do you find out first, and what do you do last?",
        hint: "Context, then evidence, then a decision, then escalate, and write it down. For the follow-up: honest, and show a method.",
        why: "Scenario questions test how you think: gather context, weigh evidence, decide, escalate. Honesty about gaps is a strength; bluffing is not.",
        answer: [
          "Gather context: is the director travelling?",
          "Weigh the evidence: other sign-ins, MFA prompts, mailbox rules",
          "Decide: real, false alarm, or not yet clear",
          "Escalate what matters to the right person",
          "Write down what you saw, decided and why",
          "The follow-up: say not yet, then how Casey would learn it fast",
        ],
      },
    },
    {
      id: "capstone",
      kind: "rate",
      title: "Split the capstone in two",
      minutes: 8,
      summary: "Five things from Casey's ransomware investigation. Rate how much of each belongs in the technical write-up and in the executive summary.",
      words: {
        label: "How much goes in each version \u00b7 leave out, brief or in full",
        rowHead: "From the investigation",
        dominant: "The version this belongs in most should be In full.",
        flat: "If everything is In full, the two versions are the same. Which reader needs this most?",
        far: "Ask who reads each version: an analyst who will act on the detail, or a manager who will decide.",
        note: "Out = leave out, Brief = a line or two, Full = in full. One step either way counts as close enough, except where each belongs most: that must be In full.",
      },
      rows: [
        { id: "iocs", label: "The indicators: the attacker's IP addresses and the files' hashes", short: "the indicators", why: "Specific indicators are for the technical reader, who can block and search for them. A manager cannot act on a hash." },
        { id: "timeline", label: "The full timeline, minute by minute", short: "the full timeline", why: "The technical write-up keeps every step and time. The executive summary says what happened in a sentence instead." },
        { id: "fixes", label: "The exact technical fixes, setting by setting", short: "the technical fixes", why: "The settings are for whoever will apply them. The summary gives the key recommendation instead." },
        { id: "impact", label: "What it meant for the business: orders delayed, customers to tell", short: "the business impact", why: "Business impact is what leaders decide on, so it is the summary's heart. The technical write-up notes it too, more briefly." },
        { id: "what", label: "What happened, honestly, in plain words", short: "what happened", why: "Both readers need a clear, honest account of what it was: the same truth, told to each." },
      ],
      cols: [
        { id: "tech", label: "Technical write-up", short: "Technical" },
        { id: "exec", label: "Executive summary", short: "Executive" },
      ],
      scale: ["Out", "Brief", "Full"],
      answer: {
        iocs: { tech: 2, exec: 0 },
        timeline: { tech: 2, exec: 0 },
        fixes: { tech: 2, exec: 0 },
        impact: { tech: 1, exec: 2 },
        what: { tech: 2, exec: 2 },
      },
      dominant: { iocs: ["tech"], timeline: ["tech"], fixes: ["tech"], impact: ["exec"], what: ["tech", "exec"] },
      stuck: {
        nudge: "Picture each reader: an analyst who will act on the detail, and a manager who will decide. What does each need, in full?",
        hint: "Indicators, the timeline and the exact fixes are technical. Business impact is the summary's heart. One thing belongs in full in both.",
        why: "One investigation, two audiences: the technical write-up has full depth, and the executive summary has the plain story, the business impact and the key recommendation.",
        answer: [
          "Indicators: technical in full, left out of the summary",
          "Full timeline: technical in full, left out of the summary",
          "Exact technical fixes: technical in full, left out of the summary",
          "Business impact: brief in the technical write-up, in full in the summary",
          "What happened, honestly: in full in both",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write Casey's cover summary",
      minutes: 4,
      summary: "Your answers become a one-page portfolio review. You write Casey's two-sentence cover summary, in Casey's voice, then compare it with a model answer.",
      prompt: "Write the two-sentence cover summary an employer reads first, in Casey's own voice: the role Casey wants and the strengths from Casey's past, then the real work the portfolio shows.",
      placeholder: "I am a career-changer...",
      minWords: 20,
      mention: {
        anyOf: ["analyst", "soc", "hotel", "front desk", "audit", "phishing", "script", "incident", "portfolio", "triage", "alerts", "career"],
        hint: "name something from Casey's own pack: such as the analyst role, the hotel years or a portfolio piece",
      },
      model: "I am a career-changer after ten years on a hotel front desk, where I learnt to stay calm, keep careful records and explain things clearly, and I am looking for an entry-level SOC analyst role. My portfolio shows real work: a security audit of my home network, a phishing field guide, a password-rating script, and a ransomware investigation written up for a technical reader and for a manager.",
      checks: [
        { id: "role", label: "Names the role Casey wants: an entry-level analyst", match: [/\banalyst\b|\bsoc\b|\bsecurity (job|role|team|operations)\b/] },
        { id: "past", label: "Links the hotel years to the role", match: [/hotel|front desk|reception\w*|\bguests\b/] },
        { id: "work", label: "Points to real work in the portfolio", match: [/\baudit\w*|field guide|\bscripts?\b|investigat\w*|incident report|\b(check|review|scan|test)\w*\b[^.]{0,12}\b(my|our) (own )?(home|house)\b|home (network|wi ?fi)|\bguides?\b[^.]{0,40}\b(e ?mails?|phishing|scams?)\b|\b(e ?mails?|phishing|scams?)\b[^.]{0,20}\bguides?\b|\b(program|tool|app|code)\b[^.]{0,40}\bpasswords?\b|\bpasswords?\b[^.]{0,20}\b(program|tool|app|checker|rater)\b|ransomware/] },
      ],
      stuck: {
        nudge: "An employer reads this first, in seconds. What does Casey want, what does Casey bring, and where is the proof?",
        hint: "Lead with the role and the hotel strengths. Then name the strong pieces: the audit, the guide, the script and the capstone. Leave out anything you marked weak.",
        why: "A cover summary is specific, honest and tailored: the role, the strengths that carry over, and the real work that proves them.",
        answer: [
          "I am a career-changer after ten years on a hotel front desk, where I learnt to stay calm, keep careful records and explain things clearly, and I am looking for an entry-level SOC analyst role.",
          "My portfolio shows real work: a security audit of my home network, a phishing field guide, a password-rating script, and a ransomware investigation written up for a technical reader and for a manager.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m21t1", title: "Your portfolio" },
      question: "Why does the home network audit beat the completion certificate?",
      options: [
        { id: "a", label: "Employers only look at the newest item", reason: "Age is not the point. The audit shows work; the certificate only says a video was watched." },
        { id: "b", label: "Certificates are never allowed in a portfolio", reason: "They can sit beside the work. On its own, though, it proves very little." },
        { id: "c", label: "Audits are always longer, so they look better", reason: "Length is not the test. The audit is real work Casey can show and discuss." },
        { id: "d", label: "It is real work Casey can show and discuss", reason: "Right. Employers skills-test: proof of ability beats a claim." },
      ],
      answer: "d",
    },
    {
      id: "q2",
      topic: { id: "m21t2", title: "CV & LinkedIn for cyber" },
      question: "Why is \"Expert penetration tester\" worse than leaving the line out?",
      options: [
        { id: "a", label: "It is untrue, and it puts all the rest in doubt", reason: "Right. Inflation is caught, and once it is, the reader doubts every true line too." },
        { id: "b", label: "Penetration testing is not a job title", reason: "It is a real role. The trouble is that Casey has never done it." },
        { id: "c", label: "It is too short to be read by the employer", reason: "Length is not the issue. It is not true." },
        { id: "d", label: "Employers dislike any mention of attacking", reason: "Testing is a respected role. The problem is the claim is untrue." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "m21t3", title: "Interview prep" },
      question: "Why does Casey talk through context, evidence and a decision, rather than give one quick answer?",
      options: [
        { id: "a", label: "Interviews are timed, so longer answers score more", reason: "Length scores nothing. The steps show how Casey thinks." },
        { id: "b", label: "The question tests reasoning, not a stock answer", reason: "Right. Scenario questions test how you think: gather context, weigh evidence, decide, escalate." },
        { id: "c", label: "There is no right answer, so anything sounds fine", reason: "There are better and worse ways to reason. The steps show a sound one." },
        { id: "d", label: "It hides that Casey does not know the answer", reason: "It does the opposite: it shows the method openly." },
      ],
      answer: "b",
    },
    {
      id: "q4",
      topic: { id: "m21t4", title: "Your home lab & staying current" },
      question: "A friend suggests Casey practise on the local library's website to make the portfolio \"more real\". Why stick to the home lab?",
      options: [
        { id: "a", label: "Library websites are too simple to be worth it", reason: "Simple or not, it is not Casey's to test. That is the rule." },
        { id: "b", label: "The home lab is faster than any real website", reason: "Speed is not the reason. Permission is." },
        { id: "c", label: "Practise only on systems you own or may test", reason: "Right. The home lab and the training app are lawful playgrounds; someone else's site is not, however harmless it seems." },
        { id: "d", label: "Real websites never have any weaknesses", reason: "They may well have them. It is still not Casey's to test without permission." },
      ],
      answer: "c",
    },
    {
      id: "q5",
      topic: { id: "m21t5", title: "The capstone" },
      question: "Why did the indicators stay out of the executive summary?",
      options: [
        { id: "a", label: "Indicators are secret and must never be written", reason: "They are written in full, in the technical write-up, for those who act on them." },
        { id: "b", label: "The summary must be under a fixed word count", reason: "There is no fixed count. It is about what each reader can use." },
        { id: "c", label: "Managers have no right to know technical detail", reason: "They may read it. The summary just gives them what they decide on." },
        { id: "d", label: "A manager decides on impact; a hash means little", reason: "Right. Same truth, told the way each audience can use it." },
      ],
      answer: "d",
    },
  ],
  deliverable: {
    title: "Casey Wardle: portfolio review",
    subtitle: "For Casey \u00b7 practice exercise \u00b7 Cyber Pro Module 21 Extension",
    fileName: "casey-portfolio-review",
    heading: "A one-page portfolio review, written by you",
    tables: [
      { from: "pieces", heading: "Portfolio pieces, reviewed" },
      { from: "cv", heading: "CV lines, reviewed" },
    ],
    opening: "write",
    openingHead: "Cover summary",
    topCheck: "role",
    topNote: {
      met: "Your cover summary names the same role as the model answer: an entry-level SOC analyst.",
      missed: "The model answer opens with the role Casey wants, an entry-level SOC analyst, so the reader knows at once: compare your summary with it.",
    },
    notes: [
      "Keep the three strong pieces; drop the pasted article and the hotel report, and keep the certificate only beside real work.",
      "Fix the misspelt line, and cut \"Expert penetration tester\": the true lines are enough.",
      "In the interview: think aloud through the triage, and say \"not yet\" honestly about a gap.",
    ],
  },
  doneLine: "Now give your own portfolio the same hard eye before it goes out.",
};

export default module21Extension;
