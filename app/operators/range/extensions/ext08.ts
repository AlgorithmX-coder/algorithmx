import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 8 Extension: "Only Looks Locked".
 *
 * Same topic as Module 8, Cryptography: encoding is not encryption, a tiny
 * keyspace falls to trying every key, hashing and encryption do different
 * jobs, a strong cipher is only as safe as where its key is kept, and nobody
 * should invent their own cipher. Nothing new is taught. In Module 8 the
 * learner was handed one value at a time with buttons to try; here they read
 * a whole settings file and judge every value by its shape, work out a
 * home-made letter shift from one test order whose words they know, match
 * each value to the tool that really protects it, and write the finding. No
 * recovered credential is ever tried. Copperleaf Florists is made up, on
 * .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Copperleaf Florists, online flower delivery. Contact: Marisol
 *     Okafor, Operations Lead. Developer: Bram. Teammate: Ines.
 *   Scope (Marisol's email): only the two copies Bram sent from the staging
 *     copy, staging.copperleafflowers.range: the settings file (settings.env)
 *     and page 1 of the order export, which holds test orders only. Decode
 *     them in the browser. Never try a password, token or key found in
 *     them, anywhere. Stay off the live shop, copperleafflowers.range.
 *     Marisol placed test order T-1001 so one message is known.
 *   settings.env (9 lines, 5 not really protected):
 *     1 SHOP_NAME: plain text, needs no secrecy (fine)
 *     2 COURIER_API_TOKEN, marked encrypted: base64 of
 *       copperleaf-courier:Petal-Route-47 (only encoded)
 *     3 ADMIN_PASSWORD: a bcrypt hash, $2b$12$ (fine: one-way, slow, salted)
 *     4 PRICE_LIST_SHA256: a 64-hex checksum of the price list download (fine)
 *     5 SMS_GATEWAY_KEY, marked encrypted: hex of sms-gateway:Fern-Lamp-22
 *       (only encoded)
 *     6 STAFF_NOTE, marked scrambled: ROT13 of Staff wifi: Tilly-Stars-19
 *       (weak cipher)
 *     7 GIFT_MESSAGES: Bram's own letter shift, "key kept secret" (weak cipher)
 *     8 CARD_VAULT: AES-256-GCM, key in the key manager (fine)
 *     9 LOYALTY_EXPORT_KEY: the AES-256 key for the loyalty exports, which sit
 *       in the same folder (key stored with it)
 *   Order export page 1: T-1001 HQMRB WKH WXOLSV (Marisol typed ENJOY THE
 *     TULIPS); T-1002 VHH BRX DW WKH VKRS (Bram's; reads SEE YOU AT THE
 *     SHOP). Each letter moved 3 places: a shift of 3.
 *   What should protect each value (7): encrypt with the key in the key
 *     manager: courier token, SMS gateway key, gift messages; hash: admin
 *     password, shop tablet staff passwords; leave as it is: price list
 *     checksum, shop name.
 *   Change now, because all were readable: courier token, SMS key, loyalty
 *     key, staff wifi password; then lock the loyalty exports again with the
 *     new loyalty key. */

const LOG: LogLine[] = [
  { time: "1", text: "SHOP_NAME=Copperleaf Florists", note: "The shop's name, in plain text. It is on every page of the site: there is nothing here to protect." },
  {
    time: "2",
    text: "COURIER_API_TOKEN=Y29wcGVybGVhZi1jb3VyaWVyOlBldGFsLVJvdXRlLTQ3   # encrypted",
    rule: "Only encoded",
    note: "Capitals, small letters and digits, no spaces: the shape of base64, even with no = on the end. It reads straight back, with no key, to copperleaf-courier:Petal-Route-47, a courier login and password. The comment saying encrypted is the bug.",
    clue: "Look at which characters it uses. Would reading it back need any key at all?",
  },
  { time: "3", text: "ADMIN_PASSWORD=$2b$12$RErH3JaTl0a1BbpIN5zmNej2l9evh7a6YKL7RlTWVZgFMf4maAoxy   # hashed", note: "It starts with $2b$: a bcrypt hash, one-way, slow and salted. That is the right tool for a password the shop only ever checks." },
  { time: "4", text: "PRICE_LIST_SHA256=6dc1ed3fb243c2eced0f9e7243dd79a0517fa9ad6162e5bec4fbe85a17e6305f   # checksum of the price list download", note: "64 hex characters: a SHA-256 checksum, so customers can check the price list download is untouched. A checksum is meant to be public, and nothing secret is inside it." },
  {
    time: "5",
    text: "SMS_GATEWAY_KEY=736d732d676174657761793a4665726e2d4c616d702d3232   # encrypted",
    rule: "Only encoded",
    note: "Only the digits 0 to 9 and the letters a to f, two characters for every letter: hex. It reads straight back, with no key, to sms-gateway:Fern-Lamp-22.",
    clue: "Count which characters appear. Is there a key anywhere, or is it just another way of writing letters?",
  },
  {
    time: "6",
    text: "STAFF_NOTE=Fgnss jvsv: Gvyyl-Fgnef-19   # scrambled",
    rule: "Weak cipher",
    note: "The letters are nonsense but the digits, the dash and the colon are untouched: ROT13, every letter moved 13 places. It reads Staff wifi: Tilly-Stars-19.",
    clue: "Look at what changed and what did not: the letters, or the digits and punctuation too?",
  },
  {
    time: "7",
    text: "GIFT_MESSAGES=scrambled with Bram's own letter shift   # key kept secret",
    rule: "Weak cipher",
    note: "A home-made letter shift. However secret the shift is, there are only 25 of them to try.",
    clue: "Ask how many keys a letter shift can have, and whether a secret method counts as a secret key.",
  },
  { time: "8", text: "CARD_VAULT=AES-256-GCM · key held in the key manager (keyvault://copperleaf/card-vault)", note: "Real encryption with a strong, modern algorithm, and its key kept in the key manager, away from this file. This is how it should be done." },
  {
    time: "9",
    text: "LOYALTY_EXPORT_KEY=469fe6e49652c9c287042f5a0f6a9a3ef45116234c61f3a6c5d08172d7917e0a   # AES-256 key for the loyalty exports, in this same folder",
    rule: "Key stored with it",
    note: "AES-256 is strong, but this is its key, kept in the same folder as the exports it locks. Anyone with the folder has both the lock and the key.",
    clue: "Read the comment. What is this value for, and where is the thing it locks?",
  },
];

/** The order export, for the stage that works out the shift. */
const MARISOL_ORDER: EvidenceDoc = {
  tag: "TEST ORDER",
  via: "Marisol's email, beside page 1 of the order export",
  title: "Test order T-1001, typed and stored",
  lines: ["Order T-1001 (a test order) · a bunch of tulips", "", "Gift message, as Marisol typed it:", "ENJOY THE TULIPS", "", "The same message, as stored:", "HQMRB WKH WXOLSV"],
};
const EXPORT: EvidenceDoc = {
  tag: "EXPORT",
  via: "staging.copperleafflowers.range · page 1 of the order export, sent by Bram",
  title: "Order export, page 1 (test orders only)",
  lines: ["T-1001 · gift message, as stored: HQMRB WKH WXOLSV", "T-1002 · gift message, as stored: VHH BRX DW WKH VKRS", "", "GIFT_MESSAGES: scrambled with Bram's own letter shift"],
};

export const EXT08: ExtensionDef = {
  moduleNo: 8,
  title: "Only Looks Locked",
  minutes: 40,
  pitch: "A harder job on the cryptography you just learned.",
  solidify: "Run a whole crypto review: judge every value in a settings file by its shape, not its label, work out a home-made cipher from one known message, match each value to the tool that really protects it, and write the finding.",
  topics: "encoding and encryption, keyspace and brute force, hashing, key management, home-made ciphers",
  client: "Copperleaf Florists",
  target: "copies of settings.env and the order export (staging.copperleafflowers.range)",
  brief:
    "In Module 8 you were handed one value at a time, with a button for each way to read it. This time you judge a whole file. Copperleaf Florists is moving its order system to a new host, and Bram, its developer, says the secrets in it are encrypted. Read his settings file and decide what each value really is, whatever its label says: real encryption, a weak cipher, or only encoding. Then work out his home-made gift message cipher from one test order, match each value to the tool that would really protect it, and write the finding for Marisol.",
  briefTerm: {
    term: "encoding",
    definition: "Writing data out in a different alphabet (like base64 or hex) so it travels safely. Anyone can reverse it, with no key, so it protects nothing.",
  },
  source: {
    from: "From: Marisol Okafor, Operations Lead, Copperleaf Florists",
    body: "We move our order system to a new host next month, and Bram tells me the secrets in it are all encrypted. Before we move, please check. Bram has sent you two copies from our staging copy at staging.copperleafflowers.range: the settings file, settings.env, and page 1 of the order export, which holds test orders only. Work only on those copies, in your browser. If you find a password, token or key inside, do not try it anywhere, on staging or live: tell us and we will change it. Stay off the live shop at copperleafflowers.range. I placed test order T-1001 so you have one gift message you know the words of. Send me the finding when you are done.",
  },
  stages: [
    {
      title: "Read the settings file",
      minutes: 10,
      summary: "Read Bram's settings file line by line, flag every value that is not really protected and say what it really is, then answer Bram.",
      goal: "Stage 1 · Read the settings file. Judge each value by its shape and what it is for, not by its label. Flag every one that is not really protected and say what it really is, then answer Bram.",
      parts: [
        {
          kind: "log",
          id: "settings",
          title: "settings.env, line by line",
          file: "settings.env · copy from staging.copperleafflowers.range",
          window: "sent by Bram",
          rules: ["Only encoded", "Weak cipher", "Key stored with it"],
          terms: { rule: "verdict", ruleLabel: "what it really is:", slips: "unprotected values", source: "the file" },
          lines: LOG,
          hints: [
            "Read each value's shape before its label. Which characters does it use, and how does it end? Then ask what it is for: a secret the shop needs back, a one-way hash, a public checksum, or a key.",
            "Five lines are not really protected. Two are ordinary text in another alphabet, so nothing is needed to read them back. In two more, letters have only been moved along the alphabet. The last one unlocks something: check where that something is kept.",
          ],
          solved: "Five values that only look locked, and four that are fine: the shop name, the bcrypt password hash, the public checksum and the card vault, whose key lives in the key manager.",
        },
        {
          kind: "pick",
          id: "label",
          title: "Bram's question",
          prompt: "Bram says: \"Line 2 says encrypted, and nobody could read that string just by looking at it. Why do you say it is not protected?\" What do you tell him?",
          options: [
            {
              text: "Being hard to read by eye is not the same as needing a key. Its letters and digits are the shape of base64, which anyone reads back in one step, with no key at all",
              correct: true,
              reason: "The test is whether reading it back needs a key. base64 needs none, whatever the comment says.",
            },
            { text: "Because comments in settings files are often out of date", reason: "The comment is not the proof. The shape is: it is base64, and base64 has no key." },
            { text: "Because it is too short to be real encryption", reason: "Length is not the test. A long base64 value reads back just as easily." },
          ],
          hints: [
            "Forget the comment. What would someone need, besides the string itself, to read line 2 back?",
            "Compare lines 2 and 8. For one of them you would need a key from somewhere else. What would you need for the other? Pick the answer that is about that, not about the comment or the length.",
          ],
        },
      ],
    },
    {
      title: "Test the gift messages",
      minutes: 8,
      summary: "Work out Bram's letter shift from Marisol's test order, then answer Ines about whether a stranger could do the same.",
      goal: "Stage 2 · Test the gift messages. Marisol knows the words of her own test order. Use them to work out how far Bram's cipher moves each letter, then answer Ines.",
      parts: [
        {
          kind: "answer",
          id: "shift",
          title: "How far does each letter move?",
          prompt: "Marisol's gift message is shown above the way it was stored. Compare them letter by letter. How many places along the alphabet does Bram's cipher move each letter?",
          docs: [MARISOL_ORDER, EXPORT],
          label: "How many places each letter moved",
          placeholder: "a number",
          accept: ["3", "three", "3 places", "three places", "+3", "shift 3", "shift of 3", "a shift of 3", "3 forward", "3 places forward", "three places forward", "3 letters", "three letters", "3 places along the alphabet", "three places along the alphabet", "moved 3", "moved 3 places"],
          near: [
            { answer: "23", note: "23 is the shift that turns the message back again (26 take away 3). The question asks how far each letter moved when it was stored: E became H." },
            { answer: "-3", note: "Each letter moved forward along the alphabet, not back: E became H, and N became Q." },
            { answer: "13", note: "13 is ROT13, the cipher on line 6. Count from E in ENJOY to H in the stored message: how many places is that?" },
            { answer: "ROT13", note: "ROT13 moves every letter 13 places, which would turn E into R. Here E became H. Count the places from E to H." },
          ],
          miss: "Put the first word Marisol typed above the first stored word, letter by letter: E above H, N above Q. Count how many places along the alphabet each letter moved.",
          hints: [
            "Line up ENJOY with HQMRB, letter by letter. Start with the E: which stored letter sits under it?",
            "E became H and N became Q. Count along the alphabet from E to H.",
          ],
          solved: "A shift of 3. With it, Bram's test order T-1002 reads SEE YOU AT THE SHOP: one known message gave away the key to every gift message.",
          recap: ["Bram's letter shift moves each letter 3 places, worked out from test order T-1001", "With it, test order T-1002 reads SEE YOU AT THE SHOP"],
        },
        {
          kind: "pick",
          id: "keyspace",
          title: "Ines's question",
          prompt: "Ines says: \"We only found the shift because Marisol gave us a test order. A stranger would not have one, so the gift messages are safe enough.\" What do you tell Ines?",
          options: [
            { text: "Agree: without a message whose words you know, nobody can find the shift", reason: "There are only 25 shifts. Trying every one until a message reads as English takes seconds, with no test order at all." },
            {
              text: "A letter shift has only 25 possible keys. Anyone can try them all until a message reads as English; the test order only made it quicker",
              correct: true,
              reason: "The keyspace is far too small to protect anything. Brute force needs no sample.",
            },
            { text: "Agree, as long as Bram picks a new shift every month", reason: "A new shift is still one of 25, and each one falls the same way." },
          ],
          hints: [
            "Suppose you had no test order. How many different shifts would you need to try before one turned HQMRB into a word?",
            "Count the letters in the alphabet, and how many places you can move one before you are back where you started. Then ask how long it would take to try them all.",
          ],
        },
      ],
    },
    {
      title: "Match the tool",
      minutes: 7,
      summary: "Decide what should protect each value: encryption with the key in the key manager, a one-way hash, or nothing at all. Then answer Bram about the key.",
      goal: "Stage 3 · Match the tool. For each value, decide what should really protect it, then tell Bram where an encryption key belongs.",
      parts: [
        {
          kind: "buckets",
          id: "tools",
          title: "What should protect it?",
          prompt: "Seven values from Copperleaf's system. For each one, decide what should protect it: ask whether the shop needs to read it back, only ever checks it, or has nothing secret in it at all.",
          labels: { in: "Encrypt, key in the key manager", out: "Hash it, one-way", ask: "Leave it as it is" },
          items: [
            { label: "The courier API token, sent to the courier with every delivery", bucket: "in", note: "Copperleaf must read it back to use it, so it needs encryption (or the key manager itself), never a hash." },
            { label: "The admin password, only ever checked at sign-in", bucket: "out", note: "The shop never needs the password back, only to check it. A slow, salted hash, as line 3 already does." },
            { label: "The price list checksum, so customers can check the download", bucket: "ask", note: "A checksum is meant to be public. There is nothing secret in it to protect." },
            { label: "Gift messages, printed on the card in the shop", bucket: "in", note: "The shop has to read them back to print them, so they need real encryption, not a letter shift." },
            { label: "The SMS gateway key, sent with every text to a customer", bucket: "in", note: "Needed back on every text, so encrypted or kept in the key manager, never only encoded." },
            { label: "Staff passwords for the shop tablet, only ever checked", bucket: "out", note: "Checked, never read back: hash them, slow and salted." },
            { label: "The shop's name", bucket: "ask", note: "It is on every page of the site. Nothing to protect." },
          ],
          hints: [
            "For each value ask one question: does Copperleaf need to read it back later? If yes, encrypt it. If it only ever checks it, hash it. If it is public anyway, leave it.",
            "Look at the verb in each label. Sent or printed means the shop needs the value itself. Only ever checked means it never has to be read back. Then ask what a stranger would gain from the ones that are left.",
          ],
          solved: "Encrypt what the shop needs back, hash what it only checks, and leave the public things alone.",
        },
        {
          kind: "pick",
          id: "keyhome",
          title: "Bram's key",
          prompt: "Bram says: \"Fine, I will encrypt the courier token with AES-256. Can its key go in settings.env, on the line under the token, like the loyalty key?\" What do you tell him?",
          options: [
            { text: "Yes: AES-256 is strong enough that it does not matter where the key is", reason: "The algorithm is strong, but anyone with the file would have the key too. That is exactly the loyalty key's problem." },
            { text: "Yes, as long as the key is written in hex rather than plain text", reason: "Hex is only encoding. Anyone reads it straight back, so the key is still in the file." },
            {
              text: "No. Keep the key in the key manager, away from the file, the way the card vault already does. A key stored beside what it locks protects nothing",
              correct: true,
              reason: "Key management is the hard part, and Copperleaf already gets it right for the card vault.",
            },
          ],
          hints: [
            "Look back at line 8, the card vault. Where is its key kept, and why is that line fine when line 9 is not?",
            "Compare line 8 with line 9: both use a strong algorithm, so what is different is where the key is. Ask which one somebody holding only the file could unlock.",
          ],
        },
      ],
    },
    {
      title: "Write the finding",
      minutes: 7,
      summary: "Write the finding for Marisol: the encoded secrets, the weak ciphers, the loyalty key, the fix, and how the testing was done.",
      goal: "Stage 4 · Write the finding. Build the finding for Marisol from five slots, one choice each: the encoded secrets, the weak ciphers, the loyalty key, the fix, and how the testing was done.",
      parts: [
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Marisol's scope, from her email: only the two copies Bram sent, decoded in the browser, and never try any password, token or key found in them, on staging or live.",
          to: "Marisol Okafor, Operations Lead, Copperleaf Florists",
          subject: "Finding: secrets in settings.env and the gift messages (staging copies)",
          greeting: "Hi Marisol,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The encoded secrets",
              options: [
                { text: "The settings file is encrypted, but with a weak algorithm: the courier API token and the SMS gateway key could both be broken by anyone with enough time and a fast computer. Encrypt them again with a stronger one, and they can stay in the file.", reason: "The courier token and SMS key are not encrypted at all. Encoding has no key, so there is nothing to call weak." },
                { text: "We used the courier token and the SMS key to sign in to both accounts, so they work. Anyone with the file could do the same, and then send parcels in Copperleaf's name or text every customer. Both accounts are open to strangers today.", reason: "That never happened, and Marisol ruled it out. Report what the file shows, not what you could do with it." },
                {
                  text: "The courier API token and the SMS gateway key are marked encrypted, but they are only encoded, as base64 and hex. Anyone with the file reads both back in one step, with no key, to a login and password.",
                  correct: true,
                  reason: "What each value really is, and why the label does not protect it.",
                },
              ],
            },
            {
              label: "The weak ciphers",
              options: [
                {
                  text: "Bram's gift message cipher moves each letter 3 places. One test order gave the shift away, and with only 25 shifts to try it falls with no sample at all. The staff wifi note is ROT13, which needs no key.",
                  correct: true,
                  reason: "The shift you worked out, why a stranger could do it too, and the second weak cipher.",
                },
                { text: "(Leave it out: gift messages are not secret.)", leaveOut: true, reason: "Customers write private things on cards, and Bram scrambled them to keep them private. The weak cipher is a finding." },
                { text: "The gift messages are safe while the shift stays secret: nobody outside Copperleaf knows how far Bram's cipher moves each letter, and it is not written down where a customer could see it. The staff wifi note is safe for the same reason.", reason: "There are only 25 shifts. Trying them all takes seconds." },
              ],
            },
            {
              label: "The loyalty key",
              options: [
                { text: "The loyalty exports use AES-256, a strong algorithm, so they are safe: anyone who copied the folder would need longer than a lifetime to break into them, and nothing about them needs to change.", reason: "The algorithm is strong, but its key sits in the same folder. A key kept with what it locks protects nothing." },
                {
                  text: "The loyalty exports use AES-256, a strong algorithm, but their key is in settings.env, in the same folder as the exports, so anyone with the folder can unlock them.",
                  correct: true,
                  reason: "The strong part, the weak part, and why it matters.",
                },
                { text: "The loyalty exports use AES-256, a weak algorithm, so they should be moved to a newer one. Where their key is kept, in settings.env or in the key manager, makes no difference to them.", reason: "AES-256 is strong. The problem is where the key is kept, not the algorithm." },
              ],
            },
            {
              label: "The fix",
              options: [
                { text: "Hash the courier token, the SMS key and the loyalty key with SHA-256, so that nobody who copies the file can read them back, and leave them in settings.env where the order system expects them. Nothing needs changing at the courier or the SMS company, because a hash can never be turned back into the value it was made from.", reason: "Copperleaf must send them with every delivery and text. A hash can never be read back, so deliveries and texts would stop." },
                { text: "Encode the values twice and pick a bigger shift for the gift messages.", reason: "Encoded twice is still encoded, and a bigger shift is still one of 25." },
                {
                  text: "Change the courier token, SMS key, loyalty key and staff wifi password now: all four were readable. Keep the new token and keys in the key manager, as the card vault does. Lock the loyalty exports again with the new key, encrypt gift messages with AES-256-GCM, and keep hashing passwords.",
                  correct: true,
                  reason: "The right tool for each value, a pattern Copperleaf already uses, and every readable secret changed. Exports locked with the old loyalty key stay open to anyone who copied it, so they are locked again with the new one.",
                },
              ],
            },
            {
              label: "How the testing was done",
              options: [
                { text: "We worked on the two copies Bram sent, and then checked that the courier token still works on the courier's site, so that you know how urgent it is. We stayed off the live shop.", reason: "That is trying a recovered credential, which Marisol ruled out." },
                {
                  text: "We worked only on the two copies Bram sent and read them in the browser. We did not try any password, token or key we found, and we stayed off the live shop.",
                  correct: true,
                  reason: "What was done, inside Marisol's scope, so she can trust the finding.",
                },
                { text: "(Leave it out: Marisol knows how we work.)", leaveOut: true, reason: "Saying nothing was tried is what lets Marisol trust the finding, and tells her the credentials need changing, not a clean-up after a break-in." },
              ],
            },
          ],
          hints: [
            "Marisol needs each problem with what it really is, the fix that suits each value, and how the test ran. Never claim more than the copies showed, and never claim you tried a credential.",
            "In each slot pick the line that names the values and says what they really are, then the fix that matches the tool to each one and changes every secret that was readable, then say nothing was tried.",
          ],
          solved: "That is a finding Bram can fix from, with the card vault already showing him how.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "Line 2 was marked encrypted, and nobody could read it by eye. Why did it protect nothing?",
      idea: "Encoding is not encryption",
      options: [
        { text: "Because it was too short to be real encryption.", reason: "Length was not the problem. A long base64 value reads back just as easily." },
        {
          text: "It was base64, which anyone reads back in one step with no key. Hard to read by eye is not the same as needing a key.",
          correct: true,
          reason: "Right. No key, no protection, whatever the label says.",
        },
        { text: "Because the comment gave away what it was.", reason: "The comment said encrypted, which was wrong. The shape gave it away." },
        { text: "Because Bram picked the wrong encryption setting.", reason: "There was no encryption at all. base64 is encoding, which has no key or setting to get wrong." },
      ],
    },
    {
      q: "You found Bram's shift from Marisol's test order. Why could someone with no test order still read every gift message?",
      idea: "Keyspace and brute force",
      options: [
        { text: "Because test orders leak.", reason: "Nothing leaked. A stranger needs no sample at all." },
        { text: "Because a shift of 3 is a well-known setting.", reason: "Any shift falls the same way. There are only 25 to try." },
        { text: "Because the order export has no password on it.", reason: "A password on the export would not change the cipher. 25 keys is the weakness." },
        {
          text: "A letter shift has only 25 possible keys. Trying each one until the message reads as English takes seconds.",
          correct: true,
          reason: "Right. A key you can exhaust by hand is no key at all.",
        },
      ],
    },
    {
      q: "Why should the courier token be encrypted, while the admin password is hashed?",
      idea: "Hashing and encryption do different jobs",
      options: [
        {
          text: "Copperleaf must read the token back to send it with every delivery, but only ever checks the password. Encryption can be undone with the key; a hash never can.",
          correct: true,
          reason: "Right. Match the tool to whether you need the value back.",
        },
        { text: "Because the password matters more than the token.", reason: "Both matter. The choice depends on whether the shop needs the value back." },
        { text: "Because hashing is stronger than encryption, so it is kept for passwords.", reason: "Neither is stronger. They do different jobs." },
        { text: "Because the token is too long to hash.", reason: "Anything can be hashed. A hashed token just could never be read back to use." },
      ],
    },
    {
      q: "The loyalty exports were locked with AES-256. Why were they still not protected?",
      idea: "Key management",
      options: [
        { text: "Because AES-256 has been broken.", reason: "It has not. AES-256 is the strong, modern choice." },
        { text: "Because the exports were too large to encrypt properly.", reason: "Size is not the issue. Where the key was kept is." },
        {
          text: "Their key was kept in the same folder, so anyone with the folder had the key too. Encryption is only as safe as where its key is kept.",
          correct: true,
          reason: "Right. The key is the whole game.",
        },
        { text: "Because the key was written in hex.", reason: "Writing a key in hex is normal. Keeping it beside what it locks is the mistake." },
      ],
    },
    {
      q: "Bram wrote his own letter shift to keep gift messages private. What is the lesson?",
      idea: "Never invent your own cipher",
      options: [
        { text: "Write a cleverer cipher next time.", reason: "Home-made ciphers are exactly what you just broke. Use one that experts have tested for years." },
        {
          text: "Never invent your own cipher. Use a vetted, modern one such as AES-256-GCM, with its key in the key manager.",
          correct: true,
          reason: "Right. Vetted algorithm, managed key.",
        },
        { text: "Keep the method secret so nobody can work it out.", reason: "Safety comes from a secret key and a huge keyspace, never from hiding the method." },
        { text: "Use a bigger shift.", reason: "Every shift is still one of 25." },
      ],
    },
  ],
  debrief: {
    flag: "flag{a_label_is_not_a_lock}",
    summary:
      "You judged every value in Copperleaf's settings file by its shape, not its label, worked out Bram's letter shift from one test order and showed why a stranger would not need one, matched each value to the tool that really protects it, and gave Marisol a finding with the fixes and the secrets to change, without trying any of them.",
    talk: [
      "Line 2 said encrypted and looked scrambled. What else around you looks protected but would read straight back for anyone who tried?",
      "Copperleaf already kept the card vault's key in the key manager. Why might the same team get it right in one place and wrong in another?",
      "You never tried the courier token, even though you could read it. Why does that matter to the client as much as the finding does?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 1, 2] },
};
