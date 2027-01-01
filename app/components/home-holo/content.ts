/* Homepage copy and structure. Ported verbatim from the live page (2026-11-21) via the
 * landing-lab content file; every word here is the approved copy. Do not add copy. */
import { clearedModuleCount, clearedSalesModules } from "@/app/ai-cleared/salesFacts";
import { fluentCoreModules, fluentModuleCount } from "@/app/ai-fluent/salesFacts";

/* AI Cleared's module count and titles come from salesFacts.ts, like every
 * other sales page. */
const CLEARED_ITEMS = clearedSalesModules.map((m) => [`MODULE ${m.place}`, m.title] as const);

/* AI Fluent's count and core module titles come from its salesFacts.ts. */
const FLUENT_ITEMS = fluentCoreModules.slice(1, 5).map((m) => [`MODULE ${m.place}`, m.title] as const);

export const AX = {
  "nav": {
    "brand": "ALGORITHMX",
    "trust": [
      {
        "logo": "/logos/cyber-essentials.png",
        "word": "CERTIFIED",
        "name": "Cyber Essentials"
      },
      {
        "logo": "/logos/cpd-accredited-course-cpd26-803.webp",
        "word": "ACCREDITED",
        "name": "CPD Accredited Course, CPD International Group",
        "seal": true
      },
      {
        "logo": "/logos/ncsc.svg",
        "word": "ALIGNED",
        "name": "National Cyber Security Centre",
        "dark": true
      },
      {
        "logo": "/logos/microsoft-for-startups.webp",
        "word": "BACKED BY",
        "name": "Microsoft for Startups"
      }
    ],
    "tabs": [
      {
        "label": "COURSES",
        "href": "#subjects"
      },
      {
        "label": "SCHOOLS",
        "href": "/schools"
      },
      {
        "label": "CORPORATE",
        "href": "/corporate"
      }
    ]
  },
  "hero": {
    "headlineLead": "Cyber and AI skills for ",
    "headlineAccent": "people, schools and companies",
    "subLead": "AI is rewriting every job. ",
    "subPunch": "Be the one who is ready.",
    "sub": "Hands-on cyber and AI skills from age 6 to adulthood. You learn by doing real projects, never by watching videos.",
    "cta": "SCROLL TO CONTINUE",
    "screen": {
      "os": "ALGORITHMX_OS",
      "status": "SHIELDS UP",
      "blocked": "THREATS BLOCKED",
      "stopped": "JUST STOPPED",
      "threats": [
        "Phishing",
        "Password attack",
        "Deepfake"
      ],
      "traffic": "LIVE TRAFFIC",
      "types": "ATTACK TYPES",
      "typeBars": [
        "PHISHING",
        "PASSWORDS",
        "DEEPFAKES"
      ],
      "scan": "DEEP SCAN",
      "scanStates": {
        "scanning": "SCANNING",
        "found": "THREAT FOUND",
        "cleared": "CLEARED"
      },
      "foot": {
        "secure": "ALL SYSTEMS SECURE",
        "analysing": "ANALYSING"
      },
      "sys": "SYS-07 SHIELDS UP",
      "deckBadge": "AlgorithmX",
      "deckModel": "MODEL AX-26, DESIGNED BY ALGORITHMX LABS"
    }
  },
  "accreditations": {
    "kicker": "CERTIFIED, ACCREDITED, ALIGNED AND BACKED",
    "items": [
      {
        "logo": "/logos/cyber-essentials.png",
        "title": "Cyber Essentials certified",
        "short": "UK government backed standard",
        "desc": "The UK government backed standard for cyber security practice."
      },
      {
        "logo": "/logos/ncsc.svg",
        "dark": true,
        "title": "Aligned with the NCSC",
        "short": "Content follows NCSC guidance",
        "desc": "Course content follows National Cyber Security Centre guidance."
      },
      {
        "logo": "/logos/microsoft-for-startups.webp",
        "title": "Collaborating with Microsoft",
        "short": "Microsoft for Startups programme",
        "desc": "AlgorithmX is part of the Microsoft for Startups programme."
      },
      {
        "logo": "/logos/cpd-accredited-course-cpd26-803.webp",
        "seal": true,
        "alt": "CPD Accredited Course",
        "title": "CPD accredited courses",
        "short": "Cyber Pro and workplace courses",
        "desc": "Cyber Pro and our workplace courses are CPD accredited. Complete a course and you receive a CPD accredited certificate."
      },
      {
        "logo": "/logos/ylea-accredited-course-cpd26-126.webp",
        "seal": true,
        "alt": "YLEA Accredited Course",
        "title": "YLEA accredited courses",
        "short": "Heroes, Explorers and Ops",
        "sub": "Youth Learning Excellence Accreditation",
        "desc": "Cyber Heroes, Cyber Explorers and Cyber Ops are YLEA accredited. Complete a course and you receive a YLEA accredited certificate."
      },
      {
        "logo": "/logos/cpd-provider-member.webp",
        "tall": true,
        "alt": "CPD International Group Provider Member, member number CPD-PM-1715",
        "title": "CPD provider member",
        "short": "Member CPD-PM-1715",
        "desc": "AlgorithmX is a provider member of CPD International Group, member number CPD-PM-1715."
      }
    ]
  },
  "stats": {
    "kicker": "TODAY'S RISKS, TOMORROW'S JOBS",
    "items": [
      {
        "value": "72%",
        "label": "of UK children have experienced harm online",
        "chip": [
          "9–17s",
          "UK, 2026"
        ],
        "source": "SOURCE: INTERNET MATTERS, PULSE 2026",
        "accent": "#c0157f",
        "spark": [
          3,
          4,
          3.5,
          5,
          4.5,
          6,
          5.5,
          7,
          8
        ]
      },
      {
        "value": "82%",
        "label": "of UK job openings require digital skills",
        "chip": [
          "9M+",
          "ads analysed"
        ],
        "source": "SOURCE: DCMS DIGITAL SKILLS REPORT",
        "accent": "#0a7085",
        "spark": [
          2,
          3,
          3,
          4,
          5,
          5,
          6,
          7,
          8
        ]
      },
      {
        "value": "£65K",
        "label": "median advertised UK cyber security salary",
        "chip": [
          "↑ +6%",
          "year on year"
        ],
        "source": "SOURCE: ITJOBSWATCH, 2026",
        "accent": "#8a5400",
        "spark": [
          2,
          2.5,
          3,
          3.5,
          4.5,
          5,
          6,
          7,
          8
        ]
      }
    ],
    "closing": {
      "lead": "Whether you’re protecting your child or building your career, ",
      "brand": "AlgorithmX",
      "tail": " has the right pathway."
    }
  },
  "streams": {
    "kicker": "8 COURSES LIVE NOW",
    "title": "Courses that keep you ",
    "titleAccent": "one step ahead",
    "intro": "Eight courses across cybersecurity and workplace skills. Every one is built on real projects, from a six year old’s first safe password to an adult’s first job in tech.",
    "cyber": {
      "tag": "AX CYBER.SEC",
      "meta": "ENC:256 STATUS:SECURE TRACKS:4/4",
      "name": "Cybersecurity",
      "ages": "AGES 6 → ADULT, ALL 4 TRACKS LIVE",
      "blurb": "From spotting scams at age 6 to real security skills that keep growing into adulthood. Online safety is the gateway skill.",
      "badge": "ALIGNED WITH UK’S NATIONAL CYBER SECURITY CENTRE",
      "badgeLogo": "/logos/ncsc.svg",
      "accBadge": "YLEA AND CPD ACCREDITED, CERTIFICATE ON COMPLETION",
      "cta": "View streams",
      "href": "/cybersecurity",
      "tracks": [
        {
          "n": "01",
          "family": "Cyber",
          "label": "Heroes",
          "accent": "#e0981f",
          "verb": "PLAY & LEARN",
          "ages": "AGES 6 TO 9",
          "href": "/cyberheroes",
          "items": [
            [
              "WEEK 1",
              "Crack-proof passwords"
            ],
            [
              "WEEK 7",
              "The in-game spending trap"
            ],
            [
              "WEEK 13",
              "Screen-time superpowers"
            ],
            [
              "WEEK 15",
              "Real human or AI bot?"
            ]
          ]
        },
        {
          "n": "02",
          "family": "Cyber",
          "label": "Explorers",
          "accent": "#2bbdd0",
          "verb": "INVESTIGATE",
          "ages": "AGES 10 TO 13",
          "href": "/cyberexplorers",
          "items": [
            [
              "MISSION 8",
              "Unmask the catfish"
            ],
            [
              "MISSION 16",
              "Who's selling your data?"
            ],
            [
              "MISSION 17",
              "Spot the deepfake"
            ],
            [
              "MISSION 20",
              "Signal Zero: the finale"
            ]
          ]
        },
        {
          "n": "03",
          "family": "Cyber",
          "label": "Ops",
          "accent": "#8b7bff",
          "verb": "DEFEND",
          "ages": "AGES 14 TO 17",
          "href": "/ops",
          "items": [
            [
              "MODULE 2",
              "Think like a hacker"
            ],
            [
              "MODULE 5",
              "Break into the database"
            ],
            [
              "MODULE 11",
              "Crack the crime scene"
            ],
            [
              "MODULE 16",
              "Your first full-scale hack"
            ]
          ]
        },
        {
          "n": "04",
          "family": "Cyber",
          "label": "Pro",
          "accent": "#ff7a3d",
          "verb": "BUILD & BREAK",
          "ages": "AGES 18+",
          "href": "/pro",
          "items": [
            [
              "MODULE 9",
              "Break a real web app"
            ],
            [
              "MODULE 14",
              "Hunt attackers in the logs"
            ],
            [
              "MODULE 16",
              "Respond to a live breach"
            ],
            [
              "MODULE 21",
              "Land the cyber job"
            ]
          ]
        }
      ],
      "more": "PLUS MANY MORE"
    },
    "workplace": {
      "tag": "AX WORK.SKILLS",
      "meta": "STATUS:LIVE TRACKS:4/4",
      "name": "Workplace Skills",
      "ages": "ADULTS, 4 TRACKS LIVE",
      "blurb": "The fundamentals every desk job runs on: email, spreadsheets, files and AI, practised in a pretend office, plus the AI and cyber training firms give every seat.",
      "badge": "PRACTISE IN A PRETEND OUTLOOK, EXCEL AND DESKTOP",
      "accBadge": "CPD ACCREDITED, CERTIFICATE ON COMPLETION",
      "cta": "View streams",
      "href": "/workplace-skills",
      "live": {
        "family": "Desk",
        "label": "Ready",
        "accent": "#7fb2ff",
        "verb": "PRACTISE",
        "ages": "ADULTS, 14 MODULES",
        "status": "LIVE",
        "href": "/desk-ready",
        "items": [
          [
            "MODULE 2",
            "Emails that get answers"
          ],
          [
            "MODULE 5",
            "Spreadsheets people trust"
          ],
          [
            "MODULE 0",
            "Shortcuts that save hours"
          ],
          [
            "MODULE 12",
            "Make AI do the admin"
          ]
        ]
      },
      "firm": [
        {
          "family": "AI",
          "label": "Fluent",
          "accent": "#8b7bff",
          "verb": "GET WORK DONE",
          "ages": `FIRMS, ${fluentModuleCount} MODULES`,
          "status": "LIVE",
          "href": "/ai-fluent",
          "items": FLUENT_ITEMS
        },
        {
          "family": "AI",
          "label": "Cleared",
          "accent": "#2bbdd0",
          "verb": "USE AI SAFELY",
          "ages": `FIRMS, ${clearedModuleCount} MODULES`,
          "status": "LIVE",
          "href": "/ai-cleared",
          "items": CLEARED_ITEMS,
          "all": true
        },
        {
          "family": "Cyber",
          "label": "Awareness",
          "accent": "#f06ab8",
          "verb": "SPOT THE SCAM",
          "ages": "FIRMS, 8 MODULES",
          "status": "LIVE",
          "href": "/cyber-awareness",
          "items": [
            [
              "MODULE 2",
              "Phishing & Social Engineering"
            ],
            [
              "MODULE 3",
              "Passwords, MFA & Access"
            ],
            [
              "MODULE 6",
              "Invoice Fraud & BEC"
            ],
            [
              "MODULE 8",
              "Report It"
            ]
          ]
        }
      ],
      "more": "PLUS MANY MORE"
    },
    "roadmap": {
      "kicker": "NEW STREAMS BEING LAUNCHED THIS YEAR",
      "titleAccent": "Five new streams",
      "titleTail": ", releasing soon",
      "sub": "Every card below is a real stream in development, locked and encrypted until launch day.",
      "label": "UNLOCKS SOON",
      "line": "UNLOCKS IN 2027",
      "classified": "CLASSIFIED",
      "cards": [
        {
          "accent": "#3a9fff"
        },
        {
          "accent": "#9a7bff"
        },
        {
          "accent": "#ffb84d"
        },
        {
          "accent": "#ffd24d"
        },
        {
          "accent": "#ff5a78"
        }
      ]
    }
  },
  "toolkit": {
    "kicker": "THE REAL TOOLKIT",
    "title": "Learn the technology the industry runs on",
    "sub": "CURRICULUM BUILT AROUND TOOLS FROM",
    "logos": [
      {
        "name": "Microsoft",
        "src": "/logos/brands/microsoft.svg"
      },
      {
        "name": "Google",
        "src": "/logos/brands/google.svg"
      },
      {
        "name": "Apple",
        "src": "/logos/brands/apple.svg"
      },
      {
        "name": "Amazon Web Services",
        "src": "/logos/brands/amazonwebservices.svg"
      },
      {
        "name": "NVIDIA",
        "src": "/logos/brands/nvidia.svg"
      },
      {
        "name": "IBM",
        "src": "/logos/brands/ibm.svg"
      },
      {
        "name": "Cisco",
        "src": "/logos/brands/cisco.svg"
      },
      {
        "name": "Oracle",
        "src": "/logos/brands/oracle.svg"
      },
      {
        "name": "Intel",
        "src": "/logos/brands/intel.svg"
      },
      {
        "name": "Meta",
        "src": "/logos/brands/meta.svg"
      },
      {
        "name": "Unity",
        "src": "/logos/brands/unity.svg"
      },
      {
        "name": "Raspberry Pi",
        "src": "/logos/brands/raspberrypi.svg"
      }
    ]
  },
  "faq": {
    "kicker": "QUESTIONS",
    "title": "Before you start",
    "sub": "Everything people usually ask before getting started.",
    "items": [
      {
        "q": "Who is AlgorithmX for?",
        "a": "Anyone who wants to understand the tech shaping their world. We have pathways for ages 6 to 9, 10 to 13, 14 to 17 and 18 plus, with workplace courses for companies and licensing for schools. Each one is pitched at the right level, so a 9-year-old and a career switcher get very different experiences."
      },
      {
        "q": "How much does it cost?",
        "a": "One clear price per course, shown up front before you pay: £99 as a one-time payment, and you keep lifetime access. Schools get a whole-school licence for their phase. No hidden fees and no surprise upgrades."
      },
      {
        "q": "Do I need any experience?",
        "a": "None at all. Every pathway starts from the very beginning and builds up step by step. If you already know a bit, you can move faster through the early lessons."
      },
      {
        "q": "How much time does it take each week?",
        "a": "Most learners spend around an hour a week, but it is entirely self-paced. Lessons are short enough to fit around school, work or family life, and you can pick up exactly where you left off."
      },
      {
        "q": "Is it safe, and what happens to my data?",
        "a": "Yes. No ads, no third-party trackers and no tricks designed to keep you hooked. Your data is never sold or used to train AI models, and any AI features are set up to suit the learner's age."
      },
      {
        "q": "How do you keep up with AI?",
        "a": "We update our lessons as the technology changes. Learners work hands-on with real AI tools, and learn to spot deepfakes and AI scams, question what chatbots tell them, and use AI as a tool rather than a shortcut."
      },
      {
        "q": "Do you offer school licensing?",
        "a": "Yes. Our content is aligned with KS2 to KS4 computing, and schools get the teacher view for every class, an end-of-course class report, certificates for every pupil and the curriculum mapping sheet. Get in touch and we will put together a package for your school."
      }
    ]
  },
  "footer": {
    "brand": "ALGORITHMX",
    "tagline": "Cyber and AI skills for people, schools and companies.",
    "cols": [
      {
        "title": "COURSES",
        "links": [
          [
            "Cyber Heroes",
            "/cyberheroes"
          ],
          [
            "Cyber Explorers",
            "/cyberexplorers"
          ],
          [
            "Cyber Ops",
            "/ops"
          ],
          [
            "Cyber Pro",
            "/pro"
          ],
          [
            "Desk Ready",
            "/desk-ready"
          ],
          [
            "AI Cleared",
            "/ai-cleared"
          ],
          [
            "AI Fluent",
            "/ai-fluent"
          ],
          [
            "Cyber Awareness",
            "/cyber-awareness"
          ]
        ],
        "note": "+ 5 more subjects in development"
      },
      {
        "title": "COMPANY",
        "links": [
          [
            "For Schools",
            "/schools"
          ],
          [
            "Corporate training",
            "/corporate"
          ],
          [
            "Contact",
            "mailto:support@algorithmx.co.uk"
          ],
          [
            "Terms",
            "/terms"
          ],
          [
            "Privacy",
            "/privacy"
          ]
        ]
      }
    ],
    "email": "support@algorithmx.co.uk",
    "legal": "© 2026 AlgorithmX Limited. Company 17266946, registered in England and Wales. Registered office: 301b Uppingham Road, Leicester LE5 4DG."
  }
} as const;

export type Section = typeof AX;
