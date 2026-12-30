import type { ExtensionDef } from "./types";

/* Module 3 Extension: "Trust Nothing Sent".
 *
 * Same topic as Module 3, The Web Surface: requests and responses, what a
 * response gives away, robots.txt and unlinked paths, status codes,
 * parameter tampering, and deciding on the server. Nothing new is taught.
 * In Module 3 the learner took Caldera one step at a time, with the value
 * to change named for them; here they run the whole test on a staging
 * copy, decide which lines leak, which paths matter, which values the
 * server trusts and which it checks, and write the finding. Fernway Bikes
 * is made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Fernway Bikes. Contact: Megan Hughes, Online Shop Manager.
 *   Scope (Megan's email): the staging copy, staging.fernwaybikes.range;
 *     read anything it sends back, follow any path found, change requests
 *     from the test account tester01, including test orders. Out: the live
 *     shop fernwaybikes.range, other customers' accounts. Test orders on
 *     staging are never charged or sent; list any placed so they are cleared.
 *   Home page response (GET /): Server nginx/1.18.0 and X-Powered-By
 *     Express 4.17.1 (versions); X-Frame-Options DENY (protective, fine);
 *     comment "stock tool moved to /stock-admin, login to follow" (path);
 *     script var stockKey = "fwk-3f9a-77c2" (a secret).
 *   robots.txt: Disallow /stock-admin, /internal, /old-checkout.
 *   /stock-admin 200, no login, offers Edit stock levels and Edit prices.
 *   /internal 403 Forbidden. /old-checkout 404 Not Found.
 *   POST /api/order, tester01, one Trailhead 29er priced 849.00:
 *     unchanged: FW-T-1041, total 849.00 (baseline).
 *     unitPrice 1.00: FW-T-1042, total 1.00 (price trusted).
 *     couponPct 100: 400, refused, nothing ordered (coupon checked).
 *     X-Role staff: FW-T-1043, 30% staff discount, total 594.30 (role trusted).
 *   Teammate: Ravi (thinks what is not on screen is private). */

const START = { unitPrice: "849.00", couponPct: "0", role: "customer" };

export const EXT03: ExtensionDef = {
  moduleNo: 3,
  title: "Trust Nothing Sent",
  minutes: 40,
  pitch: "A harder job on the web surface you just learned.",
  solidify: "Run a whole web surface test: read what a response gives away, follow robots.txt to the paths it names, prove which values a checkout trusts, and write the finding with the fix.",
  topics: "requests and responses, leaks in responses, robots.txt and unlinked paths, tampering, deciding on the server",
  client: "Fernway Bikes",
  target: "staging.fernwaybikes.range (staging copy only)",
  brief:
    "In Module 3 you read Caldera's responses, followed robots.txt and changed a price, one step at a time. This time you run the whole test. Fernway Bikes opens its new online shop next month, and wants the staging copy tested first. Read what the home page gives away, map the paths it would rather nobody found, find out which values the checkout trusts with some parameter tampering, and write the finding for Megan.",
  briefTerm: {
    term: "parameter tampering",
    definition: "Changing a value in a request before it is sent (a price, a coupon, a header) to see whether the server trusts it. Allowed here only on staging, with your own test account.",
  },
  source: {
    from: "From: Megan Hughes, Online Shop Manager, Fernway Bikes",
    body: "Our new online shop goes live next month. Before it does, please test the staging copy at staging.fernwaybikes.range. You may read anything it sends back, follow any path you find, and change the requests your test account tester01 sends, including placing test orders. Stay off the live shop at fernwaybikes.range, and do not touch other customers' accounts. Test orders on staging are never charged or sent, but list any you place so we can clear them. Send me the finding when you are done.",
  },
  stages: [
    {
      title: "Read the response",
      minutes: 8,
      summary: "Read the home page's full response line by line, flag what it gives away, and settle Ravi's question about the page source.",
      goal: "Stage 1 · Read the response. This is everything staging sent back for its home page: the headers, then the page. Flag every line that gives something away and name the kind of leak, then answer Ravi.",
      parts: [
        {
          kind: "log",
          id: "response",
          title: "What the home page gives away",
          file: "GET / · staging.fernwaybikes.range",
          window: "the full response: headers, then page",
          rules: ["Software version", "Hidden path", "Secret"],
          terms: { rule: "kind of leak", ruleLabel: "what it leaks:", slips: "leaks", source: "the response" },
          lines: [
            { time: "01", text: "HTTP/1.1 200 OK", note: "The status line: the page loaded. It gives nothing away." },
            {
              time: "02",
              text: "Server: nginx/1.18.0",
              rule: "Software version",
              note: "Names the web server and its exact version, so anyone can look up that version's known holes.",
              clue: "Look at what this header names: a product, and a number after it.",
            },
            {
              time: "03",
              text: "X-Powered-By: Express 4.17.1",
              rule: "Software version",
              note: "Names the framework behind the shop, with its version. Nothing needs this header; it only helps an attacker.",
              clue: "Look at what this header names: a product, and a number after it.",
            },
            { time: "04", text: "X-Frame-Options: DENY", note: "A protective header: it stops other sites showing the shop inside their own pages. It gives nothing away." },
            { time: "05", text: "Content-Type: text/html; charset=utf-8", note: "Says the body is a web page. Every page sends this." },
            { time: "06", text: "Set-Cookie: basket=empty; Path=/; HttpOnly", note: "A basket cookie, marked HttpOnly. Normal for a shop, and it holds nothing secret." },
            { time: "07", text: "<title>Fernway Bikes</title>", note: "The page title, shown on the browser tab." },
            {
              time: "08",
              text: "<!-- stock tool moved to /stock-admin, login to follow -->",
              rule: "Hidden path",
              note: "A developer's note naming a staff path nothing links to, and saying it has no login yet.",
              clue: "Read the comment: where does it point?",
            },
            { time: "09", text: "<a href=\"/bikes\">Shop bikes</a>", note: "A normal link that every visitor sees." },
            { time: "10", text: "<script src=\"/js/shop.js\"></script>", note: "Loads the shop's script. A linked file is meant to be fetched." },
            {
              time: "11",
              text: "<script>var stockKey = \"fwk-3f9a-77c2\"; // TODO move to server</script>",
              rule: "Secret",
              note: "A key for the stock system, sent to every visitor's browser. Anything in the page is public, so the key must be changed and kept on the server.",
              clue: "Read the value, and the developer's own note after it.",
            },
          ],
          hints: [
            "Go line by line and ask: would Fernway be any worse off if a stranger never saw this? Headers that name products and numbers, comments, and values in scripts are where leaks hide.",
            "Read the headers first: which ones name a product and its number? Then read the page source for a note written by a developer, and for a value that only the server should hold. Ordinary links and settings are not leaks.",
          ],
          solved: "Four leaks, and none of them needed a login: all of it came in the response that any browser is sent.",
        },
        {
          kind: "pick",
          id: "source",
          title: "Ravi's question",
          prompt: "Ravi, on your team, says: \"The comment and the key are fine. Customers never see them, because they are not on the screen.\" What do you tell him?",
          options: [
            {
              text: "Every visitor's browser is sent the whole page, comments and scripts included. View source shows it to anyone, so it is public.",
              correct: true,
              reason: "Not drawn on screen is not hidden: the browser was sent all of it.",
            },
            { text: "He is right about the comment, but the key should come out.", reason: "The comment is just as public as the key. Both arrived in the same response." },
            { text: "He is right, unless someone breaks in to the server and reads the code.", reason: "Nobody needs to break in. The comment and the key came in the page the server sent to you." },
          ],
          hints: [
            "Where did you read the comment and the key? Not on Fernway's server: in the response your own browser was sent.",
            "Think about what a browser has to receive before it can draw a page, and whether anyone could look at that. Then see which answer is true of both the comment and the key.",
          ],
        },
      ],
    },
    {
      title: "Map the surface",
      minutes: 8,
      summary: "Follow robots.txt to every path it names, read the status codes, and decide what the replies prove.",
      goal: "Stage 2 · Map the surface. Read robots.txt, find out what each path it names really does, and decide what the replies prove.",
      parts: [
        {
          kind: "probe",
          id: "paths",
          title: "Follow the paths",
          prompt: "Send GET requests to staging. Read robots.txt first, then find out what each path it names really does: open, refused or gone.",
          host: "staging.fernwaybikes.range",
          method: "GET",
          path: "{path}",
          fields: [
            {
              key: "path",
              label: "path",
              options: ["/", "/robots.txt", "/stock-admin", "/internal", "/old-checkout"],
              found: { options: ["/stock-admin", "/internal", "/old-checkout"], when: { path: "/robots.txt" }, note: "The paths robots.txt names join this list once you have read it." },
            },
          ],
          replies: [
            { when: { path: "/" }, status: 200, title: "OK", lines: ["Fernway Bikes", "Links: /bikes, /servicing, /contact"], note: "The home page. It links to the shop, servicing and contact pages, and nothing else." },
            {
              when: { path: "/robots.txt" },
              status: 200,
              title: "OK",
              lines: ["User-agent: *", "Disallow: /stock-admin", "Disallow: /internal", "Disallow: /old-checkout"],
              note: "robots.txt asks search engines to skip these paths, and so tells everyone else where they are. All three are now in your list of paths above.",
              needed: true,
            },
            {
              when: { path: "/stock-admin" },
              status: 200,
              title: "OK",
              lines: ["Fernway stock tool", "Signed in as: nobody (no login asked)", "Edit stock levels · Edit prices"],
              note: "Open to anyone, with no login. Nothing links to it, but robots.txt and the comment both point at it.",
              needed: true,
            },
            {
              when: { path: "/internal" },
              status: 403,
              title: "Forbidden",
              lines: ["Staff only. Sign in with a staff account."],
              note: "Forbidden: the path exists, and the server refused you. That is access control doing its job.",
              needed: true,
            },
            {
              when: { path: "/old-checkout" },
              status: 404,
              title: "Not Found",
              lines: ["Nothing here."],
              note: "Not found: the old checkout has gone. Only robots.txt still names it.",
              needed: true,
            },
          ],
          fallback: { status: 404, title: "Not Found", lines: ["Nothing here."], note: "Nothing at that path." },
          hints: [
            "Start with /robots.txt: it lists the paths Fernway would rather search engines skipped. Then send each path it names and read the status code.",
            "robots.txt adds the other paths to the list. Send every one it names, not only the first. 200 means it opened, 403 that it is there but refused you, 404 that nothing is there.",
          ],
          solved: "Every path robots.txt names, checked: one wide open, one refused, one gone. Only the status codes tell them apart.",
        },
        {
          kind: "pickAll",
          id: "map",
          title: "What the replies prove",
          prompt: "Five things your team might write down from those replies. Pick every one the replies prove.",
          options: [
            { text: "/stock-admin opens for anyone, with no login", correct: true, reason: "It answered 200 and showed the stock tool, signed in as nobody." },
            { text: "/internal is open to anyone", reason: "It answered 403 Forbidden: the path is there, and the server refused you." },
            { text: "robots.txt points anyone straight at the staff paths", correct: true, reason: "It lists /stock-admin and /internal for anyone who reads it. It hides nothing." },
            { text: "The old checkout is still running at /old-checkout", reason: "It answered 404 Not Found: it has gone. Only robots.txt still names it." },
            { text: "Anyone who finds the stock tool could change what bikes cost", correct: true, reason: "Its page offers Edit prices, and it asked for no login." },
          ],
          hints: [
            "Go back to each reply's status code: 200 opened, 403 refused, 404 gone. And read what the stock tool's page offered.",
            "Match each claim to one reply. Open needs a 200, and still running needs one too. For the claims about robots.txt and the bike prices, read the words in the replies, not only the status codes.",
          ],
        },
      ],
    },
    {
      title: "Test what the checkout trusts",
      minutes: 9,
      summary: "Send a test order, change the price, the coupon and the header one at a time, then pick the fix.",
      goal: "Stage 3 · Test what the checkout trusts. Send your test order unchanged, then change one value at a time and read what the server does. Then pick the fix that closes what you find.",
      parts: [
        {
          kind: "probe",
          id: "order",
          title: "What does the checkout trust?",
          prompt: "Your test account tester01 is buying one Trailhead 29er, priced 849.00. Send the order unchanged first, to see what normal looks like. Then change one value at a time, and find out which values the server trusts and which it checks.",
          host: "staging.fernwaybikes.range",
          method: "POST",
          path: "/api/order",
          fields: [
            { key: "unitPrice", label: "unitPrice", options: ["849.00", "1.00"] },
            { key: "couponPct", label: "couponPct", options: ["0", "100"] },
            { key: "role", label: "X-Role (header)", options: ["customer", "staff"] },
          ],
          replies: [
            {
              when: START,
              status: 200,
              title: "OK",
              lines: ["Order FW-T-1041 placed (test account tester01)", "Trailhead 29er x 1 at 849.00", "Total: 849.00"],
              note: "Your baseline: the real price, no coupon, no discount. Now change one value at a time.",
              needed: true,
            },
            {
              when: { ...START, unitPrice: "1.00" },
              status: 200,
              title: "OK",
              lines: ["Order FW-T-1042 placed (test account tester01)", "Trailhead 29er x 1 at 1.00", "Total: 1.00"],
              note: "The server charged the price your request sent. It trusts the client with the price.",
              needed: true,
            },
            {
              when: { ...START, couponPct: "100" },
              status: 400,
              title: "Bad Request",
              lines: ["Coupon refused: there is no 100% coupon on this account", "Nothing was ordered"],
              note: "The server checked the coupon against its own list and refused it. It does not trust this value, which is how all of them should work.",
              needed: true,
            },
            {
              when: { ...START, role: "staff" },
              status: 200,
              title: "OK",
              lines: ["Order FW-T-1043 placed (test account tester01)", "Staff discount: 30% off", "Total: 594.30"],
              note: "A header you set yourself made a customer account staff. The server trusts the client with the role.",
              needed: true,
            },
          ],
          fallback: { status: 200, title: "OK", lines: ["Order placed"], note: "Change one value at a time to see which one the server trusts." },
          oneAtATime: "Change one value at a time. Put the others back to their starting values first, or the reply cannot tell you which change did it.",
          hints: [
            "Send it once unchanged. Then try each value on its own (the price, then the coupon, then the header), putting the others back each time.",
            "Each time, compare the reply with the one to the unchanged order. If the order went through on your terms, the server believed what you sent. If it was turned down, the server checked it against something of its own.",
          ],
          solved: "The price and the role are trusted; the coupon is checked. So the server already knows how to do it right.",
          recap: [
            "FW-T-1041: the baseline order, total 849.00",
            "FW-T-1042: unitPrice 1.00 charged as sent, total 1.00 (price trusted)",
            "Coupon 100% refused by the server, nothing ordered (coupon checked)",
            "FW-T-1043: X-Role staff gave the 30% staff discount, total 594.30 (role trusted)",
          ],
        },
        {
          kind: "pick",
          id: "fix",
          title: "The fix",
          prompt: "Megan's developer offers these fixes for the checkout. Which one closes both the price and the staff discount?",
          options: [
            { text: "Make the price box read-only on the page, and hide the X-Role header in the shop's script", reason: "You changed the request, not the page. Read-only and hidden change nothing about what can be sent." },
            { text: "Refuse any order where unitPrice is under 1.00", reason: "Your order went through at 1.00 already. Any rule on a price the client sends can be dodged; the server must not read it from the request at all." },
            {
              text: "Look up the price from the bike's id on the server, and decide who is staff from the signed-in account, ignoring any price or role the request sends",
              correct: true,
              reason: "The server works the truth out for itself every time, as it already does for coupons.",
            },
          ],
          hints: [
            "Which value did the server get right? Ask how it handled that one, and whether each fix does the same for the price and the role.",
            "Look back at your replies for the value the server would not accept, and ask where it looked that up. Then find the fix that treats both of the other values that way.",
          ],
        },
      ],
    },
    {
      title: "Write the finding",
      minutes: 7,
      summary: "Write the finding for Megan: every leak and trusted value, the fix, and how the testing was done.",
      goal: "Stage 4 · Write the finding. Build the finding for Megan from six slots, one choice each: what the page gives away, the stock tool, the price, the staff discount, the fix, and how the testing was done.",
      parts: [
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go.",
          to: "Megan Hughes, Online Shop Manager, Fernway Bikes",
          subject: "Finding: staging.fernwaybikes.range",
          greeting: "Hi Megan,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "What the home page gives away",
              options: [
                { text: "(Leave it out: customers never see the page source.)", leaveOut: true, reason: "Anyone can read the page source, as you did. A leak nobody writes down is never fixed." },
                {
                  text: "Your home page sends every visitor your software versions (nginx/1.18.0, Express 4.17.1), a comment pointing to /stock-admin, and a stock system key in its script. Remove the version headers and the comment, and change the key and keep it on the server.",
                  correct: true,
                  reason: "Exact about what leaks, and says what to do about each one.",
                },
                { text: "Your home page has some leaks in it. A visitor who knows where to look could learn several things about your systems that they should not, and some of those could help an attacker later on. We suggest that the team goes through the page carefully and takes out anything that does not need to be there.", reason: "Too vague to act on. Name each one, so the team can find it and fix it." },
              ],
            },
            {
              label: "The stock tool",
              options: [
                {
                  text: "/stock-admin, listed in robots.txt, opens with no login and offers Edit prices. Put it behind a staff login now: until then, anyone could change what bikes cost.",
                  correct: true,
                  reason: "What was proved, why it matters, and what to do first.",
                },
                { text: "/stock-admin and /internal, both listed in robots.txt, are open to anyone with no login. Put both of them behind a staff login now: until then, anyone could change what bikes cost.", reason: "/internal answered 403 Forbidden: it refused you. Report only what the replies proved." },
                { text: "Take /stock-admin out of robots.txt, so nobody can find it. The tool itself can stay as it is: with that line gone, a stranger has no way to learn that the page is there, so it does not need a login.", reason: "The comment names it too, and anyone can guess a path. Hiding a door does not lock it: it needs a login." },
              ],
            },
            {
              label: "The price",
              options: [
                { text: "(Leave it out: it was only staging.)", leaveOut: true, reason: "Staging is the copy of what goes live next month. The same checkout would take real orders." },
                { text: "The checkout can be tricked with coupons: a customer can send any code they like, and the server takes the money off without checking it. Check each coupon on the server before the new shop opens, because it decides what a customer pays.", reason: "The coupon was the one value the server checked. Report what happened, not what might." },
                {
                  text: "The order request carries its own price, and the server charges it: tester01 bought a Trailhead 29er priced 849.00 for 1.00 (order FW-T-1042). Coupons, by contrast, are checked properly.",
                  correct: true,
                  reason: "What was sent, what the server did, the order to find, and the part that already works.",
                },
              ],
            },
            {
              label: "The staff discount",
              options: [
                { text: "Staff get a 30% discount at the checkout, and the server takes it off the total by itself whenever a member of staff places an order.", reason: "That is how it should work for real staff. The finding is that a customer account got it by setting a header." },
                { text: "Anyone could make themselves an admin by changing the X-Role header, and then run the whole shop (order FW-T-1043, total 594.30).", reason: "Nobody tested admin: the test showed the staff discount. Never claim more than you proved." },
                {
                  text: "Setting the X-Role header to staff gave a customer test account the 30% staff discount (order FW-T-1043, total 594.30).",
                  correct: true,
                  reason: "The header, what it did, and the order that proves it.",
                },
              ],
            },
            {
              label: "The fix",
              options: [
                {
                  text: "Have the server look up each price from the bike's id and decide who is staff from the signed-in account, ignoring any price or role the request sends, as it already does for coupons.",
                  correct: true,
                  reason: "One fix for both holes, and it follows a pattern the shop already uses.",
                },
                { text: "Make the price box read-only, hide the X-Role header in the shop's script, and check both of them on the page before the order is sent, so that a customer has no way to change what they pay or who they are.", reason: "The request is changed after it leaves the page. Read-only and hidden change nothing about what can be sent." },
                { text: "Block any order with a total under 100.00.", reason: "A tester just sends 101.00 instead. The server must not take the price from the request at all." },
              ],
            },
            {
              label: "How the testing was done",
              options: [
                { text: "We tested on staging with our test account tester01, and then checked the live shop with the same account, to be sure it behaves the same. Please clear the test orders from both.", reason: "That did not happen, and the live shop was out of scope. A finding says only what was done." },
                {
                  text: "Every test ran on staging with our test account tester01. Please clear test orders FW-T-1041 to FW-T-1043; nothing touched the live shop or any other customer.",
                  correct: true,
                  reason: "What was done, inside the scope, and the clean-up Megan asked for.",
                },
                { text: "(Leave it out: Megan knows what the scope was.)", leaveOut: true, reason: "Megan asked for the test orders to be listed, and saying how the testing was done is what lets her trust the finding." },
              ],
            },
          ],
          hints: [
            "Megan needs each finding exact enough to fix: what the page leaks, the open stock tool, the trusted price, the trusted header, one fix for both, and how the testing was done.",
            "Check every status code, order number and total against the replies you saw. Look out for a line that says a refused page was open, and for one that forgets something Megan asked you to list.",
          ],
          solved: "That is a finding Megan's developers can fix before launch, and check.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "Ravi said the comment and the key were safe because customers never see them. Why were they not?",
      idea: "Reading responses",
      options: [
        { text: "Because the shop was on staging, which is less protected than the live shop.", reason: "Staging made no difference. The live page would send the same comment and key." },
        { text: "Because view source only works for testers with special tools.", reason: "View source is in every browser, for anyone. No tool is needed." },
        {
          text: "The browser is sent the whole response, comments and scripts included, so anyone can read it with view source.",
          correct: true,
          reason: "Right. On screen or not, everything in the response is public.",
        },
        { text: "Because comments are run as code by the browser.", reason: "Comments are never run. The problem is that they are sent, and anyone can read them." },
      ],
    },
    {
      q: "Fernway's robots.txt listed /stock-admin. What did that do for the shop's security?",
      idea: "Mapping the attack surface",
      options: [
        {
          text: "Nothing good: it asked search engines to skip the path, and told everyone else where it was.",
          correct: true,
          reason: "Right. robots.txt is public. It advertises paths; it never protects them.",
        },
        { text: "It kept the stock tool safe from anyone who uses a search engine.", reason: "Anyone can read robots.txt directly, as you did. It is a signpost, not a lock." },
        { text: "It blocked any visitor whose browser respects robots.txt.", reason: "Browsers do not follow robots.txt at all; only polite search engines do." },
        { text: "It made no difference, because the path was missing from the home page links anyway.", reason: "Unlinked is not hidden, and robots.txt made it worse: it named the path for anyone." },
      ],
    },
    {
      q: "/internal answered 403 and /stock-admin answered 200. Why did only one go in the finding?",
      idea: "Status codes",
      options: [
        { text: "403 means the page is broken, so there is nothing to report yet.", reason: "403 means forbidden: the page is there and refused you. Nothing is broken." },
        { text: "Both should have gone in: any staff path a stranger can name is a finding.", reason: "Naming a path is not the finding. A path that refuses you is doing its job." },
        { text: "200 only means the request arrived, so the stock tool needed more tests first.", reason: "200 means it opened and sent the page. The stock tool showed itself, signed in as nobody." },
        {
          text: "403 Forbidden is the server refusing you, as it should; 200 meant the stock tool opened for anyone.",
          correct: true,
          reason: "Right. The status code is the server telling you what it decided.",
        },
      ],
    },
    {
      q: "You set unitPrice to 1.00 and the order went through. Why could you change it at all?",
      idea: "The client controls the request",
      options: [
        { text: "The staging site has a bug that the live shop will not have.", reason: "Nothing says the live shop is different. The checkout reads the price from the request on both." },
        {
          text: "The request leaves your browser, which you control, so every value in it can be changed before it is sent.",
          correct: true,
          reason: "Right. Price, coupon, header: the client sends them all, so the server can trust none of them.",
        },
        { text: "Only hidden fields can be changed, and unitPrice was hidden.", reason: "Hidden or shown makes no difference. You control the whole request." },
        { text: "Because the staff role was switched on at the same time.", reason: "One change at a time: the price changed while the role stayed customer." },
      ],
    },
    {
      q: "The coupon was refused, but the price and the role were trusted. What does the coupon show Fernway's developers?",
      idea: "Decide on the server",
      options: [
        { text: "That coupons are the only value worth checking on the server.", reason: "Every value that matters must be checked: price, role, coupon, quantity." },
        { text: "That 100% coupons should be removed from the shop.", reason: "There was no 100% coupon. The point is that the server checked its own list." },
        {
          text: "The server already works out coupons for itself. Prices and roles need the same: decided on the server, never taken from the request.",
          correct: true,
          reason: "Right. The fix is the pattern the coupon already follows.",
        },
        { text: "That the price was fine, because a coupon can lower it anyway.", reason: "Coupons are checked; the price was not. A customer set their own price." },
      ],
    },
  ],
  debrief: {
    flag: "flag{client_never_decides}",
    summary:
      "You read everything the home page gave away, followed robots.txt to an open stock tool, proved the checkout trusts the price and a header but checks coupons, and gave Megan a finding with one fix for both and the clean-up she asked for.",
    talk: [
      "Ravi thought what is not on screen is private. Where else might a site send more than it shows?",
      "The coupon was checked properly but the price was not. Why might one team get one right and miss the other?",
      "You placed test orders to prove two holes. When is one more test worth it, and when is it one too many?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 1, 2] },
};
