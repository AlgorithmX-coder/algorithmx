import type { Metadata } from "next";
import CorporateSubpage from "../CorporateSubpage";

/**
 * /corporate/eu-ai-act - the AI literacy duty in Article 4 of the EU AI Act,
 * in plain English for a UK firm, and how a training register answers it.
 * The reading is dated on the page; check it at each refresh of the course.
 */
export const metadata: Metadata = {
  title: "EU AI Act Article 4: the AI literacy duty for firms | Cyber Secured by AlgorithmX",
  description:
    "Article 4 of the EU AI Act asks companies that deploy AI to take measures to support their staff's AI literacy. It was softened in July 2026 and no longer sets a level. What it asks, whether it reaches a UK company, what a good record looks like, and where Cyber Secured fits.",
  alternates: { canonical: "https://algorithmx.io/corporate/eu-ai-act" },
  openGraph: {
    title: "EU AI Act Article 4: the AI literacy duty, in plain English",
    description: "What the duty asks of a company that uses Copilot, ChatGPT, Gemini or Claude since it was softened in July 2026, and what a good record looks like.",
    url: "https://algorithmx.io/corporate/eu-ai-act",
    siteName: "AlgorithmX",
    type: "article",
    images: [{ url: "https://algorithmx.io/corporate/og.png", width: 1200, height: 630, alt: "Attacks change daily. We have your firm covered. Cyber Secured by AlgorithmX: AI Cleared, AI Fluent and Cyber Awareness for every member of staff." }],
  },
};

export default function EuAiActPage() {
  return (
    <CorporateSubpage
      eyebrow="// Regulation · EU AI Act, Article 4"
      title={<>The AI literacy duty, <span className="corp-sub-grad">in plain English.</span></>}
      lede="Since 2 February 2025, companies that deploy AI systems have had a duty under Article 4 of the EU AI Act to take measures for their staff's AI literacy. In July 2026 the EU softened it: the duty now is to support the development of that literacy, and no particular level is required. Here is what that asks of a UK company that uses Copilot, ChatGPT, Gemini or Claude, and what a good record of it looks like."
      asOf="16 December 2026"
      sections={[
        {
          heading: "What Article 4 says",
          body: (
            <>
              <p>Article 4 was amended in July 2026 by the Digital Omnibus on AI, and the change softened the duty. Providers and deployers of AI systems &ldquo;shall take measures to support the development of AI literacy of their staff and other persons dealing with the operation and use of AI systems on their behalf&rdquo;. They do so taking into account those people&rsquo;s technical knowledge, experience, education and training, the context the AI systems are used in, and the people the systems are used on. The amended text then says: &ldquo;This obligation does not require providers or deployers to guarantee any specific level of AI literacy of any individual.&rdquo;</p>
              <p>Before July 2026 the Article asked for measures to ensure, to their best extent, a sufficient level of AI literacy. The word &ldquo;sufficient&rdquo; has gone, and with it any level that a person must reach. The duty to take measures remains. The amended Article also asks the European Commission and the member states to support companies in meeting it, in particular smaller ones, including by publishing practical examples of how to comply.</p>
              <p>Two words carry the weight. <strong>Deployer</strong> means any organisation using an AI system under its own authority, which includes a company whose staff use a general purpose assistant for work. The Commission&rsquo;s own example is a company whose staff use ChatGPT to write advertising text or to translate: it is covered, and its staff should be told about specific risks such as hallucination. <strong>Measures</strong> means something you did, on purpose, that you can show.</p>
              <p>The amended text is on the Commission&rsquo;s <a href="https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-4">AI Act Service Desk</a>, and the Commission&rsquo;s <a href="https://digital-strategy.ec.europa.eu/en/faqs/ai-literacy-questions-answers">questions and answers on AI literacy</a> explain what changed.</p>
            </>
          ),
        },
        {
          heading: "Does it reach a UK firm?",
          body: (
            <>
              <p>The Act applies to deployers established in the EU, and to providers and deployers outside the EU where the output of the AI system is used in the EU. A UK firm with EU clients, EU offices, or staff based in an EU member state is likely to be within scope for the work that touches them.</p>
              <p>Where it does not bite directly, it arrives another way. EU clients and EU-headquartered groups are starting to ask their suppliers for evidence of AI literacy measures in the same questionnaires that already ask about Cyber Essentials and data protection training. The duty on them becomes a question to you.</p>
            </>
          ),
        },
        {
          heading: "What good measures look like",
          body: (
            <>
              <p>The Act does not prescribe a course, an hour count or a certificate, and since July 2026 it sets no level that anyone must reach. The Commission&rsquo;s questions and answers describe a proportionate approach: a general understanding of AI for everyone who uses it at work, more for people whose role or tools carry more risk, and content shaped by what staff already know and where the tools are used. Different levels of training for different people can be appropriate, so a partner drafting advice and a receptionist summarising a call need not get the same. The Commission also warns that simply asking staff to read a tool&rsquo;s instructions for use may be ineffective.</p>
              <p>In practice, that comes down to four things.</p>
              <ul>
                <li>A baseline for all staff: what the tools do with what they are given, what may and may not go in, and how to check what comes out.</li>
                <li>Role-specific depth where the risk is higher: finance, HR, legal, anyone handling personal or client data.</li>
                <li>Content matched to the actual tools, refreshed when those tools or their terms change.</li>
                <li>A record of who was trained, on what, and when.</li>
              </ul>
            </>
          ),
        },
        {
          heading: "When it started, and how it is enforced",
          body: (
            <>
              <p>The duty has applied since 2 February 2025, ahead of most of the Act. The softer wording entered into force in mid-July 2026. Since 2 August 2026 the duty has been supervised and enforced by the national market surveillance authorities in each member state, not by the EU&rsquo;s AI Office. Penalties come from each member state&rsquo;s national law rather than from the Act itself, and the Commission says any sanction must be proportionate to the individual case, taking into account how serious the breach was and whether it was intentional or negligent. It adds that action may be more likely where an incident can be traced to a lack of training and guidance.</p>
              <p>In practice the earliest consequence for most companies is contractual: a client who asks what you have done for AI literacy and does not get a clear answer.</p>
            </>
          ),
        },
        {
          heading: "What counts as evidence",
          body: (
            <>
              <p>The Commission says there is no need for a certificate, and that a company can keep an internal record of its training and other initiatives. When an auditor, a client&rsquo;s procurement team or a regulator asks what you have done, four things make the answer clear.</p>
              <ul>
                <li>A written AI use policy that names the approved tools and the rules for data.</li>
                <li>A training register: each person, the content they completed, the date and the result.</li>
                <li>Proof the content fits the tools and roles in the firm, not a generic slide deck.</li>
                <li>A refresh cadence, so the record is current rather than a one-off from the year the duty began.</li>
              </ul>
            </>
          ),
        },
      ]}
      maps={[
        "A baseline for everyone: AI Cleared's five modules on what the tools do with data, the four data classes, getting the answer without the data, verifying output, and shadow AI.",
        "Depth by role: AI Fluent's eight role desks, with scenarios and practice data from that role's own work.",
        "Content matched to the tools: every vendor fact carries the date it was verified, and the course refreshes as the tools change.",
        "The record: a team register showing who has finished each course, module by module, with a CSV download for a client questionnaire or an audit.",
      ]}
    />
  );
}
