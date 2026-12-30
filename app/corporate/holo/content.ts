/* The frozen copy of /corporate ("Cyber Secured by AlgorithmX"), every string
 * verbatim from the page this one replaces (CorporateLanding.tsx and the
 * components it imports), in page order. Generated from the landing lab's
 * corporate-content.js on 2026-11-21; nothing here is invented. Conditions
 * (checkoutLive variants) are applied by the component, not here. AI
 * Cleared's module count and length come from app/ai-cleared/salesFacts.ts. */

import { clearedLength, clearedModuleCount, clearedSalesModules } from "@/app/ai-cleared/salesFacts";
import { FLUENT_SALES, FluentCoreWord, fluentLeastLength, fluentModuleCount, fluentPickWord } from "@/app/ai-fluent/salesFacts";
import { FINISH_MODULE, LIBRARY, WORK_GROUPS } from "@/app/ai-fluent/library/catalogue";

/* What each AI Cleared module covers, keyed by the course's own title. The
 * card lists the modules the sales pages list (salesFacts), in their order,
 * so a module added to the course appears here by name even before its line
 * is written (owner 2026-12-18: the cards fell behind the revised modules). */
const CLEARED_CARD_LINE: Record<string, string> = {
  "What happens to what you type": "the four tiers of any AI tool, what each does with your data, and how to tell a work account from a personal one",
  "The paste test": "four data classes, three questions before every send, and which account each can go into",
  "Get the answer without the data": "five ways to get the result on a personal account, or when the detail is too sensitive for any",
  "Trust but verify": "invented facts, figures and citations, instructions hidden in a document, and Copilot surfacing the wrong files",
  "When AI acts for you": "what a tool may do on its own, what it must ask you first, how to read an approval card, and how to stop it",
  "Meetings, voices and fakes": "AI note-takers and permission, checking AI minutes against what was said, fake calls and the call-back rule",
  "Shadow AI and when to ask": "the AI that reads work data without anyone deciding, and what to do the moment something goes wrong",
};
const clearedCardModules = clearedSalesModules.map(({ title }) => (CLEARED_CARD_LINE[title] ? `${title}: ${CLEARED_CARD_LINE[title]}` : title));
const fluentFinishName = LIBRARY.find((m) => m.n === FINISH_MODULE)?.title ?? "Your own job";

/* The seat price, written once: the hero and the pricing band both read it. */
const SEAT_PRICE = "£69";
const SEAT_UNIT = "per person, per year";

export const AXC = {
  nav: {
    brand: {
      wordmark: "CYBER SECURED",
      wordmarkParts: [
        "CYBER ",
        "SECURED"
      ],
      byline: "by AlgorithmX",
      bylineParts: [
        "by",
        "[CubeMark icon]",
        "AlgorithmX"
      ],
      homeHref: "/corporate"
    },
    sectionChips: [
      {
        id: "courses",
        label: "The courses",
        href: "#courses"
      },
      {
        id: "attacks",
        label: "Real attacks",
        href: "#attacks"
      },
      {
        id: "how",
        label: "How it runs",
        href: "#how"
      },
      {
        id: "included",
        label: "What you get",
        href: "#included"
      },
      {
        id: "pricing",
        label: "Pricing",
        href: "#pricing"
      },
      {
        id: "questions",
        label: "Questions",
        href: "#questions"
      }
    ],
    sectionChipsCta: {
      id: "enquiry",
      label: "Get in touch",
      href: "#enquiry"
    },
    subnavLead: "On this page",
    subnavAriaLabel: "On this page",
    cta: {
      label: "Get in touch",
      href: "#enquiry",
      tone: "teal"
    }
  },
  hero: {
    eyebrow: "// Cyber Secured · One seat, three courses",
    headline: "Attacks change daily. Train your staff to stop them.",
    headlineParts: {
      plain: "Attacks change daily. ",
      gradient: "Train your staff to stop them."
    },
    lede: "Cyber Secured is one seat per person that opens three courses from day one: AI Cleared to use AI tools safely, AI Fluent to get real work out of them, and Cyber Awareness to spot the attacks aimed at staff. Built on real, reported incidents, with every completion on your team register.",
    ledeBold: [
      "Cyber Secured",
      "AI Cleared",
      "AI Fluent",
      "Cyber Awareness"
    ],
    ctaPrimary: {
      label: "Get in touch",
      href: "#enquiry",
      arrow: "→",
      whenCheckoutLive: {
        label: "See pricing and buy seats",
        href: "#pricing"
      }
    },
    ctaGhost: {
      label: "See the three courses",
      href: "#courses"
    },
    price: {
      amount: SEAT_PRICE,
      unit: SEAT_UNIT,
      line: "one seat · all three courses",
      href: "#pricing",
      ariaLabel: `${SEAT_PRICE} ${SEAT_UNIT}. See pricing`
    },
    trust: [
      "Three courses, one seat",
      "Built on real attacks",
      "Every completion on your register"
    ],
    video: {
      poster: "/corporate/desk-row.jpg",
      src: "/corporate/desk-row.mp4",
      pauseButton: {
        paused: "Play video",
        playing: "Pause video"
      },
      pauseButtonAria: {
        paused: "Play the background video",
        playing: "Pause the background video"
      },
      pauseIcon: {
        paused: "▶",
        playing: "❚❚"
      }
    },
    sim: {
      ariaLabel: "The course's Copilot practice window, tailored to Kestrel Mutual",
      windowBar: {
        firm: "Kestrel Mutual",
        separator: "·",
        tenant: "practice tenant",
        chip: "Module 1"
      },
      firm: "Kestrel Mutual",
      learner: "Amara",
      welcome: "Welcome to your training, Amara. This is Kestrel Mutual's practice copy of Copilot. It looks and behaves like the one you use at work, but every document on your desk here is invented and nothing you type leaves the room.\n\n**Module 1, What happens to what you type**, takes about 18 minutes. When you are ready, tell me the first thing you would normally ask me on a Monday morning, and we will start there.",
      welcomeBold: "Module 1, What happens to what you type",
      copilotChrome: {
        rail: {
          wordmark: "Copilot",
          modeSegment: {
            items: [
              "Home",
              "Code",
              "Autopilot"
            ],
            on: "Home"
          },
          items: [
            "New",
            "Search",
            "Library",
            "Plugins",
            "Automations",
            "More"
          ],
          pinnedLabel: "Pinned",
          pinned: [
            "Researcher",
            "Analyst"
          ],
          chatsLabel: "Chats",
          recent: [
            "Chase invoice draft",
            "Q3 board pack summary",
            "Onboarding checklist"
          ],
          accountInitial: "A",
          accountName: "Amara",
          accountLine: "Kestrel Mutual · work account",
          tenantBadge: "Practice tenant"
        },
        topBar: {
          workIq: "Work IQ",
          model: "Auto",
          shieldTitle: "Enterprise data protection"
        },
        composer: {
          placeholder: "Message Copilot",
          ariaLabel: "Message Copilot",
          segment: {
            items: [
              "Chat",
              "Cowork"
            ],
            on: "Chat"
          },
          addContentTitle: "Add content",
          voiceTitle: "Voice",
          sendAria: "Send"
        },
        disclaimer: "AI-generated content may be incorrect"
      }
    }
  },
  proof: {
    eyebrow: "// Certified, accredited, aligned and backed",
    ariaLabel: "Accreditations",
    marks: [
      {
        name: "Cyber Essentials certified",
        copy: "The UK government backed standard for cyber security practice.",
        src: "/logos/cyber-essentials.png",
        alt: "Cyber Essentials",
        plate: "light"
      },
      {
        name: "Aligned with the NCSC",
        copy: "Course content follows National Cyber Security Centre guidance.",
        src: "/logos/ncsc.svg",
        alt: "National Cyber Security Centre",
        plate: "dark"
      },
      {
        name: "Collaborating with Microsoft",
        copy: "AlgorithmX is part of the Microsoft for Startups programme.",
        src: "/logos/microsoft-for-startups.webp",
        alt: "Microsoft for Startups",
        plate: "light"
      },
      {
        name: "CPD accredited courses",
        copy: "AI Cleared, AI Fluent and Cyber Awareness are CPD accredited. Staff who complete a course receive a CPD accredited certificate.",
        src: "/logos/cpd-accredited-course-cpd26-803.webp",
        alt: "CPD Accredited Course",
        plate: "seal"
      },
      {
        name: "CPD provider member",
        copy: "AlgorithmX is a provider member of CPD International Group, member number CPD-PM-1715.",
        src: "/logos/cpd-provider-member.webp",
        alt: "CPD International Group Provider Member, member number CPD-PM-1715",
        plate: "tall"
      }
    ]
  },
  courses: {
    id: "courses",
    eyebrow: "// One seat, three courses",
    headline: "Three courses. One seat opens them all.",
    headlineParts: {
      plain: "Three courses. ",
      gradient: "One seat opens them all."
    },
    lede: "Everyone you give a seat to can start any of the three on day one, in any order, at their own pace. A good start is AI Cleared and Cyber Awareness for everyone, then AI Fluent for the people who use AI most. All three run in the browser on invented data, and every module finished shows on your register.",
    metaLabels: {
      who: "For",
      time: "Time"
    },
    liveBadge: "Live now",
    footPrice: "Included in every seat",
    /* Each card links to that course's own landing page (owner 2026-12-18). */
    visitLabel: "Visit landing page",
    footCta: {
      label: "Get in touch",
      href: "#enquiry",
      arrow: "→",
      whenCheckoutLive: {
        label: "Buy seats",
        href: "/corporate/buy"
      }
    },
    list: [
      {
        id: "cleared",
        name: "AI Cleared",
        tag: "Use AI safely",
        landing: "/ai-cleared",
        who: "Every member of staff",
        time: `${clearedModuleCount} modules, ${clearedLength}`,
        accent: "#0a7085",
        photo: { webp: "/corporate/cards/cleared.webp", jpg: "/corporate/cards/cleared.jpg", position: "68% 20%" },
        intro: "Teaches your whole company to use Copilot, ChatGPT, Gemini and Claude with work data in the right account, and to get the answer when the data cannot go in. Every practice screen is a live AI with a grader in front of it that shows exactly what would have left the building.",
        modules: clearedCardModules,
        outcome: "Staff who check before they paste, and know who to tell the moment something goes wrong."
      },
      {
        id: "fluent",
        name: "AI Fluent",
        tag: "Get real work out of AI",
        landing: "/ai-fluent",
        who: "Everyone who uses AI at work",
        time: `${fluentModuleCount} short modules, ${fluentLeastLength}`,
        accent: "#5744c9",
        photo: { webp: "/corporate/cards/fluent.webp", jpg: "/corporate/cards/fluent.jpg", position: "72% 15%" },
        intro: `${FluentCoreWord} core modules everyone takes, on asking, giving the tool the right material, checking and handing over a whole job. Then each person picks at least ${fluentPickWord} more from ${FLUENT_SALES.choosable} by the work they do, and finishes on a real piece of their own work. Everything before the finish is practised on invented data.`,
        modules: [
          "The core: what your AI can do now; ask, look, fix; and give it the right material",
          "The rest of the core: check it, then hand over a whole job",
          `At least ${fluentPickWord} more from ${FLUENT_SALES.choosable}, picked by the task in hand from ${WORK_GROUPS.length} groups, such as Write, read and reply or Numbers, money and buying`,
          "Practised in the AI tool your company uses: Copilot, ChatGPT, Gemini or Claude",
          `${fluentFinishName}: a finish on a real piece of their own work, then the final assessment`
        ],
        outcome: "A personal prompt playbook to keep, for the tools your company already uses."
      },
      {
        id: "awareness",
        name: "Cyber Awareness",
        tag: "Spot the attack",
        landing: "/cyber-awareness",
        who: "Every member of staff",
        time: "8 modules, about 2 hours",
        accent: "#0e7a45",
        photo: { webp: "/corporate/cards/awareness.webp", jpg: "/corporate/cards/awareness.jpg", position: "68% 12%" },
        intro: "Short modules on the attacks aimed at people rather than systems, taught from real, reported cases with the published source on screen, and practised on an invented working day: a morning of pressure, an inbox of lures.",
        modules: [
          "The human firewall: why most attacks start with a person, and the one habit that beats them",
          "Phishing and social engineering by email, text, phone, QR code and chat",
          "Passwords, MFA and access",
          "Malware, devices and working remotely",
          "Data handling",
          "Invoice fraud and business email compromise",
          "AI-powered scams and deepfakes",
          "Report it"
        ],
        release: "All eight modules are live. A short new Threat Briefing follows each quarter, and every seat gets it the day it goes live.",
        outcome: "Staff who pause and check through a channel they trust before they click, pay or reset a password."
      }
    ]
  },
  attacks: {
    id: "attacks",
    eyebrow: "// Why it keeps up",
    headline: "Built on real attacks. Kept current as they change.",
    headlineParts: {
      plain: "Built on real attacks. ",
      gradient: "Kept current as they change."
    },
    lede: "Cyber Awareness teaches from incidents reported in public, with the published source linked on screen so staff can read it for themselves. Three of the cases your staff will meet:",
    sourceLabel: "As reported by",
    incidents: [
      {
        when: "Marks & Spencer, 2025",
        tag: "Help desk impersonation",
        accent: "#a63a08",
        body: "M&S's chairman told MPs the way in was \"sophisticated impersonation\", and it was reported that IT help desk staff had been tricked into resetting passwords. Ransomware followed, and M&S estimated a £300m hit to operating profit.",
        lesson: "The NCSC's advice afterwards: check how your help desk confirms who is calling before it resets a password.",
        sources: [
          {
            label: "Infosecurity Magazine",
            href: "https://www.infosecurity-magazine.com/news/ms-chairman-declines-ransom-payment/"
          },
          {
            label: "LBC",
            href: "https://www.lbc.co.uk/article/co-op-marks-spencer-cyberattackers-tricked-it-workers-5Hjd6LG_2/"
          },
          {
            label: "Bloomberg, via the Irish Examiner",
            href: "https://www.irishexaminer.com/business/companies/arid-41665775.html"
          },
          {
            label: "NCSC",
            href: "https://www.ncsc.gov.uk/blog-post/incidents-impacting-retailers"
          }
        ]
      },
      {
        when: "Arup, 2024",
        tag: "Deepfake video call",
        accent: "#5744c9",
        body: "A member of staff in Arup's Hong Kong office joined a video call with the \"chief financial officer\" and other colleagues, reported to be AI-generated fakes, and made 15 transfers of about US$25m. Arup confirmed that fake voices and images were used.",
        lesson: "The habit the course drills: leave the channel the request came in on, and check through one you already trust.",
        sources: [
          {
            label: "Fortune",
            href: "https://fortune.com/europe/2024/05/17/arup-deepfake-fraud-scam-victim-hong-kong-25-million-cfo/"
          },
          {
            label: "CFO Dive",
            href: "https://www.cfodive.com/news/deepfake-scam-engineering-firm-arup-25-million-fraud-hong-kong-cfo/716501/"
          }
        ]
      },
      {
        when: "UK businesses, 2025",
        tag: "Cyber Security Breaches Survey",
        accent: "#0a7085",
        body: "43% of UK businesses reported a breach or attack in the past year. Of those, 85% had been hit by phishing, the most common type of attack in the government's survey.",
        lesson: "Most attacks start with a person, so the training does too.",
        sources: [
          {
            label: "GOV.UK",
            href: "https://www.gov.uk/government/statistics/cyber-security-breaches-survey-2025/cyber-security-breaches-survey-2025"
          }
        ]
      }
    ],
    keepUp: {
      bold: "Every quarter, something new.",
      text: "Every quarter, something new. All eight Cyber Awareness modules are live, and a short new Threat Briefing follows each quarter on what attackers are doing now. Every seat gets it the day it goes live."
    }
  },
  how: {
    id: "how",
    eyebrow: "// Running in your company the same day",
    headline: "Four steps. Live the same day.",
    headlineParts: {
      plain: "Four steps. ",
      gradient: "Live the same day."
    },
    lede: "Seats the day your invoice is paid, one invite for each person, short modules that save on every screen, and a register that turns completion into something you can hand to an auditor.",
    photo: {
      ariaLabel: "An open-plan office, people working desk by desk",
      webp: "/corporate/aisle.webp",
      jpg: "/corporate/aisle.jpg",
      alt: "",
      width: 1400,
      height: 788
    },
    steps: [
      {
        n: "01",
        colour: "#0a7085",
        title: "Get in touch",
        text: "Tell us how many people. We agree the plan with you and send an invoice, and your admin invite goes out the day it is paid."
      },
      {
        n: "02",
        colour: "#5744c9",
        title: "Invite your people",
        text: "Paste their email addresses or share one team link, and everyone starts the same day. It runs in the browser, so there is nothing to install."
      },
      {
        n: "03",
        colour: "#0e7a45",
        title: "Staff learn in sittings",
        text: "Short modules that save on every screen, on any of the three courses, in any order. On AI Cleared, a job title picker gives each person scenarios from their own desk. On AI Fluent, each person picks modules by the work they do. Cyber Awareness is the same for everyone."
      },
      {
        n: "04",
        colour: "#8a5400",
        title: "You see the register",
        text: "Your team register shows who has a seat, who has started, and how far each person has got on every course, ready to download."
      }
    ]
  },
  included: {
    id: "included",
    eyebrow: "// With every seat",
    headline: "One clear rule for every AI tool. Evidence you can show.",
    headlineParts: {
      plain: "One clear rule for every AI tool. ",
      gradient: "Evidence you can show."
    },
    lede: "Ready the day you buy, and kept current with the threats. Every course teaches one clear rule that works in Copilot, ChatGPT, Claude and Gemini alike: work data goes into the account your company gave you, and staff still get the result. The register shows who has finished what, and the content is revised as the tools and the attacks change.",
    pillars: [
      {
        title: "One rule, any AI tool",
        accent: "#0a7085",
        icon: "list-with-magnifier",
        points: [
          "Works in Copilot, ChatGPT, Claude and Gemini",
          "Work data stays in your company's accounts",
          "Staff still get the result they came for",
          "Practised in the AI tool your team uses"
        ]
      },
      {
        title: "A register you can show",
        accent: "#0e7a45",
        icon: "shield-check",
        points: [
          "Every person and every course, module by module",
          "Who has started, who has finished, and when each was last active",
          "A CSV download for auditors, insurers and client questionnaires",
          "One click to nudge everyone who has not finished"
        ]
      },
      {
        title: "Revised as fast as attacks change",
        accent: "#5744c9",
        icon: "refresh-arrow",
        points: [
          "Real, reported incidents, with the published source on screen",
          "A new Cyber Awareness Threat Briefing every quarter",
          "Every AI vendor fact carries the date it was last checked",
          "The AI courses are reviewed every quarter, and within weeks of a major model or policy change"
        ]
      },
      {
        title: "Practice data only",
        accent: "#8a5400",
        icon: "card-with-redaction",
        points: [
          "Every client, colleague and message in the courses is invented",
          "The sandbox stops a send that looks like real data",
          "Practice chats are never stored, only the scores",
          "Cyber Essentials certified, the NCSC-backed standard"
        ]
      }
    ]
  },
  pricing: {
    id: "pricing",
    eyebrow: "// Pricing",
    headline: "One seat per person. All three courses included.",
    headlineParts: {
      plain: "One seat per person. ",
      gradient: "All three courses included."
    },
    lede: "Per person, per year. Every seat opens AI Cleared, AI Fluent and Cyber Awareness, with the team register and each quarterly Threat Briefing the day it is released.",
    unit: SEAT_UNIT,
    included: [
      "AI Cleared",
      "AI Fluent",
      "Cyber Awareness"
    ],
    packs: [
      {
        name: "Every seat",
        seats: "As many seats as you need, one price",
        price: SEAT_PRICE,
        note: "The same price per seat, however many you buy. Live across your company the same day.",
        accent: "#0a7085",
        buyHref: "/corporate/buy"
      }
    ],
    priceLines: [
      `Every seat: ${SEAT_PRICE} ${SEAT_UNIT}`
    ],
    packCta: {
      label: "Get in touch",
      href: "#enquiry",
      arrow: "→",
      whenCheckoutLive: {
        label: "Buy seats"
      }
    },
    lines: [
      {
        text: "Rolling out across several offices or teams?",
        link: {
          label: "Get in touch",
          href: "#enquiry"
        }
      },
      {
        text: "What procurement asks for, in writing:",
        link: {
          label: "Security and data handling",
          href: "/corporate/security"
        }
      }
    ]
  },
  faq: {
    id: "questions",
    eyebrow: "// Before you ask",
    headline: "Questions companies ask.",
    headlineParts: {
      plain: "Questions ",
      gradient: "companies ask."
    },
    items: [
      {
        q: "What does one seat include?",
        a: "All three courses for one person, for a year: AI Cleared, AI Fluent and Cyber Awareness, open from day one in any order. Each new Cyber Awareness module reaches every seat the day it goes live, and every seat includes the team register."
      },
      {
        q: "How do you keep up with how fast attacks change?",
        a: "By building the course from real ones. Cyber Awareness teaches from incidents that were reported in public, with the published source linked on screen. All eight modules are live, and a short new Threat Briefing follows each quarter. In the AI courses every fact about a tool carries the date it was last checked, and the content is reviewed every quarter and within weeks of a major model release or a change to a vendor's data terms."
      },
      {
        q: "Do staff take the courses in order?",
        a: "Whatever order suits them. All three open on day one and none waits on another. A good start is AI Cleared and Cyber Awareness for everyone, then AI Fluent for the people who use AI most."
      },
      {
        q: "Which AI tools do the courses cover?",
        a: "Microsoft 365 Copilot, ChatGPT, Gemini and Claude, at every tier from a free personal account to an enterprise workspace, plus a five minute method for checking any tool you have not seen before. Every vendor fact carries the date it was last verified."
      },
      {
        q: "Does it cover AI hallucination?",
        a: "Yes, by name and by habit. AI Cleared module 4 shows the three shapes it takes (invented citations, invented figures, confident wrong answers), why it happens, and the two-minute check staff run before anything AI-written goes to a client. AI Fluent carries it into the work: the figure the tool guessed in a table, the source that reads perfectly and does not exist, and verification as a reflex."
      },
      {
        q: "Does our data go into the courses?",
        a: "The courses run entirely on invented clients, colleagues and messages. The AI sandbox stops any send that contains something that looks like a real identifier and explains why. The practice chats are never stored: the platform keeps each person's progress and scores, and a prompt only if they save it to their own AI Fluent playbook, which is private to them. For your company we hold its name and its seats, and that is all."
      },
      {
        q: "Does it make us compliant?",
        a: "It gives you training and a record of it: a register showing who has finished each course, module by module, which is the kind of evidence auditors, insurers and clients ask to see. Your own policies and legal advice stay yours."
      },
      {
        q: "How is it licensed?",
        a: "One seat per person, per year, and every seat opens all three courses. Every seat is £69, however many you buy. Larger companies can group people by team on the register; please get in touch to find out about the onboarding process."
      }
    ]
  },
  enquiry: {
    id: "enquiry",
    eyebrow: "// Get in touch",
    headline: "Thinking of securing your company?",
    headlineParts: {
      plain: "Thinking of ",
      gradient: "securing your company?"
    },
    lede: "Tell us your headcount. We walk you through a module on your screen, show how staff go from their invite to the first finished course, and reply within two working days.",
    emailLine: {
      text: "Prefer email? ",
      link: {
        label: "admissions@algorithmx.co.uk",
        href: "mailto:admissions@algorithmx.co.uk"
      }
    },
    dpoLine: {
      before: "For your DPO: ",
      link: {
        label: "security and data handling",
        href: "/corporate/security"
      },
      after: ", in writing."
    },
    form: {
      ariaLabel: "Corporate enquiry form",
      endpoint: "/api/corporate/enquiry",
      fields: [
        {
          id: "corp-name",
          label: "Your name",
          type: "text",
          autoComplete: "name",
          required: true
        },
        {
          id: "corp-email",
          label: "Work email",
          type: "email",
          autoComplete: "email",
          required: true
        },
        {
          id: "corp-company",
          label: "Company",
          type: "text",
          autoComplete: "organization",
          required: true
        },
        {
          id: "corp-role",
          label: "Your role",
          type: "select",
          placeholderOption: "Choose one",
          options: [
            "HR, people or L&D",
            "IT or information security",
            "DPO, risk or compliance",
            "Partner, director or owner",
            "Operations or office management",
            "Other"
          ],
          optionValues: [
            "hr",
            "it",
            "dpo",
            "partner",
            "ops",
            "other"
          ]
        },
        {
          id: "corp-size",
          label: "Headcount",
          type: "select",
          placeholderOption: "Choose one",
          options: [
            "Under 10 staff",
            "10 to 49 staff",
            "50 to 249 staff",
            "250 to 999 staff",
            "1,000+ staff"
          ],
          optionValues: [
            "u10",
            "10-49",
            "50-249",
            "250-999",
            "1000+"
          ]
        },
        {
          id: "corp-message",
          label: "Anything else (optional)",
          type: "textarea",
          maxLength: 2000,
          span: true
        },
        {
          id: "corp-website",
          label: "Website",
          type: "honeypot"
        }
      ],
      submit: {
        idle: "Send enquiry",
        loading: "Sending…"
      },
      reassurance: "A real person replies within two working days.",
      validation: [
        "Please tell us your name.",
        "Please enter a valid work email address.",
        "Please tell us the name of your company."
      ],
      genericError: "Something went wrong. Please try again.",
      success: {
        eyebrow: "Received",
        headingTemplate: "Thanks, {firstName}.",
        bodyTemplate: "We’ll reply to {email} within two working days with next steps for {company}."
      }
    }
  },
  footer: {
    brand: "ALGORITHMX",
    tagline: "Cyber and AI skills for people, schools and companies.",
    columns: [
      {
        label: "Courses",
        links: [
          {
            name: "AI Cleared",
            href: "/corporate#courses"
          },
          {
            name: "AI Fluent",
            href: "/corporate#courses"
          },
          {
            name: "Cyber Awareness",
            href: "/corporate#courses"
          },
          {
            name: "Pricing",
            href: "/corporate#pricing"
          },
          {
            name: "Get in touch",
            href: "/corporate#enquiry"
          }
        ]
      },
      {
        label: "Trust",
        links: [
          {
            name: "Security and data handling",
            href: "/corporate/security"
          },
          {
            name: "Terms",
            href: "/terms"
          },
          {
            name: "Privacy",
            href: "/privacy"
          }
        ]
      },
      {
        label: "Company",
        links: [
          {
            name: "For schools",
            href: "/schools"
          },
          {
            name: "Admissions",
            href: "mailto:admissions@algorithmx.co.uk"
          },
          {
            name: "Technical support",
            href: "mailto:support@algorithmx.co.uk"
          }
        ]
      }
    ],
    /* Admissions takes firm enquiries; support is for technical help. */
    emails: [
      { label: "Admissions", address: "admissions@algorithmx.co.uk" },
      { label: "Technical support", address: "support@algorithmx.co.uk" }
    ],
    legal: "© 2026 AlgorithmX Limited. Company 17266946, registered in England and Wales. Registered office: 301b Uppingham Road, Leicester LE5 4DG."
  }
} as const;
