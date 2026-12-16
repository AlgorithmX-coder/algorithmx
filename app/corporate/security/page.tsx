import type { Metadata } from "next";
import CorporateSubpage from "../CorporateSubpage";

/**
 * /corporate/security - the one page a buyer's procurement or IT team asks
 * for: where the data is, who processes it, how long it is kept, how a
 * person gets in, and what happens when something goes wrong. Facts only;
 * every claim here is something the firm can check and something the code
 * or a contract actually does.
 */
export const metadata: Metadata = {
  title: "Security and data handling | Cyber Secured by AlgorithmX",
  description:
    "Where Cyber Secured keeps a company's data, who processes it, how long it is kept, how people sign in, and how an incident is handled. The page a procurement team asks for.",
  alternates: { canonical: "https://algorithmx.io/corporate/security" },
  openGraph: {
    title: "Security and data handling at AlgorithmX",
    description: "Hosting, sub-processors, retention, access and incident handling for Cyber Secured.",
    url: "https://algorithmx.io/corporate/security",
    siteName: "AlgorithmX",
    type: "article",
    images: [{ url: "https://algorithmx.io/corporate/og.png", width: 1200, height: 630, alt: "Attacks change daily. We have your firm covered. Cyber Secured by AlgorithmX: AI Cleared, AI Fluent and Cyber Awareness for every member of staff." }],
  },
};

export default function SecurityPage() {
  return (
    <CorporateSubpage
      eyebrow="// Security · how the courses handle a company's data"
      title={<>What we hold, where it lives, <span className="corp-sub-grad">and who can see it.</span></>}
      lede="A company that puts its staff through Cyber Secured gives us very little: the names and work emails of the people on its seats, the modules each of them has finished, and the score and verdict on each practice send. Practice chats are never stored; on AI Fluent, a learner can keep notes and prompts of their own. This page sets out how that is handled, in the order a procurement questionnaire asks."
      asOf="16 December 2026"
      mapsHeading="// In one line each"
      maps={[
        "The application and the database run in London. Prompts go to Anthropic for the reply, error reports go to Sentry's EU region, page views are counted by Plausible in the EU, and email and payments run through Resend and Stripe.",
        "Seven sub-processors, named below. The model is never trained on what a learner types.",
        "Practice data is invented by design, and our server stops a send that looks like real personal data before it reaches the model.",
        "A person's account, attempts, notes and playbook are deleted on their company's written request.",
      ]}
      sections={[
        {
          heading: "What we hold about a company and its people",
          body: (
            <>
              <p>For the company: its name, how many seats it bought and when, the email domain its team link accepts if one is set, and who staff should ask about AI if its admin sets that. For each person on a seat: their work email, the name they sign up with, the AI tool they practise on, the modules they have finished on each course, the verdict and score on each practice send, the serial number of each certificate they earn, and a record of each call to the model (who, which course, which route, when) for the daily allowance. Not the prompts they send or the replies they get: practice chats are never stored.</p>
              <p>For AI Fluent learners only: the notes they type or save from a Learn screen, and any prompt they choose to save to their personal playbook. Nothing is kept unless the learner writes or saves it. Notes and playbook belong to the learner: their company&rsquo;s admin does not see them, and they are deleted when the learner&rsquo;s account is deleted.</p>
              <p>We do not hold payment card details. Stripe takes the card on its own page and gives us a reference and an invoice.</p>
            </>
          ),
        },
        {
          heading: "Where it lives",
          body: (
            <>
              <ul>
                <li><strong>Application:</strong> Vercel, serverless functions in the London region, encrypted in transit and at rest.</li>
                <li><strong>Database:</strong> Neon Postgres in AWS London (eu-west-2), encrypted at rest, with point-in-time recovery.</li>
                <li><strong>Email:</strong> Resend sends the invites, welcomes and reminders, and any certificate email, and keeps its own log of each send.</li>
                <li><strong>Payments:</strong> Stripe holds the card and the invoice under its own PCI DSS Level 1 certification.</li>
                <li><strong>Errors:</strong> Sentry&rsquo;s EU region (Frankfurt) receives error reports. Request bodies, cookies and sign-in headers are removed before a report is sent.</li>
              </ul>
            </>
          ),
        },
        {
          heading: "The model, and what it sees",
          body: (
            <>
              <p>Every practice send and every reply in the sandbox runs on Anthropic&rsquo;s Claude through its commercial API. Under those terms Anthropic does not use inputs or outputs to train its models. Its <a href="https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data">data retention page</a> says it deletes API inputs and outputs within 30 days of receiving or producing them, with exceptions: if its automated safety systems flag a send as breaking its Usage Policy, it may keep the inputs and outputs for up to 2 years and the safety scores for up to 7 years, and it may keep data for longer where the law requires. We send the learner&rsquo;s prompt, on AI Fluent the earlier prompts and replies of the same practice chat, the invented practice documents, and the name of the invented company the practice is set in, so the reply reads naturally. We do not add the learner&rsquo;s name or email, their company&rsquo;s name, the register, or any real client document.</p>
              <p>The sandbox is built so that real data should never reach the model: every practice uses invented companies, people and figures, and before any send goes to the model, a rules layer on our server checks it and halts one that looks like a real email address, mobile number, National Insurance number, sort code, account number or card number. The learner is told why, and the halted send never reaches the model.</p>
              <p>Each person has a daily allowance of model calls; past it the course carries on with its rules-based grading until the next day. That is what stops a runaway session or a script from spending without limit.</p>
            </>
          ),
        },
        {
          heading: "Sub-processors",
          body: (
            <>
              <p>Seven organisations process data on our behalf, each under its own data processing terms. We tell admins before adding one.</p>
              <ul>
                <li><strong>Vercel Inc.</strong> Hosting and serverless compute, London region.</li>
                <li><strong>Neon Inc.</strong> The Postgres database, AWS London.</li>
                <li><strong>Anthropic PBC.</strong> The model behind the grader and the simulator replies, under its commercial terms: no training on inputs; inputs and outputs deleted within 30 days, except that a send flagged as breaking its Usage Policy may be kept for up to 2 years, its safety scores for up to 7 years, and data for longer where the law requires.</li>
                <li><strong>Resend Inc.</strong> Transactional email.</li>
                <li><strong>Stripe Payments UK Ltd.</strong> Card payments, invoices and VAT receipts. The company&rsquo;s billing contact and VAT number are held by Stripe under its own terms.</li>
                <li><strong>Functional Software Inc. (Sentry).</strong> Error reports, in its EU region (ingest.de.sentry.io). Request bodies, cookies and sign-in headers are removed before a report is sent.</li>
                <li><strong>Plausible Insights OÜ (Plausible Analytics).</strong> Page-view analytics, hosted and stored in the EU. It sets no cookies and records the page address, the referring site, the browser, operating system and device type, how far the page was read, and the visitor&rsquo;s country, region and city. It does not store IP addresses.</li>
              </ul>
              <p>Plausible counts page views without cookies and keeps no IP address or lasting identifier for a visitor.</p>
            </>
          ),
        },
        {
          heading: "How people get in",
          body: (
            <>
              <ul>
                <li>A learner reaches the course in one of two ways. An invite link sent to the work email their company&rsquo;s admin entered claims one seat, once; after that nobody else can use it. Or the company&rsquo;s shared team link gives a seat to each person who signs in with it until the seats run out, and, where an email domain is set for it, only to addresses at that domain.</li>
                <li>Sign-in is email and password: at least eight characters with a capital and a symbol, hashed with bcrypt, sessions signed with a server-side secret. A password reset is an emailed link that expires after an hour.</li>
                <li>An admin sees only their own company: the team register, the team link and who staff should ask about AI. Staff at AlgorithmX reach every company through a separate console that checks a staff flag on every request.</li>
                <li>Production secrets are kept in Vercel&rsquo;s encrypted environment store, and no key is written in the code.</li>
              </ul>
            </>
          ),
        },
        {
          heading: "How long we keep it, and how to have it removed",
          body: (
            <>
              <ul>
                <li><strong>The company, its seats and its people&rsquo;s progress, notes and playbooks:</strong> kept while the company is a customer, and after that until it asks us to delete them. We do not delete them automatically at present.</li>
                <li><strong>Certificates:</strong> AI Cleared, AI Fluent and Cyber Awareness each give everyone who finishes the course a completion certificate with its own unique serial number. The completion shows on the company&rsquo;s team register, and the serial is kept with the person&rsquo;s record.</li>
                <li><strong>Model call records:</strong> who called the model, on which course and route, and when, kept to enforce the daily allowance until the person&rsquo;s account is deleted. Never the content.</li>
                <li><strong>Deletion on request:</strong> a company&rsquo;s admin writes to <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a> naming the person. We delete the account, their attempts, notes, playbook, certificates and model call records within thirty days and mark the seat on the register as removed. A company leaving us has the whole company deleted the same way.</li>
              </ul>
            </>
          ),
        },
        {
          heading: "When something goes wrong",
          body: (
            <>
              <p>A payment that did not set a company up, or an invite, welcome or certificate email that did not send, raises an alert to AlgorithmX straight away, and errors in the application are reported to Sentry. Where an incident involves a company&rsquo;s personal data, we tell the company&rsquo;s admin without undue delay, with what happened, what data was involved and what we have done, so the company can meet its own duty to the ICO.</p>
              <p>Every change to the application goes through a pull request with automated type checks, unit tests and a full play-through of all three courses before it reaches production. Deploys are atomic and can be rolled back in one step.</p>
            </>
          ),
        },
        {
          heading: "What we do not do",
          body: (
            <>
              <ul>
                <li>We do not sell, share or use a company&rsquo;s data for anything but running the courses for that company.</li>
                <li>We do not use learner prompts to train anything, ours or anyone else&rsquo;s.</li>
                <li>We place no advertising or tracking cookies. The only cookies a company&rsquo;s staff are given are the ones that keep them signed in, and the one that opens the site while it is in preview.</li>
                <li>We do not hold card numbers, and we never ask a learner for anything about a real client.</li>
              </ul>
              <p>Questions from a procurement or security team go to <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a>.</p>
            </>
          ),
        },
      ]}
    />
  );
}
