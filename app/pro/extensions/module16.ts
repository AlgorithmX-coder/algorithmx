import type { ExtensionManifest } from "./types";

/* Module 16 Extension: "When the alarm went". Nothing new is taught: all
 * five Module 16 topics (the incident-response lifecycle; containment and
 * eradication; evidence and chain of custody; building a timeline;
 * tabletops and the blameless incident report) are used at once on one
 * ransomware morning at a small dairy. Cobbleford Dairy is made up. The
 * learner judges the response and writes the report; nothing is tested or
 * attacked, and no attack method is described beyond what the evidence
 * shows.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Cobbleford Dairy: milk, cream and yoghurt; a dairy and an office on one
 *   site, 45 people. Shops and cafés send orders to the order server until
 *   20:00 each evening; the vans leave at 04:00 with the morning run.
 * - The office: the order server, a file server with shared folders, and
 *   12 office PCs and laptops. An outside IT company runs EDR on every one.
 * - Backups: every night to a drive in the office, and a weekly copy kept
 *   offline; the last offline copy was made on Sunday.
 * - Last spring: the owner and the IT company wrote down who to call, and
 *   tested a restore from the offline copy.
 * - The file server's clock runs 60 minutes slow; it was never set to
 *   match the others.
 * - Wednesday 09:10: an EDR alert: on the accounts laptop, a program began
 *   renaming files one folder after another, on the laptop and in the
 *   shared accounts folder on the file server. The EDR shows no sign of it
 *   on the order server.
 * - The response (task 1): last spring's preparation; 09:10 the alert read
 *   and confirmed as ransomware; 09:14 the accounts laptop isolated with
 *   the EDR, left switched on; 09:20 the accounts manager's password reset
 *   and her account's sign-ins blocked; Thursday 11:00 the scheduled task
 *   removed from the laptop and every other machine checked for it;
 *   Thursday 18:00 the file server restored from Sunday's offline copy and
 *   checked before rejoining the network; next Tuesday a blameless review.
 * - The timeline (task 4): Monday 15:40 email log, a "delivery note"
 *   attachment reaches the accounts manager; Monday 15:47 EDR, on the
 *   accounts laptop the attachment starts a remote-access tool; Monday
 *   15:05 by the file server's clock (really 16:05), the accounts manager's
 *   account copies the payroll folder; Tuesday 02:13 EDR, a scheduled task
 *   is set on the laptop to start a program at 09:00 each day; Wednesday
 *   09:10 EDR, the program starts renaming files. */

const module16Extension: ExtensionManifest = {
  module: 16,
  unit: "module-16-ext",
  title: "When the alarm went",
  rowTitle: "Extension: when the alarm went",
  rowSummary: "Walk a small dairy's ransomware morning from the first alert to the review: place each action in the response, weigh four ways to contain it, judge six things people want to do with the evidence, rebuild the timeline, and write a one-page incident report. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 16 closed Act 3 with what to do when it goes wrong: the incident-response lifecycle, containment and eradication, evidence and chain of custody, building a timeline, and tabletops and the incident report. Here you use all of it on one Wednesday morning at a small dairy, and the days after.",
  brief: {
    from: "From the operations director",
    initials: "OD",
    quote: "\"Wednesday was the worst morning we have had. The orders still went out, and the files are back, but I need to understand it. Can you give me one page: what happened, how we responded, and what we change? No blame: I want the truth.\"",
    note: "Cobbleford Dairy is a made-up dairy of 45 people, built for this exercise, and so is everything that happened to it. Everything happens on paper and in your browser: you read the evidence and judge the response, you do not test or attack anything.",
  },
  notes: {
    file: "cobbleford-incident.txt \u00b7 your notes",
    place: "Cobbleford Dairy",
    items: [
      { lead: "The company", text: "makes milk, cream and yoghurt: a dairy and an office on one site, 45 people. Shops and cafés send orders to the order server until 20:00 each evening, and the vans leave at 04:00 with the morning run." },
      { lead: "The office", text: "has the order server, a file server with shared folders, and 12 office PCs and laptops. An outside IT company runs EDR on every one." },
      { lead: "Backups", text: "run every night to a drive in the office. A weekly copy is kept offline; the last was made on Sunday." },
      { lead: "Last spring,", text: "the owner and the IT company wrote down who to call, and tested a restore from the offline copy." },
      { lead: "The file server's clock", text: "runs 60 minutes slow. It was never set to match the others." },
      { lead: "Wednesday 09:10", text: ": an EDR alert. On the accounts laptop, a program began renaming files one folder after another, on the laptop and in the shared accounts folder on the file server. The EDR shows no sign of it on the order server." },
    ],
  },
  tasks: [
    {
      id: "stages",
      kind: "classify",
      title: "Place each action in the response",
      minutes: 7,
      summary: "Seven things Cobbleford did, from last spring to next week. For each, say which stage of the incident-response lifecycle it belongs to.",
      label: "The response \u00b7 seven actions",
      itemHead: "Action",
      fields: [
        {
          id: "stage",
          label: "Stage",
          name: "its stage",
          miss: "Not quite. Ask what the action is for: getting ready, spotting it, stopping the spread, removing the threat, getting back to work, or learning from it?",
          options: [
            { id: "prep", label: "Preparation", short: "Preparation" },
            { id: "ident", label: "Identification", short: "Identification" },
            { id: "contain", label: "Containment", short: "Containment" },
            { id: "erad", label: "Eradication", short: "Eradication" },
            { id: "recover", label: "Recovery", short: "Recovery" },
            { id: "learn", label: "Lessons learned", short: "Lessons learned" },
          ],
        },
      ],
      items: [
        {
          id: "plan",
          label: "Last spring: a list of who to call was written, and a restore from the offline copy was tested",
          short: "last spring's work",
          sheet: "Last spring: who to call, restore tested",
          accept: { stage: ["prep"] },
          why: "Done before anything happened, so that Wednesday was not improvised. Preparation is the stage that makes the rest possible.",
          notes: {
            stage: {
              ident: "Nothing had happened yet to spot. This was getting ready, months before.",
              recover: "It made Thursday's recovery possible, but it was done last spring, before any incident: getting ready.",
              learn: "It came before the incident, not after it. Getting ready in advance is the first stage.",
            },
          },
        },
        {
          id: "alert",
          label: "Wed 09:10: the EDR alert is read, and confirmed as ransomware",
          short: "the 09:10 alert",
          sheet: "Wed 09:10: alert confirmed as ransomware",
          accept: { stage: ["ident"] },
          why: "Spotting that something is wrong, and confirming what it is, is identification.",
          notes: {
            stage: {
              contain: "Nothing was stopped yet. Reading and confirming the alert is spotting what is happening.",
              prep: "This is the morning itself, not getting ready beforehand.",
            },
          },
        },
        {
          id: "isolate",
          label: "Wed 09:14: the accounts laptop is isolated with the EDR, and left switched on",
          short: "the 09:14 isolation",
          sheet: "Wed 09:14: laptop isolated, left on",
          accept: { stage: ["contain"] },
          why: "Cutting the laptop off stops the spread fast, and leaving it on keeps what is in its memory. That is containment.",
          notes: {
            stage: {
              erad: "Isolating stops the spread; it removes nothing. The ransomware is still on the laptop.",
              recover: "Nothing is back to work yet: this stops things getting worse.",
            },
          },
        },
        {
          id: "account",
          label: "Wed 09:20: the accounts manager's password is reset, and her account's sign-ins are blocked",
          short: "the 09:20 account block",
          sheet: "Wed 09:20: account reset and blocked",
          accept: { stage: ["contain"] },
          why: "Blocking the account cuts a channel the attacker may be using, fast and for now. That is containment too.",
          notes: {
            stage: {
              erad: "It cuts a channel for now; it removes nothing the attacker left behind. That comes later, once it is understood.",
              ident: "The ransomware was already confirmed at 09:10. This stops it getting worse.",
            },
          },
        },
        {
          id: "task",
          label: "Thu 11:00: the scheduled task is removed from the laptop, and every other machine is checked for it",
          short: "Thursday's clean-up",
          sheet: "Thu 11:00: scheduled task removed everywhere",
          accept: { stage: ["erad"] },
          why: "Removing the foothold the attacker left, everywhere it could be, so the ransomware cannot start again, is eradication.",
          notes: {
            stage: {
              contain: "The spread was stopped on Wednesday. This removes the attacker's foothold, so it cannot return.",
              recover: "It removes the threat; getting systems back to work is the next stage.",
            },
          },
        },
        {
          id: "restore",
          label: "Thu 18:00: the file server is restored from Sunday's offline copy, and checked before it rejoins the network",
          short: "Thursday's restore",
          sheet: "Thu 18:00: file server restored, checked",
          accept: { stage: ["recover"] },
          why: "Restoring safely, and checking before reconnecting, gets Cobbleford back to work. That is recovery.",
          notes: {
            stage: {
              erad: "The threat was removed at 11:00. This puts the files back, which is the next stage.",
              prep: "The restore was tested last spring; doing it for real on Thursday is getting back to work.",
            },
          },
        },
        {
          id: "review",
          label: "Next Tuesday: a blameless review of what happened, and what changes",
          short: "next Tuesday's review",
          sheet: "Next Tue: blameless review",
          accept: { stage: ["learn"] },
          why: "Turning the incident into changes, without blame, is lessons learned, and it feeds the next round of preparation.",
          notes: {
            stage: {
              prep: "It will feed the next round of preparation, but the review itself is learning from this incident.",
              recover: "Cobbleford was back to work on Thursday. This is looking back at it.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Ask of each action: was it done before anything happened, to spot it, to stop it spreading, to remove it, to get back to work, or to learn from it?",
        hint: "Two of the actions are containment. Every other stage has exactly one.",
        why: "Response is a lifecycle: preparation, identification, containment, eradication, recovery and lessons learned, which feed back into preparation.",
        answer: [
          "Last spring's work: preparation",
          "Wed 09:10 alert confirmed: identification",
          "Wed 09:14 laptop isolated: containment",
          "Wed 09:20 account blocked: containment",
          "Thu 11:00 scheduled task removed: eradication",
          "Thu 18:00 file server restored: recovery",
          "Next Tuesday's review: lessons learned",
        ],
      },
    },
    {
      id: "contain",
      kind: "rate",
      title: "Weigh the containment",
      minutes: 7,
      summary: "At 09:12 four ways to contain it were on the table. Rate what each does: how much it stops the spread, how much of Cobbleford's own work it halts, and how much evidence it loses.",
      words: {
        label: "What each option does \u00b7 low, medium or high",
        rowHead: "Option at 09:12",
        dominant: "What this option does most should be High.",
        flat: "If everything is High, nothing stands out. What does this option mainly do?",
        far: "Read the option again against the site notes: what does it actually touch?",
        note: "L = low, M = medium, H = high. One step either way counts as close enough, except what each option does most: that one must be High.",
      },
      rows: [
        { id: "isolate", label: "Isolate the accounts laptop with the EDR, still switched on", short: "the EDR option", why: "It cuts off the machine the renaming runs from, so the spread stops. One laptop is out of use, and its memory is kept." },
        { id: "power", label: "Switch off every computer in the office at the wall", short: "the switch-off option", why: "It stops the spread, but it also stops the orders for the 04:00 run, and every machine's memory is lost. Drastic on every count." },
        { id: "orders", label: "Shut down the order server too, in case it is next", short: "the order server option", why: "The EDR shows no sign of it on the order server, so this stops little spread. But it halts tonight's orders for the vans." },
        { id: "restart", label: "Restart the accounts laptop to stop the program", short: "the restart option", why: "It stops the program for now, but the laptop's memory, what was running and how, is gone the moment it restarts." },
      ],
      cols: [
        { id: "spread", label: "Stops the spread", short: "Spread" },
        { id: "work", label: "Halts our work", short: "Work" },
        { id: "evidence", label: "Evidence lost", short: "Evidence" },
      ],
      scale: ["Low", "Medium", "High"],
      answer: {
        isolate: { spread: 2, work: 0, evidence: 0 },
        power: { spread: 2, work: 2, evidence: 2 },
        orders: { spread: 0, work: 2, evidence: 0 },
        restart: { spread: 1, work: 0, evidence: 2 },
      },
      dominant: { isolate: ["spread"], power: ["spread", "work", "evidence"], orders: ["work"], restart: ["evidence"] },
      stuck: {
        nudge: "For each option, ask three questions: does it stop the renaming spreading, what of Cobbleford's own work does it stop, and what does it destroy that you would need later?",
        hint: "The renaming runs from the accounts laptop. The order server shows no sign of it, but takes tonight's orders. Switching a machine off or restarting it loses what is in its memory.",
        why: "The fastest containment can halt the business too. Weigh the harm of the spread against the harm of the action, and contain without needlessly destroying evidence.",
        answer: [
          "Isolate with the EDR: spread High, work Low, evidence Low",
          "Switch everything off: spread High, work High, evidence High",
          "Shut down the order server: spread Low, work High, evidence Low",
          "Restart the laptop: spread Medium, work Low, evidence High",
        ],
      },
    },
    {
      id: "evidence",
      kind: "classify",
      title: "Keep the evidence",
      minutes: 7,
      summary: "Before the IT company's engineer arrived, people suggested six things to do with the accounts laptop. For each, say whether it keeps the evidence sound, and why.",
      label: "Suggestions on Wednesday morning \u00b7 six",
      itemHead: "Suggestion",
      fields: [
        {
          id: "verdict",
          label: "Sound, and why?",
          name: "whether it keeps the evidence sound",
          miss: "Not quite. Ask: does it change what is on the laptop, lose what is in its memory, or leave a gap in who has had it?",
          options: [
            { id: "volatile", label: "Sound: it captures what would be lost first", short: "Sound: captures memory first" },
            { id: "copy", label: "Sound: the original stays untouched", short: "Sound: original untouched" },
            { id: "custody", label: "Sound: it keeps the chain of custody whole", short: "Sound: custody kept whole" },
            { id: "spoils", label: "Not sound: it changes or loses evidence", short: "Not sound: changes or loses it" },
            { id: "breaks", label: "Not sound: it breaks the chain of custody", short: "Not sound: breaks custody" },
          ],
        },
      ],
      items: [
        {
          id: "memory",
          label: "Capture the laptop's memory before anything else is done to it",
          short: "capturing the memory",
          sheet: "Capture its memory first",
          accept: { verdict: ["volatile"] },
          why: "Memory holds what was running and how, and it is lost when the laptop is switched off. It is captured first.",
          notes: {
            verdict: {
              copy: "It does not copy the disk: it captures the memory, which would be lost first.",
              custody: "A record of who handled it matters too, but this is about capturing the memory before it is lost.",
              spoils: "It changes nothing on the disk, and it saves what would otherwise be lost.",
              breaks: "It is done on the spot, with nobody taking the laptop anywhere.",
            },
          },
        },
        {
          id: "image",
          label: "Make an exact copy of the laptop's disk, and investigate the copy",
          short: "the disk copy",
          sheet: "Investigate an exact copy",
          accept: { verdict: ["copy"] },
          why: "An exact copy, a forensic image, lets the investigation work freely while the original stays as it was.",
          notes: {
            verdict: {
              volatile: "The disk keeps its contents when switched off. What is captured first is the memory.",
              custody: "Its record matters too, but the point here is that the original is never touched.",
              spoils: "Working on the copy changes nothing on the original. That is the point of it.",
              breaks: "Nothing leaves anyone's hands. The original simply stays untouched.",
            },
          },
        },
        {
          id: "log",
          label: "Write down who takes the laptop, when, and where it is locked away, and sign it over at each hand-off",
          short: "the hand-off record",
          sheet: "Record every hand-off",
          accept: { verdict: ["custody"] },
          why: "An unbroken record of who handled it, when and how proves nothing was tampered with. That is the chain of custody.",
          notes: {
            verdict: {
              volatile: "It captures nothing from the laptop: it records who has had it.",
              copy: "It makes no copy: it records who has had it, and when.",
              spoils: "Writing things down changes nothing on the laptop.",
              breaks: "It is the chain of custody itself, kept whole at every hand-off.",
            },
          },
        },
        {
          id: "open",
          label: "Open files on the laptop to see which ones are locked",
          short: "opening its files",
          sheet: "Open files to see what is locked",
          accept: { verdict: ["spoils"] },
          why: "Every file opened on the live laptop changes its timestamps and can overwrite traces. Look at the copy instead.",
          notes: {
            verdict: {
              volatile: "Opening files captures nothing. It changes timestamps on the original.",
              copy: "It works on the original, not a copy, so it changes the evidence.",
              custody: "Nobody took the laptop anywhere. The trouble is that using it changes it.",
              breaks: "The laptop stays put. The trouble is that using it changes what is on it.",
            },
          },
        },
        {
          id: "restart",
          label: "Restart the laptop to clear the program out",
          short: "restarting it",
          sheet: "Restart it to clear the program",
          accept: { verdict: ["spoils"] },
          why: "A restart loses the memory: what was running and how. It is gone for good, before anyone has captured it.",
          notes: {
            verdict: {
              volatile: "It does the opposite: a restart loses the memory before it can be captured.",
              copy: "No copy is made, and the memory on the original is lost.",
              custody: "Nobody took the laptop anywhere. The trouble is what a restart destroys.",
              breaks: "The laptop stays put. The trouble is that the restart loses its memory.",
            },
          },
        },
        {
          id: "home",
          label: "A member of staff who is good with computers takes it home overnight, and brings it back on Thursday",
          short: "taking it home",
          sheet: "Taken home overnight",
          accept: { verdict: ["breaks"] },
          why: "A night with no record of who had it, or what was done, leaves a gap. Genuine evidence can become worthless in a formal process.",
          notes: {
            verdict: {
              volatile: "It captures nothing. It leaves a night with no record of who had the laptop.",
              copy: "Nothing says a copy was made. A night unrecorded leaves a gap in who had it.",
              custody: "Nobody signs it over or records what was done overnight. That is the gap.",
              spoils: "It may change things too, but the clearest problem is a night with no record of who had it.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each suggestion ask: does it change the laptop, lose what is in its memory, or leave a gap in who has had it? If none of those, which way does it protect the evidence?",
        hint: "Three suggestions are sound, each for a different reason. Two change or lose evidence, and one leaves a night with no record.",
        why: "Preserve the original and work on a copy, capture what is volatile first, and keep an unbroken record of who handled it. Restraint and documentation protect the case.",
        answer: [
          "Capture its memory first: sound, it captures what would be lost first",
          "Investigate an exact copy: sound, the original stays untouched",
          "Record every hand-off: sound, it keeps the chain of custody whole",
          "Open files to see what is locked: not sound, it changes the evidence",
          "Restart it: not sound, it loses the memory",
          "Taken home overnight: not sound, it breaks the chain of custody",
        ],
      },
    },
    {
      id: "timeline",
      kind: "chain",
      title: "Rebuild the timeline",
      minutes: 8,
      summary: "Five pieces of evidence from three sources, with the times each source recorded. Put them in the order they really happened, then say what the timeline shows was the root cause.",
      orderLabel: "What really happened \u00b7 earliest at the top",
      steps: [
        { id: "email", label: "Email log, Mon 15:40: a \"delivery note\" attachment reaches the accounts manager" },
        { id: "tool", label: "EDR, Mon 15:47: on the accounts laptop, the attachment starts a remote-access tool" },
        { id: "copy", label: "File server, Mon 15:05 by its clock: the accounts manager's account copies the payroll folder" },
        { id: "task", label: "EDR, Tue 02:13: a scheduled task is set on the laptop to start a program at 09:00 each day" },
        { id: "run", label: "EDR, Wed 09:10: the program starts renaming files" },
      ],
      start: ["copy", "email", "run", "tool", "task"],
      pick: {
        question: "Using the order above: what does the timeline show was the root cause, the thing to fix so it cannot happen the same way again?",
        noun: "root cause",
        cue: "pick the root cause",
        wrongLine: "is not the root cause",
        answer: "attach",
        options: [
          { id: "person", label: "The accounts manager chose to open the attachment", reason: "Anyone could open a convincing delivery note. Blaming one person fixes nothing: the next person opens the next one." },
          { id: "task", label: "A scheduled task was set on Tuesday night", reason: "That is how the attacker kept a way back in, after they were already in. It is not how they got in." },
          { id: "attach", label: "An outside attachment could start a program", reason: "Right. Every later step follows from it. Stop attachments from outside starting programs, and this way in is closed." },
          { id: "clock", label: "The file server's clock ran an hour slow", reason: "That made the timeline harder to build, and it should be fixed. But it let nothing in." },
        ],
      },
      stuck: {
        nudge: "Two of the sources keep good time. Check the site notes about the third before you trust its time.",
        hint: "The file server's clock runs 60 minutes slow, so its 15:05 was really 16:05: after the tool started at 15:47. For the question, find the step every other one depends on.",
        why: "A timeline links fragments by timestamp and logic, so synchronised clocks matter. How they got in is the root cause to fix; how far they got is the scope.",
        answer: [
          "Email log, Mon 15:40: the attachment arrives",
          "EDR, Mon 15:47: it starts a remote-access tool",
          "File server, really Mon 16:05: the payroll folder is copied",
          "EDR, Tue 02:13: a scheduled task is set",
          "EDR, Wed 09:10: the program starts renaming files",
          "The root cause: an outside attachment could start a program",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the operations director",
      minutes: 6,
      summary: "Your answers become a one-page incident report. You write the two-sentence opening in plain English, without blame, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your incident report for the operations director: what happened, in plain English, and the main change. Keep it blameless: say what happened, not who to blame.",
      placeholder: "On Monday afternoon...",
      minWords: 20,
      mention: {
        anyOf: ["attachment", "email", "delivery note", "laptop", "ransomware", "payroll", "file server", "files", "backup", "isolat", "renam", "remote-access", "scheduled task", "cobbleford", "accounts"],
        hint: "name what happened in Cobbleford's own terms: such as the attachment, the accounts laptop or the payroll folder",
      },
      model: "On Monday afternoon an attachment in a fake delivery-note email started a remote-access tool on the accounts laptop, the payroll folder was copied that day, and on Wednesday at 09:10 ransomware began locking files. We stopped the spread within minutes by isolating the laptop and restored the files from Sunday's offline copy; the main change is to stop attachments from outside starting programs on our computers.",
      checks: [
        { id: "top", label: "Names the way in: the attachment that could start a program", match: [/attachments?|delivery note|\bfiles?\b[^.]{0,15}\b(in|on|with|from)\b[^.]{0,30}\be ?mail\b|\be ?mail\b[^.]{0,40}\b(attached|file)\b/] },
        { id: "scope", label: "Says how far it reached: the payroll folder was copied", match: [/pay ?roll|\bwages\b|salar(y|ies)|staff pay/] },
        { id: "change", label: "Says the main change", match: [/\b(stop|stopping|block|blocking|prevent\w*|no longer|(not|never|cannot|can't|won't|unable to) (be )?(able to )?(be )?(start|run|open|launch|allowed?|let)|ban|banning|hold)\b[^.]*\b(attachments?|programs?|e ?mailed files?|macros?|from outside)\b|\b(attachments?|programs?|e ?mailed files?|outside files?|from outside)\b[^.]*\b(no longer|(not|never|cannot|can't|won't|unable to) (be )?(able to )?(be )?(start|run|open|launch|allowed?|let)|(be|are|get) (blocked|stopped|held|banned))\b/] },
      ],
      stuck: {
        nudge: "Write it for someone who was not in the office on Wednesday. How did it start, how far did it reach, and what changes?",
        hint: "Lead with the way in: the attachment on Monday. Say the payroll folder was copied, how it was stopped and restored, and the main change, without naming anyone as at fault.",
        why: "An incident report is clear, factual and honest: what happened, how far it reached, and what changes. It stays blameless, so people tell the truth next time.",
        answer: [
          "On Monday afternoon an attachment in a fake delivery-note email started a remote-access tool on the accounts laptop, the payroll folder was copied that day, and on Wednesday at 09:10 ransomware began locking files.",
          "We stopped the spread within minutes by isolating the laptop and restored the files from Sunday's offline copy; the main change is to stop attachments from outside starting programs on our computers.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m16t1", title: "The incident-response lifecycle" },
      question: "Why could the file server be restored by Thursday evening?",
      options: [
        { id: "a", label: "Ransomware never reaches the copies kept as backups", reason: "It can reach a backup it can get to, such as a drive left connected. The offline copy was out of its reach, and the restore had been practised." },
        { id: "b", label: "A restore from the offline copy was tested last spring", reason: "Right. Preparation makes the rest possible: the backup existed, was out of reach, and the restore had already been practised." },
        { id: "c", label: "The EDR puts every renamed file back by itself afterwards", reason: "The EDR spotted and isolated it. Getting the files back came from the offline copy." },
        { id: "d", label: "The attacker left the shared folders alone", reason: "The program renamed files in the shared accounts folder too. That is why the file server was restored." },
      ],
      answer: "b",
    },
    {
      id: "q2",
      topic: { id: "m16t2", title: "Containment vs eradication" },
      question: "The laptop was isolated at 09:14 and the spread stopped. Why was the job not finished then?",
      options: [
        { id: "a", label: "Isolation through the EDR only lasts an hour", reason: "Nothing says that. Isolation held; it just removes nothing." },
        { id: "b", label: "The laptop had to be switched off to finish it", reason: "Switching it off would have lost its memory, and removed nothing. Finishing meant removing what the attacker left." },
        { id: "c", label: "Every incident must wait a day before eradication", reason: "There is no fixed wait. Eradication comes once the threat is understood, which here took until Thursday." },
        { id: "d", label: "The scheduled task they left could start it again", reason: "Right. Containment stops the spread now; eradication removes every foothold, or the attacker resumes." },
      ],
      answer: "d",
    },
    {
      id: "q3",
      topic: { id: "m16t3", title: "Evidence & chain of custody" },
      question: "Why was the laptop's memory captured before anything else?",
      options: [
        { id: "a", label: "It is lost for good the moment the laptop goes off", reason: "Right. Volatile evidence is captured first, before it is lost, which is also why the laptop was left switched on." },
        { id: "b", label: "Memory is the only evidence a court will accept", reason: "The disk copy and the hand-off record count too. Memory goes first because it is the first to be lost." },
        { id: "c", label: "Capturing it removes the ransomware from the laptop", reason: "Capturing changes nothing on the laptop and removes nothing. It saves what would be lost." },
        { id: "d", label: "The disk cannot be copied until the memory is", reason: "Nothing stops the disk being copied. The order follows what is lost first." },
      ],
      answer: "a",
    },
    {
      id: "q4",
      topic: { id: "m16t4", title: "Building an incident timeline" },
      question: "The file server's entry said 15:05. Why did it belong after the 15:47 entry?",
      options: [
        { id: "a", label: "File server entries always go last in a timeline", reason: "Order comes from when things happened, not which source said so. Here the source's clock was wrong." },
        { id: "b", label: "Entries from email always come before the others", reason: "Sources do not have a fixed order. The file server's clock ran slow, so its time needed correcting." },
        { id: "c", label: "Its clock ran an hour slow: it really happened at 16:05", reason: "Right. Clocks that match across systems make a timeline possible. One slow clock can put a step in the wrong place." },
        { id: "d", label: "The attacker changed the time on that entry", reason: "Nothing shows that. The site notes say its clock was never set to match the others." },
      ],
      answer: "c",
    },
    {
      id: "q5",
      topic: { id: "m16t5", title: "Tabletops & the incident report" },
      question: "Why does the report say an attachment could start a program, and not who opened it?",
      options: [
        { id: "a", label: "Naming staff in a report is against the law", reason: "No law forbids it. Reports stay blameless because blame makes people hide the truth." },
        { id: "b", label: "Blame hides mistakes; the fix lies in the system", reason: "Right. A blameless review gets the truth told, and the change, stopping attachments starting programs, protects everyone." },
        { id: "c", label: "The accounts manager has already been warned", reason: "Nothing says that, and a warning to one person would not close the way in." },
        { id: "d", label: "Nobody knows which member of staff it was who opened it", reason: "The evidence shows it reached the accounts manager. The report leaves out blame, not facts." },
      ],
      answer: "b",
    },
  ],
  deliverable: {
    title: "Cobbleford Dairy: when the alarm went",
    subtitle: "For the operations director \u00b7 practice exercise \u00b7 Cyber Pro Module 16 Extension",
    fileName: "cobbleford-incident-report",
    heading: "A one-page incident report, written by you",
    tables: [{ from: "stages", heading: "The response, stage by stage" }],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same way in as the model answer: the attachment that could start a program.",
      missed: "The model answer leads with the way in, Monday's attachment that could start a program, which every later step depended on: compare your opening with it.",
    },
    notes: [
      "The spread was stopped within minutes because the laptop was isolated and left on, so its memory was kept.",
      "The payroll folder was copied on Monday: that is part of how far this reached.",
      "Last spring's tested restore is why the files were back by Thursday evening.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module16Extension;
