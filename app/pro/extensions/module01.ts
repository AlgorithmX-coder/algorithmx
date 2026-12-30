import type { ExtensionManifest } from "./types";

/* Module 1 Extension: "Your first risk assessment" (owner approved sample,
 * 2026-12-26). Nothing new is taught: all five Module 1 topics (the CIA
 * triad; threat, vulnerability and risk; preventive, detective and corrective
 * controls; defence in depth and least privilege; the attacker's and the
 * defender's mindset) are used at once on one realistic piece of analyst
 * work. Northgate Dental is made up. The learner assesses on paper and in the
 * browser; nothing is tested or attacked. */

const module01Extension: ExtensionManifest = {
  module: 1,
  unit: "module-01-ext",
  title: "Your first risk assessment",
  rowTitle: "Extension: your first risk assessment",
  rowSummary: "Put all five topics to work on one real-feeling job: a one-page risk summary for a small dental practice. Harder than the labs, and yours to keep.",
  minutes: 50,
  intro: "Module 1 gave you the language: the CIA triad, threat, vulnerability and risk, the three kinds of control, defence in depth and the attacker's eye. Here you use all of it at once, on a small business that needs a straight answer it can act on.",
  brief: {
    from: "From the practice manager",
    initials: "PM",
    quote: "\"Our insurer wants to see that we have thought about cyber risk. I don't need jargon. Can you give me one page: what could go wrong, how bad it would be, and what we should do first?\"",
    note: "Northgate Dental is a made-up practice of eight staff, built for this exercise. Everything happens on paper and in your browser: you assess, you do not test anything.",
  },
  notes: {
    file: "site-notes.txt \u00b7 your visit",
    place: "Northgate Dental",
    items: [
      { lead: "Patient records", text: "live in a cloud system. All staff share one login, \"reception\". No MFA." },
      { lead: "Online booking", text: ": if it goes down, the phones are swamped within an hour." },
      { lead: "Backups", text: "run nightly to a USB drive that stays plugged into the server." },
      { lead: "X-ray PC", text: "runs an operating system that no longer gets security updates. The imaging software will not run on anything newer." },
      { lead: "Waiting-room Wi-Fi", text: "password is on a sign at reception. It is the same network as the practice PCs." },
      { lead: "Email", text: ": lots of \"invoice\" emails from suppliers. Nobody has had any training." },
    ],
  },
  tasks: [
    {
      id: "rate",
      kind: "rate",
      title: "Rate what matters",
      minutes: 8,
      summary: "For four assets, rate the damage if confidentiality, integrity or availability were lost: high, medium or low.",
      rows: [
        { id: "records", label: "Patient records", detail: "the cloud records system", why: "Health records are some of the most private data there is, so confidentiality comes first. A wrong entry matters too, and the practice can limp along on paper for a day." },
        { id: "booking", label: "Online booking", detail: "the website patients book on", why: "Booking only matters if it is up: the site notes say the phones are swamped within an hour. The data in it is names and times, so confidentiality is low." },
        { id: "xray", label: "X-ray images", detail: "on the imaging PC", why: "An X-ray is only useful if it is accurate. A swapped or altered image could lead to the wrong treatment, so integrity comes first." },
        { id: "backup", label: "Nightly backup", detail: "the USB drive on the server", why: "A backup exists so the practice can get back to work: availability. It is also a full copy of every record, so losing it to a thief is just as serious." },
      ],
      cols: [
        { id: "c", label: "Confidentiality", short: "C" },
        { id: "i", label: "Integrity", short: "I" },
        { id: "a", label: "Availability", short: "A" },
      ],
      scale: ["Low", "Medium", "High"],
      answer: {
        records: { c: 2, i: 1, a: 1 },
        booking: { c: 0, i: 1, a: 2 },
        xray: { c: 1, i: 2, a: 1 },
        backup: { c: 2, i: 1, a: 2 },
      },
      dominant: { records: ["c"], booking: ["a"], xray: ["i"], backup: ["a"] },
      stuck: {
        nudge: "Ask one question per asset: if this went wrong today, what would hurt the practice most? People seeing it, it being wrong, or it not being there?",
        hint: "Records are private health data, so think about who might see them. Booking only matters if it is up. An X-ray is only useful if it is accurate. A backup is there so the practice can carry on.",
        why: "Each asset has one pillar that matters most: privacy for records, uptime for booking, accuracy for X-rays, and getting back to work for the backup. One step either side of the others is close enough.",
        answer: [
          "Patient records: C High, I Medium, A Medium",
          "Online booking: C Low, I Medium, A High",
          "X-ray images: C Medium, I High, A Medium",
          "Nightly backup: C High, I Medium, A High",
        ],
      },
    },
    {
      id: "register",
      kind: "register",
      title: "Build the risk register",
      minutes: 12,
      summary: "Write four risks as threat + weakness + asset, then place each one on the grid by how likely it is and how much it would hurt. Your top-right risk becomes the first thing the practice fixes.",
      slots: [
        {
          id: "weakness",
          label: "Weakness it uses",
          options: [
            { id: "shared", label: "All staff share one login, with no MFA", phrase: "the shared login with no MFA" },
            { id: "usb", label: "The backup drive stays plugged into the server", phrase: "the backup drive left plugged in" },
            { id: "wifi", label: "Guest Wi-Fi is the same network as the practice PCs", phrase: "the guest Wi-Fi on the practice network" },
            { id: "oldos", label: "The X-ray PC no longer gets security updates", phrase: "the out-of-support X-ray PC" },
            { id: "training", label: "Nobody has had any security training", phrase: "staff with no training" },
          ],
        },
        {
          id: "asset",
          label: "Asset it reaches",
          options: [
            { id: "records", label: "Patient records", phrase: "every patient record" },
            { id: "backups", label: "The server and its backups", phrase: "the server and its backup" },
            { id: "pcs", label: "The practice PCs", phrase: "the practice PCs" },
            { id: "images", label: "The X-ray PC and its images", phrase: "the X-ray images" },
            { id: "booking", label: "The online booking site", phrase: "the booking site" },
          ],
        },
      ],
      sentence: "{lead} exploits {weakness} to reach {asset}.",
      items: [
        { id: "r1", code: "R1", lead: "A phishing email", accept: { weakness: ["shared", "training"], asset: ["records"] }, place: { x: 2, y: 2 }, top: true, why: "Likely: it needs one email and one tired click, and the practice gets lots of invoice emails. High: the one shared login opens every record. This is the top risk." },
        { id: "r2", code: "R2", lead: "Ransomware", accept: { weakness: ["usb"], asset: ["backups"] }, place: { x: 1, y: 2 }, why: "Possible: it usually arrives the same way as phishing. High: with the backup plugged in, ransomware locks the server and the backup together, so there is nothing to restore." },
        { id: "r3", code: "R3", lead: "A guest in the waiting room", accept: { weakness: ["wifi"], asset: ["pcs"] }, place: { x: 1, y: 1 }, why: "Possible: the password is on show, but someone has to want to try. Medium: it reaches the practice PCs, while the records sit in the cloud behind a login." },
        { id: "r4", code: "R4", lead: "An attacker with a known flaw", accept: { weakness: ["oldos"], asset: ["images"] }, place: { x: 1, y: 1 }, why: "Possible: old flaws are well known, but the PC has to be reachable first. Medium: it holds the images, not the whole practice." },
      ],
      grid: { x: ["Unlikely", "Possible", "Likely"], y: ["Low", "Medium", "High"], xAxis: "how likely it is", yAxis: "how much it would hurt" },
      stuck: {
        nudge: "Go back to the site notes. Which weakness would an attacker reach first, with the least effort, and from anywhere? That one is likely. Then ask what it reaches.",
        hint: "Phishing needs only an email and one click, and the shared login opens every patient record: likely and high. Ransomware is possible and high because the backup is plugged in. The Wi-Fi and X-ray risks are real but reach less.",
        why: "Likelihood is how easy the weakness is to reach; impact is what it reaches. The shared login with no MFA is both easy to reach and opens everything.",
        answer: [
          "R1 phishing: shared login with no MFA, patient records. Likely, High",
          "R2 ransomware: backup drive left plugged in, server and backup. Possible, High",
          "R3 guest: guest Wi-Fi on the practice network, practice PCs. Possible, Medium",
          "R4 known flaw: out-of-support X-ray PC, X-ray images. Possible, Medium",
        ],
      },
    },
    {
      id: "treat",
      kind: "treat",
      title: "Treat each risk",
      minutes: 10,
      summary: "Pick reduce, transfer, avoid or accept for each, then choose controls and tag them preventive, detective or corrective. The check: your top two risks each need more than one layer.",
      from: "register",
      /* The two highest risks on the learner's own grid in task 2 need two layers each. */
      top: { count: 2, layers: 2 },
      treatments: [
        { id: "reduce", label: "Reduce", note: "Reduce means making the risk smaller with controls." },
        { id: "transfer", label: "Transfer", note: "Transfer moves the cost to someone else, such as an insurer. It pays out afterwards; it does not stop anything happening." },
        { id: "avoid", label: "Avoid", note: "Avoid means stopping the activity altogether. The practice cannot stop using this." },
        { id: "accept", label: "Accept", note: "Accept means living with it and doing nothing more. This one can be made smaller cheaply, so accepting it wastes the chance." },
      ],
      items: [
        {
          id: "r1",
          accept: ["reduce"],
          minLayers: 1,
          controls: [
            { id: "named", label: "Give every member of staff their own named login, with MFA", kind: "preventive", fits: true, action: "Named accounts for every member of staff, with MFA" },
            { id: "train", label: "Run short phishing training for all staff", kind: "preventive", fits: true, action: "Short phishing training for all staff" },
            { id: "alert", label: "Alert the manager when the records system sees a sign-in from somewhere new", kind: "detective", fits: true, action: "Alerts on sign-ins from somewhere new" },
            { id: "insure", label: "Buy cyber insurance", kind: "corrective", fits: false, note: "Insurance is a transfer, not a fix: it pays out afterwards, it does not stop the email working." },
          ],
        },
        {
          id: "r2",
          accept: ["reduce"],
          minLayers: 1,
          controls: [
            { id: "offline", label: "Keep a second backup offline, and restore from it after an attack", kind: "corrective", fits: true, action: "Keep one backup offline or in the cloud; test a restore" },
            { id: "updates", label: "Turn on automatic updates for the server and the PCs", kind: "preventive", fits: true, action: "Automatic updates on the server and PCs" },
            { id: "filewatch", label: "Alert when lots of files change at once on the server", kind: "detective", fits: true, action: "Alerts when lots of files change at once" },
            { id: "ransom", label: "Agree to pay the ransom if it happens", kind: "corrective", fits: false, note: "Paying is not a control. Nothing promises the files come back, and it marks the practice as one that pays." },
          ],
        },
        {
          id: "r3",
          accept: ["reduce", "avoid"],
          notes: { avoid: "Avoid works here: switching the guest Wi-Fi off removes the risk altogether. Reduce is right too." },
          minLayers: 1,
          controls: [
            { id: "separate", label: "Put guest Wi-Fi on its own network, cut off from the practice PCs", kind: "preventive", fits: true, action: "Separate guest network" },
            { id: "password", label: "Change the Wi-Fi password and stop showing it at reception", kind: "preventive", fits: true, action: "New Wi-Fi password, not on show" },
            { id: "newdevice", label: "Alert when an unknown device joins the practice network", kind: "detective", fits: true, action: "Alerts when an unknown device joins" },
            { id: "promise", label: "Ask guests to promise not to misuse it", kind: "preventive", fits: false, note: "A promise stops nobody who means harm. Separate the networks instead." },
          ],
        },
        {
          id: "r4",
          accept: ["reduce"],
          notes: { accept: "Accepting means doing nothing more, and you can still make this smaller without updating it: cut the PC off from everything else." },
          minLayers: 1,
          controls: [
            { id: "isolate", label: "Take it off the internet and put it on its own network", kind: "preventive", fits: true, action: "Cannot patch, so isolate it: no internet, its own network" },
            { id: "patch", label: "Install the latest security updates on it", kind: "preventive", fits: false, note: "It no longer gets updates, and the imaging software will not run on anything newer. That is why it has to be isolated instead." },
            { id: "copy", label: "Keep a copy of its images on the backup, so they can be restored", kind: "corrective", fits: true, action: "Copy its images to the backup" },
            { id: "log", label: "Log every sign-in to it and review the log each week", kind: "detective", fits: true, action: "Log and review sign-ins weekly" },
          ],
        },
      ],
      stuck: {
        nudge: "For each risk, ask: can the practice make it smaller? If yes, that is reduce. Then pick controls that make it smaller, and say whether each one stops it, spots it or fixes things afterwards.",
        hint: "Insurance and paying a ransom do not make a risk smaller. The X-ray PC cannot be updated, so the answer is to cut it off. Your top two risks need two controls each: one layer will fail one day.",
        why: "Reduce fits all four because each can be made smaller cheaply. Defence in depth means more than one control on the risks that matter most, and least privilege is why named logins replace the shared one.",
        answer: [
          "R1: Reduce. Named logins with MFA (preventive) and phishing training (preventive), or sign-in alerts (detective)",
          "R2: Reduce. Offline backup (corrective); if it is in your top two, add automatic updates (preventive) or file-change alerts (detective)",
          "R3: Reduce or avoid. Separate guest network (preventive); if it is in your top two, add a new Wi-Fi password not on show (preventive)",
          "R4: Reduce. Isolate the PC (preventive), as it cannot be updated; if it is in your top two, add a copy of its images on the backup (corrective)",
        ],
      },
    },
    {
      id: "chain",
      kind: "chain",
      title: "Think like the attacker",
      minutes: 7,
      summary: "Put the easiest attack path in order, step by step. Then switch sides: which single control breaks that chain for certain?",
      steps: [
        { id: "email", label: "Send a convincing \"invoice\" email to reception" },
        { id: "steal", label: "Someone types the shared login into a fake sign-in page" },
        { id: "signin", label: "Sign in to the records system from anywhere, with no second check" },
        { id: "copy", label: "Copy every patient record" },
      ],
      start: ["signin", "copy", "email", "steal"],
      pick: {
        question: "Switch sides. Which single control breaks this chain for certain, at the earliest step it can?",
        answer: "mfa",
        options: [
          { id: "training", label: "Phishing training for all staff", reason: "It helps, and it is worth doing, but one tired click on a busy morning is enough. It cannot break the chain for certain." },
          { id: "mfa", label: "Named accounts with MFA", reason: "Right. A stolen password alone no longer opens the records, so the chain stops at the sign-in, every time. Named accounts also show exactly who signed in." },
          { id: "backup", label: "A nightly backup kept offline", reason: "Backups bring data back after it is lost. Here the records are copied, not lost, so the backup does not stop anything." },
          { id: "insurance", label: "Cyber insurance", reason: "Insurance pays out afterwards. Every step of the attack still works." },
        ],
      },
      stuck: {
        nudge: "Start where the attacker starts: outside, with nothing but an email address.",
        hint: "The email comes first, then the stolen password, then the sign-in, then the copying. For the control, ask which one still works on the day someone does click.",
        why: "Training lowers the odds, but one click is enough. MFA means a stolen password alone does not open the records.",
        answer: [
          "Send a convincing invoice email",
          "Someone types the shared login into a fake page",
          "Sign in from anywhere, with no second check",
          "Copy every patient record",
          "The breaker: named accounts with MFA",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the manager",
      minutes: 8,
      summary: "Your answers become a one-page summary. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your summary for the practice manager: the biggest risk in plain English, and what to do first.",
      placeholder: "The biggest risk is...",
      minWords: 20,
      mention: {
        anyOf: ["login", "log in", "logon", "password", "account", "sign-in", "sign in", "mfa", "multi-factor", "two-factor", "2fa", "patient", "record", "booking", "backup", "back up", "back-up", "ransomware", "phishing", "email", "e-mail", "x-ray", "xray", "wi-fi", "wifi", "server", "insurer", "insurance"],
        hint: "name the risk you mean, in the practice's own terms: what it puts at risk, such as the patient records, the booking site or the backup",
      },
      model: "The biggest risk is one shared login to patient records with no second check: one convincing email could expose every record. Fix that this month by giving everyone their own login with MFA, then make sure ransomware cannot reach your backups.",
      checks: [
        { id: "top", label: "Names the shared login as the biggest risk", match: [/\b(shared?|sharing|same|single|everyone|everybody|one)\b[^.]{0,30}\b(log ?ins?|log ?on|passwords?|accounts?|sign ?ins?|log in)\b|\b(log ?ins?|log ?on|passwords?|accounts?|sign ?ins?|log in)\b[^.]{0,60}\b(shared?|same|everyone|everybody)\b/] },
        { id: "first", label: "Says what to do first", match: [/\b(mfa|2fa|multi ?factor|two (step|factor)|second (check|step|factor)|(their|his|her|its|your|an?) own (log ?in|log in|account|password|sign ?in|user ?name)|(separate|named|individual|personal) (log ?in|account|password|sign ?in)s?|codes? (from|on|sent to) (their|a|the) phones?|app code)\b/] },
        { id: "next", label: "Mentions the backup or ransomware as the next step", match: [/\bback(ed|ing)? ?ups?\b|ransomware|\b(spare|second|offline) cop(y|ies)\b/] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard the word vulnerability. What would worry them, and what would they do on Monday?",
        hint: "Lead with R1, the shared login with no MFA, and what it could expose. Then say what to do first, and what comes straight after.",
        why: "A manager reads the first two sentences and decides. The top risk and the first action must be in them, in plain words.",
        answer: [
          "The biggest risk is one shared login to patient records with no second check: one convincing email could expose every record.",
          "Fix that this month by giving everyone their own login with MFA, then make sure ransomware cannot reach your backups.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m1t1", title: "The CIA triad: what security is protecting" },
      question: "In task 1 you rated the X-ray images highest for integrity. Why is that the right call?",
      options: [
        { id: "a", label: "X-ray images are not private, so confidentiality does not matter", reason: "They are private health data. Confidentiality still matters here; it is just not what would hurt most." },
        { id: "b", label: "The imaging PC is old and no longer gets updates", reason: "That is a weakness, not an impact. The rating asks which loss would hurt the practice most." },
        { id: "c", label: "An X-ray is only useful if it is accurate: an altered image could lead to the wrong treatment", reason: "Right. A wrong image is worse than a late one, because someone might act on it." },
        { id: "d", label: "Integrity always comes first for medical data", reason: "Not always: for the patient records, confidentiality came first. Each asset has its own most important pillar." },
      ],
      answer: "c",
    },
    {
      id: "q2",
      topic: { id: "m1t2", title: "Threat, vulnerability, and risk" },
      question: "Why did the phishing risk belong in the top-right square, ahead of ransomware?",
      options: [
        { id: "a", label: "The shared login with no MFA is easy to reach from anywhere and opens every patient record", reason: "Right. The weakness makes it likely and the asset makes it high impact: that is what puts a risk top right." },
        { id: "b", label: "Phishing is the threat people talk about most", reason: "How often a threat is in the news is not how likely it is here. The weakness it uses decides that." },
        { id: "c", label: "Ransomware cannot reach a small dental practice", reason: "It can. It sits just as high on impact, but one step less likely because it needs the backup drive to be reachable." },
        { id: "d", label: "Email is the top risk in every business", reason: "Every business is different. Here it is the shared login with no MFA that makes the email so dangerous." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "m1t3", title: "The kinds of defence: preventive, detective, corrective" },
      question: "In task 3 the offline backup was tagged corrective. Why corrective?",
      options: [
        { id: "a", label: "It spots the ransomware while the attack is happening", reason: "Spotting an attack is detective, like the alert when lots of files change at once." },
        { id: "b", label: "It does not stop the attack; it puts things right afterwards by getting the files back", reason: "Right. Corrective controls limit the damage once something has happened, and a clean copy does exactly that." },
        { id: "c", label: "It stops ransomware from reaching the server", reason: "That would be preventive, like automatic updates. A backup cannot stop an attack getting in." },
        { id: "d", label: "Corrective controls are the strongest kind", reason: "No kind is strongest on its own. That is why the top risks needed more than one layer." },
      ],
      answer: "b",
    },
    {
      id: "q4",
      topic: { id: "m1t4", title: "Defence in depth and least privilege" },
      question: "Why did task 3 ask for more than one control on each of your top two risks?",
      options: [
        { id: "a", label: "Two controls cost less than one", reason: "More layers usually cost more. They are chosen because a single layer will fail one day." },
        { id: "b", label: "Insurers ask for exactly two controls per risk", reason: "There is no magic number. The point is never relying on one control for the risks that matter most." },
        { id: "c", label: "Two controls turn a high risk into no risk at all", reason: "Layers make a risk smaller, but nothing makes it zero. What they give you is something still standing when one fails." },
        { id: "d", label: "Any single control fails one day, and a different second layer is still there when it does", reason: "Right. That is defence in depth: staff fall for a clever email, so MFA is there behind the training." },
      ],
      answer: "d",
    },
    {
      id: "q5",
      topic: { id: "m1t5", title: "Thinking like a defender, and an attacker" },
      question: "Thinking as the attacker in task 4, why do named accounts with MFA break the chain more surely than phishing training?",
      options: [
        { id: "a", label: "Phishing training does not work at all", reason: "Training helps, and it was a good second layer. It just cannot promise that nobody is ever fooled." },
        { id: "b", label: "MFA stops the invoice email from arriving", reason: "The email still arrives. MFA changes what a stolen password can do once someone has typed it in." },
        { id: "c", label: "Even if someone is fooled, a stolen password alone no longer gets the attacker in", reason: "Right. The attacker's plan depends on one password being enough. Take that away and the chain stops at the sign-in." },
        { id: "d", label: "Named accounts are cheaper than training", reason: "Cost was not the question. The question was which control stops the attack for certain." },
      ],
      answer: "c",
    },
  ],
  deliverable: {
    title: "Northgate Dental: top cyber risks",
    subtitle: "For the practice manager \u00b7 practice exercise \u00b7 Cyber Pro Module 1 Extension",
    fileName: "northgate-dental-risk-summary",
    register: "register",
    treat: "treat",
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same top risk as the model answer.",
      missed: "The model answer leads with the shared login: compare your opening with it.",
    },
    notes: [
      "Insurance is a transfer, not a fix: it pays out afterwards, it does not stop anything.",
      "The X-ray PC cannot be updated, so it is cut off from everything else instead.",
      "Named logins replace the shared one: each person gets only what their job needs.",
    ],
  },
  doneLine: "It is the first piece of evidence for the portfolio you assemble in Module 21.",
};

export default module01Extension;
