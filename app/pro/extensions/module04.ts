import type { ExtensionManifest } from "./types";

/* Module 4 Extension: "Which lock for which job". Nothing new is taught: all
 * five Module 4 topics (why we encrypt and its limits; symmetric and
 * asymmetric keys; hashing versus encryption; HTTPS, TLS and certificates;
 * digital signatures and the signing key) are used at once on one small
 * software studio. Quayside Apps is made up, and so is everyone in it. The
 * learner reads the evidence on paper; nothing is encrypted or tested.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - A large customer is about to put the studio's app on all its staff
 *   phones, and wants to know how the studio uses encryption first.
 * - Shop: customer passwords are encrypted with AES; the key sits in a file
 *   on the same server.
 * - Laptops: three leave the office. Ravi's and Kim's have disk encryption on;
 *   Jo's did not.
 * - Customer list to the delivery company: a zip file with a password, and the
 *   password in the same email. The delivery company publishes a public key
 *   for customers to send files with.
 * - App updates: signed with the studio's private key, kept in a file on the
 *   shared build PC with no password on it. Customers' phones check the
 *   signature on every update before installing it.
 * - Website and shop: HTTPS, with a certificate from a public certificate
 *   authority.
 * - Last month: Kim left her laptop on a train (never found, disk encryption
 *   on). Jo's laptop was stolen from her car (customer list on it, not
 *   encrypted). Ravi typed his email password into a fake sign-in page with a
 *   padlock; someone read his inbox for a day; his email asks for nothing but
 *   the password. Ransomware scrambled the shared drive; the newest copy of
 *   it anywhere else was eight months old. */

const module04Extension: ExtensionManifest = {
  module: 4,
  unit: "module-04-ext",
  title: "Which lock for which job",
  rowTitle: "Extension: which lock for which job",
  rowSummary: "Match each job at a small software studio to the right piece of cryptography, sort out what last month's incidents say about encryption, and write a one-page review. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 4 gave you the toolkit: what encryption does and does not do, shared keys and key pairs, hashing, HTTPS and certificates, and signatures. Here you use all of it on one small software studio, where some jobs have the right lock and some do not.",
  brief: {
    from: "From the studio director",
    initials: "SD",
    quote: "\"A large customer is about to put our app on all its staff phones, and before it signs it wants to know how we use encryption. Can you give me one page: which lock fits each of our jobs, what last month taught us, and what we fix first?\"",
    note: "Quayside Apps is a made-up software studio of six people, built for this exercise. Everything happens on paper and in your browser: you read the evidence, you do not encrypt or test anything.",
  },
  notes: {
    file: "studio-notes.txt \u00b7 your visit",
    place: "Quayside Apps",
    items: [
      { lead: "Shop logins", text: ": customers' passwords are encrypted with AES. The key sits in a file on the same server." },
      { lead: "Laptops", text: ": three leave the office. Ravi's and Kim's have disk encryption switched on; Jo's did not." },
      { lead: "Customer list", text: "goes to the delivery company each week as a zip file with a password, and the password goes in the same email. The delivery company publishes a public key for customers to send files with." },
      { lead: "App updates", text: "are signed with the studio's private key, kept in a file on the shared build PC with no password on it. Customers' phones check the signature on every update before installing it." },
      { lead: "Website and shop", text: "use HTTPS, with a certificate from a public certificate authority." },
    ],
  },
  tasks: [
    {
      id: "jobs",
      kind: "classify",
      title: "Which lock for which job",
      minutes: 10,
      summary: "The studio has five jobs that need cryptography. For each, choose the right tool, then what that tool gives the job.",
      label: "Five jobs at the studio",
      itemHead: "Job",
      fields: [
        {
          id: "tool",
          label: "The right tool",
          name: "the tool",
          miss: "That tool does not fit this job. Ask: must it be read again, only checked, or proved to come from someone?",
          options: [
            { id: "sym", label: "One shared key (symmetric, like AES)", short: "Shared key (symmetric)" },
            { id: "sign", label: "A digital signature", short: "Digital signature" },
            { id: "hash", label: "A slow, salted hash", short: "Slow, salted hash" },
            { id: "asym", label: "The receiver's public key", short: "Receiver's public key" },
            { id: "tls", label: "HTTPS: TLS with a certificate", short: "HTTPS (TLS)" },
          ],
        },
        {
          id: "gives",
          label: "What it gives",
          name: "what it gives",
          miss: "That is not what this tool gives. Encryption keeps things secret, a hash only checks, a signature proves who sent it.",
          options: [
            { id: "secret", label: "Keeps it secret from anyone without the key", short: "Kept secret" },
            { id: "check", label: "A check that can never be reversed", short: "Checked, never reversed" },
            { id: "proof", label: "Proof of who sent it, and that it is unchanged", short: "Proof of sender, unchanged" },
            { id: "both", label: "Privacy, and proof the site is genuine", short: "Private, and genuine" },
          ],
        },
      ],
      items: [
        {
          id: "logins",
          label: "Storing customers' shop passwords",
          short: "the shop passwords",
          sheet: "Customers' shop passwords",
          detail: "Today: encrypted with AES, and the key sits in a file on the same server.",
          accept: { tool: ["hash"], gives: ["check"] },
          why: "The shop never needs a password back, only to check a match, so it hashes. Encryption keeps a key that undoes every password, and here the key sits beside them, as at Adobe.",
          notes: {
            tool: {
              sym: "That is what it uses today, and it is the mistake: a key that undoes every password, sitting on the same server.",
              sign: "A signature proves who sent something. The shop needs to check a password without keeping it.",
              asym: "Any encryption, with one key or a pair, can be undone by whoever holds the key. The shop only needs to check a match.",
              tls: "HTTPS protects the password on its way to the shop. This job is storing it once it arrives.",
            },
            gives: {
              secret: "Secret from anyone without the key is exactly the weakness: with the key beside them, they can all be read back. The shop only needs a check.",
              proof: "Nobody needs to prove who sent a stored password. The shop only checks a match.",
              both: "That is what HTTPS gives a connection. A stored password needs a one-way check.",
            },
          },
        },
        {
          id: "laptops",
          label: "The laptops that leave the office",
          short: "the laptops",
          sheet: "Laptops that leave the office",
          detail: "Today: Ravi's and Kim's have disk encryption switched on. Jo's did not.",
          accept: { tool: ["sym"], gives: ["secret"] },
          why: "Disk encryption uses one key, held by the laptop's owner, to keep everything on it unreadable to a finder. A lost laptop becomes a shrug instead of a breach.",
          notes: {
            tool: {
              sign: "A signature hides nothing: a finder could still read every file.",
              hash: "A hash cannot be reversed, so the owner could never open her own files again.",
              asym: "Key pairs are slow, and built for sending secrets to someone else. A disk is locked and opened by its own owner, with one fast key.",
              tls: "HTTPS protects data on its way across a network. A laptop in a bag is data at rest.",
            },
            gives: {
              check: "The owner has to read her files again, so a one-way check is no use. The job is keeping them secret from a finder.",
              proof: "Nobody needs proof of who wrote the files. The job is keeping them unreadable to a finder.",
              both: "That is what HTTPS gives a connection. A laptop's disk needs keeping secret.",
            },
          },
        },
        {
          id: "list",
          label: "Sending the customer list to the delivery company",
          short: "the customer list",
          sheet: "The weekly customer list to the delivery company",
          detail: "Today: a zip file with a password, and the password in the same email. The delivery company publishes a public key for customers to send files with.",
          accept: { tool: ["asym"], gives: ["secret"] },
          why: "The zip password is a shared key, and it travelled in the same email as the file. With the delivery company's public key, no secret has to travel at all: only their private key opens the file.",
          notes: {
            tool: {
              sym: "That is what the zip password is, and the trouble is getting it to them: it went in the same email. Their public key needs no shared secret at all.",
              sign: "A signature would prove the list came from the studio, but anyone could still read it.",
              hash: "The delivery company has to read the list, and a hash can never be read back.",
              tls: "HTTPS protects a connection to a website. This is a file sent by email to one company.",
            },
            gives: {
              check: "The delivery company must read the list, so a one-way check is no use.",
              proof: "Encrypting with their public key keeps the list secret. Proving who sent it would take a signature.",
              both: "That is what HTTPS gives a connection to a site. Here a file has to stay secret on its way.",
            },
          },
        },
        {
          id: "updates",
          label: "App updates sent to customers' phones",
          short: "the app updates",
          sheet: "App updates sent to customers' phones",
          detail: "Today: signed with the studio's private key. Customers' phones check the signature before installing.",
          accept: { tool: ["sign"], gives: ["proof"] },
          why: "An update is not secret, but a phone must know it really came from the studio and was not changed. The private key signs; anyone's phone checks with the public key.",
          notes: {
            tool: {
              sym: "Updates are not secret, and a shared key would have to sit on every phone. What the phone needs is proof of who sent it.",
              hash: "A fingerprint shows the file is unchanged, but anyone could make one for their own file. Only a signature proves who made it.",
              asym: "Encrypting would hide the update, which nobody needs. The phone needs to know who sent it.",
              tls: "HTTPS protects the download on its way. The phone still needs proof the update itself came from the studio.",
            },
            gives: {
              secret: "Nobody needs the update kept secret. The phone needs proof it is genuine and unchanged.",
              check: "The phone does check, but what it learns is who signed the update and that it is unchanged.",
              both: "Privacy is not needed here. A signature gives proof of the sender and that nothing changed.",
            },
          },
        },
        {
          id: "site",
          label: "The studio's website and shop",
          short: "the website",
          sheet: "The website and shop",
          detail: "Today: HTTPS, with a certificate from a public certificate authority.",
          accept: { tool: ["tls"], gives: ["both"] },
          why: "TLS encrypts the conversation and the certificate proves the site is the studio's, vouched for by a certificate authority browsers trust. Private, and genuine.",
          notes: {
            tool: {
              sym: "A shared key alone leaves two problems: getting it to every visitor, and proving the site is genuine. HTTPS solves both.",
              sign: "Signing proves who sent something, but keeps nothing private. Visitors need both, which is what HTTPS gives.",
              hash: "Visitors' pages have to be read, so a hash cannot carry them.",
              asym: "A key pair alone is slow and proves nothing about who owns it. HTTPS adds the certificate and a fast shared key.",
            },
            gives: {
              secret: "HTTPS does keep the conversation secret, and it also proves the site is genuine. Choose the answer that has both.",
              check: "Pages have to be read, so a one-way check does not fit. HTTPS gives privacy and proof of the site.",
              proof: "The certificate does prove the site is genuine, and the conversation is private too. Choose the answer that has both.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Take one job at a time. Must the data be read again, only checked, or proved to come from the studio? Is it at rest, on its way, or a file for one company?",
        hint: "Passwords only need checking. Laptops and the list both need keeping secret, but only one has a key that must travel to someone else. Updates need proof of who sent them. The website needs privacy and proof of who it is.",
        why: "Matching the tool to the job is the skill: encrypt what must be read again, hash what only needs checking, sign what must prove its sender, and use HTTPS where a connection needs both privacy and a genuine site.",
        answer: [
          "The shop passwords: a slow, salted hash. A check that can never be reversed",
          "The laptops: one shared key (symmetric). Keeps it secret",
          "The customer list: the receiver's public key. Keeps it secret",
          "The app updates: a digital signature. Proof of who sent it, and that it is unchanged",
          "The website: HTTPS. Privacy, and proof the site is genuine",
        ],
      },
    },
    {
      id: "month",
      kind: "classify",
      title: "What last month taught us",
      minutes: 9,
      summary: "Four things went wrong at the studio last month. For each, say whether encryption helped, then the control that fits.",
      label: "Last month \u00b7 four incidents",
      itemHead: "What happened",
      fields: [
        {
          id: "helped",
          label: "Did encryption help?",
          name: "whether encryption helped",
          miss: "Not quite. Ask whether the data was encrypted, and whether encryption could stop this kind of thing at all.",
          options: [
            { id: "off", label: "It would have, but it was not switched on", short: "Would have; not switched on" },
            { id: "cant", label: "No: encryption cannot stop this", short: "Cannot stop this" },
            { id: "yes", label: "Yes: the data stayed unreadable", short: "Yes, unreadable" },
          ],
        },
        {
          id: "control",
          label: "The control that fits",
          name: "the control that fits",
          miss: "That control would not deal with this one. Look at what actually went wrong.",
          options: [
            { id: "mfa", label: "A second factor on email", short: "Second factor on email" },
            { id: "none", label: "Nothing more: encryption did its job", short: "Nothing more" },
            { id: "backup", label: "Up-to-date backups kept offline", short: "Offline backups" },
            { id: "disk", label: "Report it, tell the customers, encrypt every laptop", short: "Report it, tell the customers, encrypt every laptop" },
          ],
        },
      ],
      items: [
        {
          id: "train",
          label: "Kim's laptop, left on a train",
          short: "Kim's laptop",
          sheet: "Kim's laptop, left on a train",
          detail: "Kim left her laptop on a train. It was never found. Disk encryption was switched on.",
          accept: { helped: ["yes"], control: ["none"] },
          why: "Whoever has the laptop holds noise without Kim's key. The same loss that would be a breach on an unencrypted laptop is a minor incident here.",
          notes: {
            helped: {
              off: "Kim's laptop is one of the two with disk encryption switched on.",
              cant: "Encryption is exactly the control for a lost device, and Kim's was on.",
            },
            control: {
              mfa: "Nobody signed in to anything. A lost laptop is about the data on its disk.",
              backup: "Nothing was scrambled or lost for good: the files stayed unreadable to the finder.",
              disk: "Kim's laptop was already encrypted and nothing on it can be read, so there is nothing to report and nobody to tell.",
            },
          },
        },
        {
          id: "car",
          label: "Jo's laptop, stolen from her car",
          short: "Jo's laptop",
          sheet: "Jo's laptop, stolen from her car",
          detail: "Jo's laptop was stolen from her car. A copy of the customer list was on it, and its disk was not encrypted.",
          accept: { helped: ["off"], control: ["disk"] },
          why: "The same loss as Kim's, with the opposite outcome: the thief can read the customer list, so it is a reportable breach. The ICO must hear within 72 hours of the studio finding out, and the customers on the list are told. One setting would have made it a shrug, so every laptop gets it.",
          notes: {
            helped: {
              cant: "Encryption is exactly the control for a stolen device. Jo's simply did not have it switched on.",
              yes: "Jo's disk was not encrypted, so the thief can read everything on it.",
            },
            control: {
              mfa: "The thief does not need to sign in to anything: an unencrypted disk can be read directly.",
              none: "The customer list on it is readable. That is a breach, not a job well done.",
              backup: "Backups bring files back. They do nothing about a thief reading the customer list.",
            },
          },
        },
        {
          id: "phish",
          label: "Ravi's password, typed into a fake page",
          short: "Ravi's password",
          sheet: "Ravi's email password, typed into a fake page",
          detail: "Ravi typed his email password into a fake sign-in page, padlock and all. Someone read his inbox for a day. His email asks for nothing but the password.",
          accept: { helped: ["cant"], control: ["mfa"] },
          why: "The padlock gave Ravi a private connection, to the attacker's site. Encryption only stops people without the key, and he handed over the password himself. A second factor would have made the password alone useless.",
          notes: {
            helped: {
              off: "The connection was encrypted: the padlock was there. Encryption cannot help when he typed the password in himself.",
              yes: "The attacker read his inbox for a day, so nothing stayed unreadable.",
            },
            control: {
              none: "Someone read his inbox for a day. Something more is needed.",
              backup: "Nothing was scrambled or lost. Someone signed in as Ravi with his own password.",
              disk: "Ravi's laptop is already encrypted, and the password was typed into a web page, not taken from his disk.",
            },
          },
        },
        {
          id: "ransom",
          label: "The shared drive, scrambled by ransomware",
          short: "the shared drive",
          sheet: "The shared drive, scrambled by ransomware",
          detail: "Ransomware scrambled every file on the shared drive. The newest copy of it anywhere else was eight months old.",
          accept: { helped: ["cant"], control: ["backup"] },
          why: "Ransomware uses encryption against you: it is an attack on availability, which encryption never protects. Up-to-date backups kept offline are what bring the files back.",
          notes: {
            helped: {
              off: "Encrypting the drive yourself would not stop ransomware scrambling it again. This attack is on availability.",
              yes: "The files are unreadable to the studio, not to the attacker: that is the attack.",
            },
            control: {
              mfa: "A second factor helps keep attackers out, but the files are already scrambled. What brings them back is a recent copy.",
              none: "Every file was scrambled and the newest copy was eight months old. Something more is needed.",
              disk: "Disk encryption keeps a finder out. Ransomware runs inside, with the files already unlocked.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each one ask: was the data encrypted? And is this the kind of problem encryption can stop at all?",
        hint: "One laptop was encrypted and one was not. In the other two, encryption was either working already or was the weapon itself: one needs a second factor, the other a recent copy of the files.",
        why: "Encryption keeps data secret from people without the key. It cannot stop someone you hand the secret to, and it does nothing for availability: those need other controls.",
        answer: [
          "Kim's laptop: yes, it stayed unreadable. Nothing more",
          "Jo's laptop: it would have, but it was not switched on. Report it, tell the customers on the list, and encrypt every laptop",
          "Ravi's password: encryption cannot stop this. A second factor on email",
          "The shared drive: encryption cannot stop this. Up-to-date backups kept offline",
        ],
      },
    },
    {
      id: "forge",
      kind: "chain",
      title: "Follow a forged update",
      minutes: 8,
      summary: "Put in order how an attacker could get a forged update on to customers' phones. Then use the order to say what would stop it.",
      orderLabel: "A forged update \u00b7 first step at the top",
      steps: [
        { id: "getin", label: "A phishing email puts malware on the shared build PC" },
        { id: "copy", label: "The malware copies the signing key file, which has no password on it" },
        { id: "sign", label: "The attacker signs their own malicious update with the stolen key" },
        { id: "deliver", label: "They get the forged update to customers' phones through a look-alike download page" },
        { id: "install", label: "Each phone checks the signature, finds it valid, and installs the update" },
      ],
      start: ["copy", "install", "getin", "deliver", "sign"],
      pick: {
        question: "Using the order above: which change would leave the attacker with nothing usable at the copy step?",
        noun: "answer",
        cue: "pick the change that stops it at the copy step",
        wrongLine: "would not leave the attacker with nothing usable at the copy step",
        answer: "lock",
        options: [
          { id: "encrypt", label: "Encrypt every update as well as signing it, so nobody can read it", reason: "A forged update would be encrypted too. Hiding an update proves nothing about who made it." },
          { id: "lock", label: "Lock the key with a long passphrase, on a PC only one person uses", reason: "Right. A signature is only as trustworthy as the private key. A key file locked with a long passphrase is useless to whoever copies it." },
          { id: "fingerprint", label: "Publish each update's SHA-256 fingerprint beside it on the download page", reason: "An attacker with the stolen key can post their own update with its own fingerprint. And it does nothing at the copy step." },
          { id: "certificate", label: "Buy the website a new certificate from a bigger certificate authority", reason: "The website's certificate protects visits to the site. The updates are signed with a different key, the one on the build PC." },
        ],
      },
      stuck: {
        nudge: "Start with how the attacker reaches the key. Nothing can be signed until the key is in their hands.",
        hint: "They get in, then copy the key, then sign, then deliver, and only then do phones install. For the question, ask what would make a copied key file useless.",
        why: "Every step depends on the one before. Phones trust any update the key signs, so the defence is keeping the key: once copied with no password, it signs for the thief.",
        answer: [
          "A phishing email puts malware on the shared build PC",
          "The malware copies the signing key file",
          "The attacker signs their own update with it",
          "They get it to customers' phones through a look-alike download page",
          "Each phone checks the signature, finds it valid, and installs it",
          "The change: lock the key with a long passphrase, on a PC only one person uses",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the director",
      minutes: 8,
      summary: "Your answers become a one-page review. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your review for the studio director: the biggest risk in plain English, and what to do first.",
      placeholder: "The biggest risk is...",
      minWords: 20,
      mention: {
        anyOf: ["sign", "key", "update", "build pc", "phone", "passphrase", "laptop", "jo's", "kim's", "ravi", "disk", "shop", "password", "hash", "aes", "zip", "delivery", "public key", "https", "certificate", "ransomware", "backup", "second factor"],
        hint: "name the job or the thing you mean, in the studio's own terms: such as the signing key, the app updates or the shop passwords",
      },
      model: "The biggest risk is the key that signs our app updates: it sits on the shared build PC with no password, so anyone who copies it can sign their own update and every customer's phone will trust it. This week we lock it with a long passphrase on a PC only one person uses, report Jo's stolen laptop to the ICO and tell the customers on its list; then we switch the shop's passwords from encryption to a slow, salted hash.",
      checks: [
        { id: "top", label: "Names the signing key or the app updates as the biggest risk", match: [/\b(sign(s|ing|ed)?)\b[^.]{0,60}\b(key|updates?|app)\b|\bkey\b[^.]{0,60}\b(sign\w*|updates?|build)\b|\b(fake|forged|malicious|harmful|bad)\b[^.]{0,30}\bupdates?\b|\bupdates?\b[^.]{0,60}\b(fake|forged|signed|trust\w*|key)\b|build pc/] },
        { id: "first", label: "Says what to do first", match: [/pass ?phrase|\bpassword (on|for) (it|the key|that key)\b|\block(ed|ing|s)?\b|\bprotect(ed|ing)?\b|\bmov(e|es|ed|ing)\b[^.]{0,30}\b(key|it)\b|hardware|off the shared|only one person|somewhere safe|safer place/] },
        { id: "tell", label: "Says who is told about Jo's stolen laptop: the ICO, or the customers on it", match: [/\bico\b|information commissioner|\breport(ed|ing)?\b[^.]{0,40}\b(laptop|breach|theft|loss|jo('s)?)\b|\b(tell|told|telling|warn\w*|inform\w*|notif\w*|let [^.]{0,40} know)\b[^.]{0,40}\b(customers?|clients?|people)\b|\b(customers?|clients?|people)\b[^.]{0,30}\b(told|warned|informed)\b/] },
        { id: "next", label: "Mentions another job: the shop passwords, the laptops or the customer list", match: [/\bhash\w*|scrambl\w*|\bshop('s)?\b[^.]{0,20}password|password[^.]{0,30}\bshop\b|laptops?|\bdisks?\b|\bjo('s)?\b|customer list|public key|\bzip\b|delivery company/] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard the word cryptography. What would worry the large customer most, and what would the studio do this week?",
        hint: "Lead with the key that every customer's phone trusts, and why a copy of it is dangerous. Then say how it gets protected, who has to be told about Jo's laptop, and what comes next.",
        why: "A director reads the first two sentences and decides. The worst risk and the first action must be in them, in plain words.",
        answer: [
          "The biggest risk is the key that signs our app updates: it sits on the shared build PC with no password, so anyone who copies it can sign their own update and every customer's phone will trust it.",
          "This week we lock it with a long passphrase on a PC only one person uses, report Jo's stolen laptop to the ICO and tell the customers on its list; then we switch the shop's passwords from encryption to a slow, salted hash.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m4t1", title: "Why we encrypt" },
      question: "Kim's and Jo's laptops were both lost last month. Why was only Jo's a reportable breach?",
      options: [
        { id: "a", label: "Jo's laptop held more data, and only a large loss counts as a breach", reason: "Size is not the line. Kim's laptop could hold just as much: what mattered is whether anyone can read it." },
        { id: "b", label: "Kim's disk was encrypted, so the finder holds noise; Jo's can be read", reason: "Right. The same loss is a shrug or a breach depending on one thing: whether the data was encrypted." },
        { id: "c", label: "Kim reported hers at once, and a quick report stops it being a breach", reason: "Nothing says when either was reported, and reporting cannot make readable data unreadable." },
        { id: "d", label: "A laptop lost on a train counts as an accident, not as a theft", reason: "Where or how it was lost does not decide it. Whether the data can be read does." },
      ],
      answer: "b",
    },
    {
      id: "q2",
      topic: { id: "m4t2", title: "Symmetric vs asymmetric" },
      question: "Why does the delivery company's public key fix the customer list, where the zip password did not?",
      options: [
        { id: "a", label: "A public key is longer than a zip password, so it takes longer to crack", reason: "Length was never the problem: the zip password travelled in the same email as the file." },
        { id: "b", label: "It also proves the list came from Quayside and that nobody changed it", reason: "Encrypting with their public key keeps the list secret. Proof of who sent it takes a signature with the studio's private key." },
        { id: "c", label: "Anyone may hold their public key; only their private key opens the file", reason: "Right. No shared secret has to travel at all, so there is nothing to put in the same email. That is the key-distribution problem, solved." },
        { id: "d", label: "Zip files cannot be encrypted properly, so any other kind of file will do", reason: "The zip was encrypted. The weakness was sending its password in the same email." },
      ],
      answer: "c",
    },
    {
      id: "q3",
      topic: { id: "m4t3", title: "Hashing vs encryption" },
      question: "The shop's passwords are encrypted with AES, a strong public standard. Why change them to a hash?",
      options: [
        { id: "a", label: "The shop only checks a match; encryption keeps a key that undoes them all", reason: "Right. Here the key sits on the same server, so whoever takes the passwords can take the key too, as at Adobe. A hash has no key to steal." },
        { id: "b", label: "AES has been broken, so anything encrypted with it can now be read", reason: "AES is public and has stood up to experts for years. The danger is the key sitting beside the passwords." },
        { id: "c", label: "A hash is faster than encryption, so customers can sign in more quickly", reason: "Speed is not the point, and a good password hash is slow on purpose." },
        { id: "d", label: "A hash lets staff look up a password when a customer has forgotten it", reason: "A hash can never be turned back into the password, and nobody should be able to look one up. A forgotten password is reset." },
      ],
      answer: "a",
    },
    {
      id: "q4",
      topic: { id: "m4t4", title: "HTTPS, TLS & certificates" },
      question: "The fake page Ravi used showed a padlock. Why did HTTPS not save his password?",
      options: [
        { id: "a", label: "The fake page had broken the encryption, so it could read what he typed", reason: "Nothing was broken. He typed the password into their page himself, over a perfectly good connection." },
        { id: "b", label: "HTTPS only protects shop pages, not the pages people sign in to email on", reason: "HTTPS works the same for any site. It protects the connection to whichever site you are on." },
        { id: "c", label: "His laptop's disk was not encrypted, so the password was taken from it", reason: "Ravi's laptop has disk encryption switched on, and the password was typed into a web page." },
        { id: "d", label: "The padlock proves a private link to the site in the certificate: the fake one", reason: "Right. A certificate vouches for a site's name, not its honesty. The connection was private, with the attacker." },
      ],
      answer: "d",
    },
    {
      id: "q5",
      topic: { id: "m4t5", title: "Digital signatures & PKI" },
      question: "The app updates are already signed, and phones check every signature. Why is the signing key still the top risk?",
      options: [
        { id: "a", label: "A signature hides what is inside an update, and a copied key reveals it", reason: "A signature hides nothing: anyone can read a signed update. It proves who made it." },
        { id: "b", label: "Phones only check the signature on the first install, not on updates", reason: "The notes say phones check every update. That is exactly why a stolen key is dangerous: they would accept a forgery." },
        { id: "c", label: "Whoever copies the key file can sign their own update, and phones trust it", reason: "Right. A signature proves who signed only while the private key stays private. A stolen key makes a forgery look genuine, as Stuxnet's stolen certificates did." },
        { id: "d", label: "A signature only lasts a year, so old updates will soon stop installing", reason: "Nothing in the notes says so, and expiry is not the danger here. A copied key is." },
      ],
      answer: "c",
    },
  ],
  deliverable: {
    title: "Quayside Apps: which lock for which job",
    subtitle: "For the studio director \u00b7 practice exercise \u00b7 Cyber Pro Module 4 Extension",
    fileName: "quayside-encryption-review",
    heading: "A one-page encryption review, written by you",
    sections: [
      {
        heading: "The biggest risk: the key that signs our updates",
        top: true,
        lines: [
          "Today it sits on the shared build PC with no password on it. Anyone who copies it can sign an update that every customer's phone will trust.",
          { from: "forge", pick: { lock: "The fix: lock it with a long passphrase, on a PC only one person uses." } },
        ],
      },
      {
        heading: "Who we tell about Jo's laptop",
        lines: [
          "The ICO, if nobody has yet: a breach like this must be reported within 72 hours of finding out.",
          "The customers on the list, because the thief can read it.",
        ],
      },
    ],
    tables: [
      { from: "jobs", heading: "Which lock for which job" },
      { from: "month", heading: "What last month taught us" },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same top risk as the model answer: the key that signs the app updates.",
      missed: "The model answer leads with the key that signs the app updates, which every customer's phone trusts: compare your opening with it.",
    },
    notes: [
      "Encrypt what must be read again, hash what only needs checking, and sign what must prove who sent it.",
      "Encryption only stops people without the key. Keep every key away from what it protects.",
      "It does not stop phishing or ransomware: those need a second factor and offline backups.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module04Extension;
