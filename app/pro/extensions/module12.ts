import type { ExtensionManifest } from "./types";

/* Module 12 Extension: "Ready for Cyber Essentials". Nothing new is taught:
 * all five Module 12 topics (the Cyber Essentials five controls; secure
 * baselines and attack surface; least privilege; patch management as a
 * routine; the hardening checklist) are used at once on one small
 * architects' practice. Saltgrove Architects is made up, and so is everyone
 * in it, and so is the council. The learner reads the findings and decides
 * the fixes; nothing is changed or tested.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Saltgrove Architects: nine people, three of them partners. It is bidding
 *   for a council contract that asks for Cyber Essentials. An outside IT
 *   company looks after the computers; Kit looks after IT in-house.
 * - The IT company runs updates through a remote-management tool that can
 *   reach every laptop and the server.
 * - The plotter PC drives the large-format printer. It is not on the IT
 *   company's list of machines, and has not been updated since it was
 *   installed.
 * - Four new laptops arrive next month; Kit wants one checklist to set them
 *   all up the same way (eight lines suggested, task 3).
 * - The walk-round (task 1): remote desktop on the file server open to the
 *   whole internet through a port nothing needs; a colleague who left a year
 *   ago can still sign in to email and the file server; the latest laptops
 *   arrived with a guest account on and trial software nobody uses; three
 *   laptops ask before updating and have been put off for four months;
 *   malware protection on the plotter PC was switched off last year because
 *   it slowed the plotter.
 * - The accounts (task 2): Ana moved from accounts to office manager two
 *   years ago and can still open every finance folder; the three partners
 *   share one admin password kept in a spreadsheet on the file server; Kit
 *   works in an everyday account and uses a separate admin account with MFA;
 *   Jamal, a junior architect who joined last month, was given admin rights
 *   on his laptop and the file server on day one "to be safe"; the IT
 *   company's admin account has full rights on every machine, on all day,
 *   every day, though it works on Saltgrove's machines once or twice a
 *   month. */

const module12Extension: ExtensionManifest = {
  module: 12,
  unit: "module-12-ext",
  title: "Ready for Cyber Essentials",
  rowTitle: "Extension: ready for Cyber Essentials",
  rowSummary: "Sort a walk-round's findings into the Cyber Essentials controls, find who has more access than they need, build a checklist for new laptops, make patching a routine, and write a one-page hardening plan. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 12 began Act 3 with the basics that stop most attacks: the Cyber Essentials five controls, secure baselines and a smaller attack surface, least privilege, patching as a routine, and the hardening checklist. Here you use all of it at one small architects' practice that needs Cyber Essentials to win a contract.",
  brief: {
    from: "From the senior partner",
    initials: "SA",
    quote: "\"The council contract we are bidding for asks for Cyber Essentials, and four new laptops arrive next month. Kit has been round the office with you. Can you give me one page: what the walk-round found, who has more access than they should, and what we put right first?\"",
    note: "Saltgrove Architects is a made-up practice of nine people, built for this exercise, and so is the council. Everything happens on paper and in your browser: you read the findings, you do not change or test anything.",
  },
  notes: {
    file: "saltgrove-notes.txt \u00b7 your visit",
    place: "Saltgrove Architects",
    items: [
      { lead: "The practice", text: "has nine people, three of them partners. It is bidding for a council contract that asks for Cyber Essentials. An outside IT company looks after the computers, and Kit looks after IT in-house." },
      { lead: "Updates", text: "are run by the IT company through a remote-management tool that can reach every laptop and the server." },
      { lead: "The plotter PC", text: "drives the large-format printer. It is not on the IT company's list of machines, and has not been updated since it was installed." },
      { lead: "New laptops", text: ": four arrive next month. Kit wants a checklist to set them all up the same way." },
    ],
  },
  tasks: [
    {
      id: "walk",
      kind: "classify",
      title: "Sort the walk-round",
      minutes: 8,
      summary: "The walk-round found five gaps. For each, name the Cyber Essentials control it falls under, then the fix.",
      label: "The walk-round \u00b7 five gaps",
      itemHead: "Finding",
      fields: [
        {
          id: "control",
          label: "The control",
          name: "the Cyber Essentials control",
          miss: "Not that control. Ask what the gap is really about: traffic in and out, settings left as they came, who can sign in, updates, or malicious software?",
          options: [
            { id: "fw", label: "Firewalls", short: "Firewalls" },
            { id: "config", label: "Secure configuration", short: "Secure configuration" },
            { id: "access", label: "Access control", short: "Access control" },
            { id: "updates", label: "Security update management", short: "Update management" },
            { id: "malware", label: "Malware protection", short: "Malware protection" },
          ],
        },
        {
          id: "fix",
          label: "The fix",
          name: "the fix",
          miss: "That fix belongs to a different gap. Ask what would close this one for good.",
          options: [
            { id: "auto", label: "Turn on automatic updates", short: "Automatic updates" },
            { id: "closeport", label: "Close that port at the router's firewall", short: "Close the port" },
            { id: "protect", label: "Switch it back on, and solve the slowness another way", short: "Protection back on" },
            { id: "remove", label: "Remove the guest account and the unused software", short: "Remove guest account and trials" },
            { id: "tool", label: "Buy an extra security tool for the server", short: "Buy a new tool" },
            { id: "leaver", label: "Remove an account on the day its owner leaves", short: "Remove leavers' accounts" },
            { id: "password", label: "Ask everyone to change their password", short: "Everyone changes password" },
          ],
        },
      ],
      items: [
        {
          id: "rdp",
          label: "The file server's remote desktop",
          short: "the remote desktop",
          sheet: "Remote desktop open to the internet",
          detail: "Remote desktop on the file server is open to the whole internet, through a port nothing at the practice needs.",
          accept: { control: ["fw", "config"], fix: ["closeport"] },
          why: "Traffic nothing needs should never get in. Closing the port at the firewall shuts a door the whole internet could try, and switching off what nobody uses is secure configuration too. Then check the server's sign-in log, in case someone already came in that way.",
          notes: {
            control: {
              access: "Passwords on it may be fine, but the gap is that the whole internet can reach it at all. That is the firewall's job.",
              updates: "Even fully updated, it should not be open to the whole internet. Close it at the firewall.",
              malware: "Nothing malicious is installed. A door is open to the internet, which the firewall closes.",
            },
            fix: {
              tool: "A new tool on top leaves the door itself open. Close the port nothing needs.",
              password: "Passwords are not the gap: the door is open to the whole internet. Close the port.",
              auto: "Updates help, but the door should not be open at all. Close the port.",
            },
          },
        },
        {
          id: "leaver",
          label: "An old colleague's account",
          short: "the old account",
          sheet: "A leaver's account still works",
          detail: "A colleague who left a year ago can still sign in to email and the file server.",
          accept: { control: ["access"], fix: ["leaver"] },
          why: "Access that nobody needs any more is a way in waiting to be found. Accounts go the day their owner leaves. This one worked for a year, so check the log for anyone using it since.",
          notes: {
            control: {
              config: "It is not a setting left as it came. It is about who can still sign in.",
              fw: "The account would work from anywhere the server can be reached. It is about who can sign in at all.",
            },
            fix: {
              password: "Changing everyone else's password does nothing about an account that should not exist. Remove it.",
              tool: "No tool is needed. The account should simply be gone.",
            },
          },
        },
        {
          id: "guest",
          label: "The latest laptops' set-up",
          short: "the laptop set-up",
          sheet: "Guest account and trial software left on",
          detail: "The latest laptops arrived with a guest account switched on, and trial software nobody uses.",
          accept: { control: ["config"], fix: ["remove"] },
          why: "Laptops arrive convenient, not secure. Removing defaults and software nobody uses shrinks what an attacker can aim at.",
          notes: {
            control: {
              access: "A guest account switched on out of the box is a default left as it came: secure configuration.",
              malware: "Trial software is not malicious, it is just more to attack. Removing it is secure configuration.",
            },
            fix: {
              password: "A password change leaves the guest account and the trial software where they are. Remove them.",
              auto: "Updates keep software patched; better still is not having software nobody uses at all.",
            },
          },
        },
        {
          id: "updates",
          label: "Updates on three laptops",
          short: "the put-off updates",
          sheet: "Updates put off for four months",
          detail: "Three laptops ask before installing updates. Their users have chosen \"later\" every time, for four months.",
          accept: { control: ["updates"], fix: ["auto"] },
          why: "Four months of known flaws left open. Automatic updates handle the routine stream without anyone having to say yes. Cyber Essentials allows 14 days for the critical and high risk ones.",
          notes: {
            control: {
              config: "It is a setting, but what it controls is updates. That is security update management.",
              malware: "Nothing malicious is installed. Fixes are being put off.",
            },
            fix: {
              tool: "A new tool would sit on laptops that are four months behind. Turn on automatic updates.",
              password: "Passwords are not the gap. The fixes are not going on.",
            },
          },
        },
        {
          id: "plotter",
          label: "The plotter PC's protection",
          short: "the plotter PC",
          sheet: "Malware protection off on the plotter PC",
          detail: "Malware protection on the plotter PC was switched off last year, because it slowed the plotter down.",
          accept: { control: ["malware"], fix: ["protect"] },
          why: "A machine with protection switched off is the easy one. It goes back on, and the slowness is solved another way, not by leaving the PC bare. It has never been updated either, so it joins the IT company's list and gets its missing updates.",
          notes: {
            control: {
              config: "It is a setting, but the setting is malware protection, which is its own control.",
              updates: "Updates matter here too, but this gap is the protection being switched off.",
            },
            fix: {
              tool: "Its protection already exists: it is just switched off. Switch it back on.",
              auto: "Updates matter here too, but this gap is the protection being switched off.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Ask what each gap is really about: traffic getting in, a setting left as it came, who can sign in, updates, or malicious software?",
        hint: "One is a door open to the internet, one an account that should be gone, one the laptops as they arrived, one updates put off, and one protection switched off. A new tool and a password change fix none of them.",
        why: "Cyber Essentials packages the basics most attacks rely on being wrong. Each gap maps to one of the five controls, and each has a plain fix.",
        answer: [
          "The remote desktop: firewalls (or secure configuration). Close the port at the router's firewall",
          "The old account: access control. Remove an account on the day its owner leaves",
          "The laptop set-up: secure configuration. Remove the guest account and the unused software",
          "The put-off updates: security update management. Turn on automatic updates",
          "The plotter PC: malware protection. Switch it back on, and solve the slowness another way",
        ],
      },
    },
    {
      id: "accounts",
      kind: "classify",
      title: "Who has what",
      minutes: 8,
      summary: "Five accounts, five stories. For each, say what is going on, then the fix.",
      label: "Who has what \u00b7 five accounts",
      itemHead: "Account",
      fields: [
        {
          id: "going",
          label: "What is going on",
          name: "what is going on",
          miss: "Not quite. Ask: is this old access never removed, power left on all the time, more than the job needs, a login left lying around, or as it should be?",
          options: [
            { id: "creep", label: "Access creep: old access never removed", short: "Access creep" },
            { id: "standing", label: "Standing privilege: power left on all the time", short: "Standing privilege" },
            { id: "over", label: "Over-provisioning: more than the job needs", short: "Over-provisioning" },
            { id: "lying", label: "A powerful login left lying around", short: "Login left lying around" },
            { id: "sound", label: "Least privilege, as it should be", short: "As it should be" },
          ],
        },
        {
          id: "fix",
          label: "The fix",
          name: "the fix",
          miss: "That fix is for a different story. Ask what would leave this account with only what it needs.",
          options: [
            { id: "jit", label: "Switch admin on only when a job needs it", short: "Admin only when needed" },
            { id: "remove", label: "Remove access left over from an old job", short: "Remove old access" },
            { id: "keep", label: "Nothing: keep it as it is", short: "Keep it" },
            { id: "own", label: "Own admin accounts with MFA; delete the spreadsheet", short: "Own admin accounts, MFA" },
            { id: "minimal", label: "Start at the minimum; add only what is asked for", short: "Start at the minimum" },
            { id: "shared", label: "One shared admin login, so it is easy to manage", short: "One shared login" },
          ],
        },
      ],
      items: [
        {
          id: "ana",
          label: "Ana, the office manager",
          short: "Ana's account",
          sheet: "Ana: old finance access",
          detail: "Ana moved from accounts to office manager two years ago. She can still open every finance folder from her old job.",
          accept: { going: ["creep"], fix: ["remove"] },
          why: "Access piles up across a change of job and is never taken away. Her account now reaches far more than her work needs.",
          notes: {
            going: {
              over: "It was the right access for her old job. The problem is that it was never removed when she moved: access creep.",
              standing: "This is not admin power left on. It is old access she kept from her last job.",
            },
            fix: {
              keep: "She no longer works in accounts, so the finance folders are more than her job needs.",
              minimal: "That fits a new starter. Ana already has the access: remove what her old job needed.",
            },
          },
        },
        {
          id: "partners",
          label: "The partners' admin password",
          short: "the partners' password",
          sheet: "Partners: one shared admin password",
          detail: "The three partners share one admin password. It is kept in a spreadsheet on the file server, so nobody forgets it.",
          accept: { going: ["lying"], fix: ["own"] },
          why: "A shared admin password in a spreadsheet can undo every other control at once, for anyone who finds the file. Each partner gets their own admin account, with MFA.",
          notes: {
            going: {
              sound: "One admin password, shared and stored in a spreadsheet, is the opposite of least privilege.",
              standing: "The bigger problem is where the password lives: in a spreadsheet anyone on the server could find.",
            },
            fix: {
              shared: "That is what they have now. A shared login hides who did what, and here it sits in a file.",
              keep: "A powerful password in a spreadsheet is a gift to anyone who finds it.",
            },
          },
        },
        {
          id: "kit",
          label: "Kit, who looks after IT in-house",
          short: "Kit's accounts",
          sheet: "Kit: separate admin account with MFA",
          detail: "Kit works in an everyday account. For admin jobs, Kit signs in to a separate admin account, protected with MFA.",
          accept: { going: ["sound"], fix: ["keep"] },
          why: "Everyday work in an everyday account, and admin power kept apart and protected. A slip in daily work does not hand over the keys.",
          notes: {
            going: {
              standing: "The admin account is used only for admin jobs, not left on for daily work. That is how it should be.",
              over: "Kit needs admin for IT jobs, and keeps it in a separate, protected account. Nothing more than the job needs.",
            },
            fix: {
              jit: "Kit already keeps admin apart and uses it only for admin jobs. Keep it as it is.",
              own: "Kit already has an own admin account with MFA. Keep it as it is.",
            },
          },
        },
        {
          id: "jamal",
          label: "Jamal, the new junior architect",
          short: "Jamal's account",
          sheet: "Jamal: admin from day one",
          detail: "Jamal joined last month. He was given admin rights on his laptop and the file server on day one, \"to be safe\".",
          accept: { going: ["over"], fix: ["minimal"] },
          why: "Broad access handed out to save thinking about it. A junior architect needs to draw, not to run the server.",
          notes: {
            going: {
              creep: "He has had no change of job: he was given too much from day one. That is over-provisioning.",
              standing: "The problem is that he never needed admin at all, not that it is left on.",
            },
            fix: {
              jit: "He does not need admin even some of the time. Start at the minimum.",
              remove: "There is no old job here. He was given too much at the start: begin again from the minimum.",
            },
          },
        },
        {
          id: "itco",
          label: "The IT company's admin account",
          short: "the IT company's account",
          sheet: "IT company: admin on all day",
          detail: "It has full admin rights on every machine, switched on all day, every day. The IT company works on Saltgrove's machines once or twice a month.",
          accept: { going: ["standing"], fix: ["jit"] },
          why: "Power that is on all the time can be abused all the time. Switched on only when a job needs it, it is far less of a prize.",
          notes: {
            going: {
              over: "It needs full rights for its work. The problem is that they are on all day, every day: standing privilege.",
              sound: "Full rights on every machine, on all the time, for a few visits a month, is far more than needed.",
            },
            fix: {
              minimal: "It does need admin rights for its work, just not all day, every day. Switch them on when a job needs them.",
              keep: "Rights left on all the time are a standing target. Switch them on only when needed.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each account, ask: does this person or company need this access, right now, for the job they do?",
        hint: "One kept access from an old job, one was given too much on day one, one is on all the time, one is a password in a spreadsheet, and one is exactly right.",
        why: "Least privilege caps the damage any one account can do. It erodes quietly, so it is granted at the minimum, reviewed, and powerful access is kept apart.",
        answer: [
          "Ana: access creep. Remove access left over from an old job",
          "The partners' password: a powerful login left lying around. Own admin accounts with MFA; delete the spreadsheet",
          "Kit: least privilege, as it should be. Keep it",
          "Jamal: over-provisioning. Start at the minimum",
          "The IT company: standing privilege. Switch admin on only when a job needs it",
        ],
      },
    },
    {
      id: "checklist",
      kind: "classify",
      title: "Build the laptop checklist",
      minutes: 7,
      summary: "Kit wants a checklist for the new laptops, and eight lines have been suggested. For each, say whether it belongs, then why.",
      label: "Kit's draft checklist \u00b7 eight lines",
      itemHead: "Line",
      fields: [
        {
          id: "belongs",
          label: "On the checklist?",
          name: "whether it goes on the checklist",
          miss: "Not quite. Ask: does this line make the laptop harder to attack?",
          options: [
            { id: "yes", label: "Yes: it hardens the laptop", short: "Yes" },
            { id: "no", label: "No: leave it off the list", short: "No" },
          ],
        },
        {
          id: "why",
          label: "Why",
          name: "why",
          miss: "That is not what this line does. Ask how it changes what an attacker could do.",
          options: [
            { id: "default", label: "It removes a default someone could guess", short: "Removes a default" },
            { id: "surface", label: "It shrinks the attack surface", short: "Shrinks the attack surface" },
            { id: "privilege", label: "Each account gets only what it needs", short: "Least privilege" },
            { id: "patched", label: "It keeps the laptop patched by itself", short: "Keeps it patched" },
            { id: "logging", label: "It records what happens, so problems show", short: "Records what happens" },
            { id: "malware", label: "It stops malicious software running", short: "Stops malware" },
            { id: "notrisk", label: "It does not change the risk at all", short: "No change to risk" },
            { id: "adds", label: "It adds attack surface instead", short: "Adds attack surface" },
          ],
        },
      ],
      items: [
        {
          id: "defaults",
          label: "Change or remove every default password and account",
          short: "the defaults line",
          accept: { belongs: ["yes"], why: ["default"] },
          why: "Default passwords are published and guessable. Removing them is the first line of any hardening checklist.",
          notes: {
            belongs: { no: "Defaults are the easiest way in there is. This line belongs." },
            why: { surface: "It does shrink what is open, but its point is removing a default anyone could look up." },
          },
        },
        {
          id: "unused",
          label: "Uninstall trial software and switch off features nobody uses",
          short: "the unused software line",
          accept: { belongs: ["yes"], why: ["surface"] },
          why: "The less there is, the less there is to attack. Software nobody uses is never watched, and never missed.",
          notes: {
            belongs: { no: "Every feature left on is another door. This line belongs." },
            why: { notrisk: "It does change the risk: less software means less to attack.", patched: "It is not about updates. Removing software means it never needs patching at all." },
          },
        },
        {
          id: "fonts",
          label: "Install the practice's drawing fonts and desktop wallpaper",
          short: "the fonts line",
          accept: { belongs: ["no"], why: ["notrisk"] },
          why: "Useful for the architects, but it changes nothing an attacker could do. It goes on the set-up list, not the hardening checklist.",
          notes: {
            belongs: { yes: "Fonts and wallpaper make the laptop nicer to use, not harder to attack." },
            why: { surface: "Fonts do not change what an attacker can aim at. It does not change the risk at all.", adds: "Fonts are not a new way in. They simply make no difference to the risk." },
          },
        },
        {
          id: "admin",
          label: "Take admin rights off everyday accounts",
          short: "the admin line",
          accept: { belongs: ["yes"], why: ["privilege"] },
          why: "Everyday work in an everyday account means a bad download or a stolen password cannot change the whole laptop.",
          notes: {
            belongs: { no: "This is least privilege on every laptop. It belongs." },
            why: { default: "It is not about defaults. It gives each account only what it needs." },
          },
        },
        {
          id: "auto",
          label: "Turn on automatic security updates",
          short: "the updates line",
          accept: { belongs: ["yes"], why: ["patched"] },
          why: "The routine stream of fixes goes on without anyone choosing \"later\".",
          notes: {
            belongs: { no: "Three laptops are four months behind already. This line belongs." },
            why: { malware: "It is not malware protection. It keeps the laptop's software patched." },
          },
        },
        {
          id: "remote",
          label: "Leave remote desktop switched on, in case the IT company needs it",
          short: "the remote desktop line",
          accept: { belongs: ["no"], why: ["adds"] },
          why: "\"In case\" is how doors get left open. Remote desktop on every laptop adds a way in; the IT company already has its management tool.",
          notes: {
            belongs: { yes: "Leaving it on \"in case\" adds a door to every laptop. It does not harden anything." },
            why: { notrisk: "It does change the risk, for the worse: it adds a way in.", surface: "It does the opposite: it adds to the attack surface." },
          },
        },
        {
          id: "logging",
          label: "Switch on logging for sign-ins and changes",
          short: "the logging line",
          accept: { belongs: ["yes"], why: ["logging"] },
          why: "A record of who signed in and what changed is how a problem is spotted, and understood, afterwards.",
          notes: {
            belongs: { no: "Without a log, nobody can see what happened. This line belongs." },
            why: { notrisk: "It does change the risk: a problem that is recorded can be spotted." },
          },
        },
        {
          id: "malware",
          label: "Make sure malware protection is on and updating",
          short: "the malware line",
          accept: { belongs: ["yes"], why: ["malware"] },
          why: "Protection that is on and current, on every laptop. The plotter PC shows what happens when it is switched off.",
          notes: {
            belongs: { no: "It is one of the five controls. This line belongs." },
            why: { patched: "It is not about updating the laptop's software. It stops malicious software running." },
          },
        },
      ],
      stuck: {
        nudge: "For each line, ask: would an attacker find this laptop harder to get into, or to misuse, because of it?",
        hint: "Six lines harden the laptop. One is nice to have but changes nothing, and one opens a door \"in case\".",
        why: "A hardening checklist is the module's principles made concrete: defaults gone, less to attack, least privilege, updates, logging and malware protection, done the same way every time.",
        answer: [
          "Defaults: yes. It removes a default someone could guess",
          "Unused software: yes. It shrinks the attack surface",
          "Fonts and wallpaper: no. It does not change the risk at all",
          "Admin rights: yes. Each account gets only what it needs",
          "Automatic updates: yes. It keeps the laptop patched by itself",
          "Remote desktop: no. It adds attack surface instead",
          "Logging: yes. It records what happens, so problems show",
          "Malware protection: yes. It stops malicious software running",
        ],
      },
    },
    {
      id: "routine",
      kind: "chain",
      title: "Make patching a routine",
      minutes: 7,
      summary: "Put the patching routine in order, from knowing what you run to checking the updates went on. Then pick what the routine still leaves out.",
      orderLabel: "The patching routine \u00b7 first step at the top",
      steps: [
        { id: "list", label: "Keep a list of every laptop, server and program, the plotter PC included" },
        { id: "rank", label: "Rank new updates each week: critical and high risk ones must be on within 14 days of release" },
        { id: "try", label: "Try updates for the drawing software on one laptop first" },
        { id: "roll", label: "Roll them out: critical and high risk ones inside the 14 days, routine ones automatically" },
        { id: "verify", label: "Check every machine on the list shows the updates installed" },
      ],
      start: ["roll", "list", "verify", "try", "rank"],
      pick: {
        question: "Using the order above: the IT company runs all of this through a remote-management tool that can reach every machine. What does the routine still leave out?",
        noun: "answer",
        cue: "pick what the routine leaves out",
        wrongLine: "is not what the routine leaves out",
        answer: "tool",
        options: [
          { id: "choose", label: "Letting each architect choose when to update", reason: "That is how updates get put off for months, as on three laptops now. Routine updates run automatically." },
          { id: "byhand", label: "Testing every routine update by hand before it goes out", reason: "Automate the routine, and think hard about the exceptions. Testing everything by hand would leave the practice months behind." },
          { id: "tool", label: "Patching that tool itself, and keeping its access tight", reason: "Right. A tool that can reach every machine is the prize: if it is compromised, so is everything it manages. The tools that do the patching are patched and controlled too." },
          { id: "busy", label: "Switching automatic updates off during busy project weeks", reason: "Busy weeks are when nobody remembers to switch them back on. The routine runs regardless." },
        ],
      },
      stuck: {
        nudge: "Start before any update: how would you know which machines need it? The plotter PC is the warning.",
        hint: "List, rank, try, roll out, check. For the question, think about what can reach every machine at once.",
        why: "Patching works as a routine, not a scramble: inventory first, then prioritise, test, apply and verify. Cyber Essentials sets the pace: critical and high risk updates within 14 days of release. And the tools with deep access are a risk to manage too.",
        answer: [
          "Keep a list of every machine and program, the plotter PC included",
          "Rank new updates each week: critical and high risk ones within 14 days of release",
          "Try the drawing-software updates on one laptop",
          "Roll them out: critical and high risk ones inside the 14 days, routine ones automatically",
          "Check every machine shows them installed",
          "Left out: patching the remote-management tool itself, and keeping its access tight",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the senior partner",
      minutes: 5,
      summary: "Your answers become a one-page hardening plan. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your plan for the senior partner: the most serious gap in plain English, and what to do first.",
      placeholder: "The most serious gap is...",
      minWords: 20,
      mention: {
        anyOf: ["remote desktop", "port", "firewall", "server", "account", "left", "leaver", "admin", "password", "spreadsheet", "guest", "laptop", "update", "plotter", "malware", "checklist", "cyber essentials", "council", "ana", "jamal", "kit", "partner", "it company"],
        hint: "name the gap in Saltgrove's own terms: such as the open remote desktop, the old account or the shared admin password",
      },
      model: "The most serious gap is that the file server's remote desktop is open to the whole internet, and an account belonging to someone who left a year ago still works. This week we close that port, remove the old account and check the server's log in case someone already got in; then we take admin rights off everyday accounts, install critical updates within 14 days on every machine, the plotter PC included, and set up every new laptop from the checklist.",
      checks: [
        { id: "top", label: "Names the open remote desktop or the leaver's account as the most serious gap", anyOf: ["remote desktop", "port", "firewall", "left", "leaver", "old account", "former"] },
        { id: "first", label: "Says what to do first", anyOf: ["close", "remove", "block", "delete", "this week", "today"] },
        { id: "logs", label: "Says to check whether someone already got in", match: [/\blogs?\b|\balready\b[^.]{0,20}\b(got|been|come|came|broke\w*) in\b|\b(whether|if|in case|see|find out)\b[^.]{0,40}\b(got in|been in|broke\w* in|came in|has used it|used it|signed in)\b|\bcheck\w*\b[^.]{0,40}\bsign ?ins\b/] },
        { id: "next", label: "Mentions another fix: admin rights, updates, the plotter PC or the checklist", anyOf: ["admin", "update", "plotter", "checklist", "malware", "spreadsheet"] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard of the five controls. What could get a stranger in today, and what changes this week?",
        hint: "Lead with the door open to the whole internet and the account that should be gone. Then say what changes this week, how you find out whether anyone already got in, and how every machine is kept up to date.",
        why: "A senior partner reads the first two sentences and decides. The gaps a stranger could use today, and the first actions, belong in them, in plain words.",
        answer: [
          "The most serious gap is that the file server's remote desktop is open to the whole internet, and an account belonging to someone who left a year ago still works.",
          "This week we close that port, remove the old account and check the server's log in case someone already got in; then we take admin rights off everyday accounts, install critical updates within 14 days on every machine, the plotter PC included, and set up every new laptop from the checklist.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m12t1", title: "The Cyber Essentials five controls" },
      question: "Every gap on the walk-round fell under one of the five controls. Why fix those before buying anything new?",
      options: [
        { id: "a", label: "Most attacks use basics left wrong, so fixing them stops most", reason: "Right. Most attacks are opportunistic and rely on the basics being wrong. Fix them, and Saltgrove is no longer the easy target." },
        { id: "b", label: "The council only pays for work done on the five controls", reason: "Nothing says that. The reason is that most real attacks come through the basics being wrong." },
        { id: "c", label: "A new tool cannot be installed until every gap is fixed", reason: "Nothing stops a tool being installed. It would just sit on weak foundations, with the gaps still open." },
        { id: "d", label: "Cyber Essentials forbids buying security tools during an assessment", reason: "It forbids nothing of the kind. It sets the basics because the basics block most common attacks." },
      ],
      answer: "a",
    },
    {
      id: "q2",
      topic: { id: "m12t2", title: "Secure baselines & attack surface" },
      question: "Why does the guest account on the latest laptops matter, when nobody uses it?",
      options: [
        { id: "a", label: "Unused accounts slow a laptop down, which annoys the architects", reason: "Speed is not the point. An account nobody uses is a door nobody watches." },
        { id: "b", label: "An account nobody uses is still a way in that nobody watches", reason: "Right. Every spare account and feature is attack surface. Laptops arrive convenient; a baseline makes them safe." },
        { id: "c", label: "Guest accounts let the laptop maker see the practice's drawings", reason: "Nothing says the maker can. The danger is an unwatched way in, there for anyone who finds it." },
        { id: "d", label: "Cyber Essentials only counts accounts that are in daily use", reason: "It counts everything. Spare accounts and features are exactly what secure configuration removes." },
      ],
      answer: "b",
    },
    {
      id: "q3",
      topic: { id: "m12t3", title: "Least privilege in practice" },
      question: "Ana's finance access was right when she worked in accounts. Why is it a problem now?",
      options: [
        { id: "a", label: "Finance folders should never be opened by anyone at all", reason: "Finance staff need them every day. The problem is that Ana no longer does that job." },
        { id: "b", label: "She might share a finance folder with the architects by mistake", reason: "Perhaps, but the bigger danger is what her account could reach if it were ever taken over." },
        { id: "c", label: "A takeover of her account would reach finance as well", reason: "Right. Access creep makes every account worth more to an attacker. Remove what her job no longer needs, and her account is worth less." },
        { id: "d", label: "Office managers are not allowed to hold any access rights", reason: "They need access for their own job. The problem is access left over from a job she no longer does." },
      ],
      answer: "c",
    },
    {
      id: "q4",
      topic: { id: "m12t4", title: "Patch & update management" },
      question: "Why does the list of every machine come first in the routine?",
      options: [
        { id: "a", label: "You cannot patch what you do not know you run, like the plotter PC", reason: "Right. The plotter PC is not on the list, so it has never been updated. Inventory is the foundation of the whole routine." },
        { id: "b", label: "The council needs a copy of the list before it signs the contract", reason: "Nothing says the council asks for it. It comes first because everything after it depends on it." },
        { id: "c", label: "Updates install faster on machines that are written on a list", reason: "A list does not speed anything up. It is how you know which machines need the updates at all." },
        { id: "d", label: "The IT company charges less to update machines that are listed", reason: "Nothing says that. The list comes first because the plotter PC shows what happens to machines nobody knows about." },
      ],
      answer: "a",
    },
    {
      id: "q5",
      topic: { id: "m12t5", title: "Build a hardening checklist" },
      question: "Why set up every new laptop from one checklist, rather than fix each one by hand?",
      options: [
        { id: "a", label: "A checklist means the practice no longer needs an IT company", reason: "The IT company is still needed. The checklist makes sure the same steps are done every time, by anyone." },
        { id: "b", label: "Laptops set up from a checklist never need security updates", reason: "They still need updates: automatic updates are one of the lines on the list." },
        { id: "c", label: "Cyber Essentials will only accept answers written as a checklist", reason: "Nothing says that. The point is consistency: the same hardened baseline on every laptop." },
        { id: "d", label: "Every laptop gets the same steps, every time, and none are missed", reason: "Right. People forget steps, especially when setting up several machines at once. A checklist does not." },
      ],
      answer: "d",
    },
  ],
  deliverable: {
    title: "Saltgrove Architects: ready for Cyber Essentials",
    subtitle: "For the senior partner \u00b7 practice exercise \u00b7 Cyber Pro Module 12 Extension",
    fileName: "saltgrove-hardening-plan",
    heading: "A one-page hardening plan, written by you",
    tables: [
      { from: "walk", heading: "What the walk-round found" },
      { from: "accounts", heading: "Who has what" },
    ],
    sections: [
      {
        heading: "Did someone already get in?",
        lines: [
          "Check the file server's sign-in log, as far back as it goes: anyone from outside through remote desktop, and anyone using the leaver's account.",
          "If someone did, treat it as a break-in: change the passwords, and check whether the ICO must be told within 72 hours of finding out.",
        ],
      },
      {
        heading: "Updates, from now on",
        lines: [
          { from: "routine", lead: "The routine, in order", steps: { list: "list every machine and program", rank: "rank new updates each week, critical and high risk ones within 14 days of release", try: "try drawing-software updates on one laptop", roll: "roll them out", verify: "check every machine has them" } },
          "The plotter PC has never been updated: it joins the list, and gets its missing updates this week.",
          { from: "routine", pick: { tool: "The IT company's remote-management tool is patched too, and its access is kept tight." } },
        ],
      },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same most serious gap as the model answer: the remote desktop open to the whole internet, or the account of someone who left.",
      missed: "The model answer leads with the remote desktop open to the whole internet and the account of someone who left a year ago: compare your opening with it.",
    },
    notes: [
      "The five controls first: firewalls, secure configuration, access control, updates and malware protection.",
      "Everyone gets only the access their job needs, and admin only when it is needed.",
      "Every new laptop follows one checklist: no defaults, no spare software, no everyday admin, updates, logging and protection on.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module12Extension;
