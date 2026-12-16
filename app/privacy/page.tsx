import type { Metadata } from "next";
import ReadingRoom, { DocSection as Section } from "@/app/components/reading-room/ReadingRoom";

export const metadata: Metadata = {
  title: "Privacy Policy | AlgorithmX",
  description:
    "How AlgorithmX handles your child's data. GDPR compliant, no third-party advertising, no data sold.",
};

export default function PrivacyPage() {
  /* The round 7 reading room (landing lab r7-misc-privacy.html).

     The school sections describe what the code does, so a change to what we
     hold about a pupil, who can read it, or where it goes has to change these
     words too: pupilName.ts, classScope.ts, schoolPlaces.ts, deviceOwner.ts,
     and every route that calls a model. */
  return (
    <ReadingRoom variant="plain" route="/privacy" title="Privacy Policy" updated="Last updated: December 2026">

        <Section title="What we collect">
          <p>
            This page covers two kinds of account. Most of it is written for parents
            and guardians who sign a child up themselves. If your child uses AlgorithmX
            at school or with a youth organisation, read &ldquo;Pupils at schools and
            youth organisations&rdquo; below.
          </p>
          <p>
            When you create an AlgorithmX account, we collect only the data we need
            to deliver the course: your email address, your child&rsquo;s first
            name (or chosen avatar name), age, and your encrypted password. As your
            child plays, we store their lesson progress, badges earned, scores,
            and timestamps so they can pick up where they left off and so you can
            see how they&rsquo;re getting on from the parent dashboard.
          </p>
        </Section>

        <Section title="What we never do">
          <ul>
            <li>We do not sell your child&rsquo;s data. The only companies that handle
              any of it are the ones that help us run AlgorithmX, listed below.</li>
            <li>We do not run third-party advertising trackers on the lesson player.</li>
            <li>We do not let other users contact your child - there is no chat,
              no public profile, no social feed.</li>
            <li>
              We do not use any of your child&rsquo;s data to train AI models,
              advertise to them, or build behavioural profiles outside of the
              course itself.
            </li>
          </ul>
        </Section>

        <Section title="Where data is stored">
          <p>
            Your account and progress data are stored on UK / EU-region servers
            and protected by encryption at rest and in transit (HTTPS / TLS).
            We are working toward formal GDPR and ICO registration; in the
            meantime we follow GDPR principles by default.
          </p>
        </Section>

        <Section title="Your rights">
          <p>
            You can request a full export of your child&rsquo;s data, request that
            it be deleted, or close your account at any time by emailing{" "}
            <ContactEmail />. If you request deletion, we&rsquo;ll remove
            personally identifiable data within 30 days.
          </p>
        </Section>

        <Section title="Cookies and local storage">
          <p>
            We use a cookie to keep you signed in, and the browser&rsquo;s local
            storage to remember your child&rsquo;s in-game progress (badges, saved
            password sandbox, etc.) and settings such as sound. A teacher who works
            with more than one school has a cookie that remembers which one they were
            last looking at. We count visits to our pages without cookies. We do not
            place third-party advertising or tracking cookies.
          </p>
        </Section>

        <Section title="Children under 13">
          <p>
            Cyber Heroes Academy is designed for children aged 6–10. When a parent or
            guardian signs up, we treat the account as belonging to them: you create
            the account, you provide consent, you control the data. When a school or
            youth organisation adds a child, the account is made by that school or
            organisation, as the next section explains.
          </p>
        </Section>

        <Section title="Pupils at schools and youth organisations">
          <p>
            A school or youth organisation that holds a licence makes the accounts for
            its own pupils. It decides who is added and is in charge of its
            pupils&rsquo; information; we hold that information for it and use it only
            to run the course. Below, &ldquo;school&rdquo; means either one.
          </p>
          <p>What we hold about a pupil:</p>
          <ul>
            <li>Their first name, and their family name if the school gives it.</li>
            <li>The class they are in, and its school year if the school gives it.</li>
            <li>The colour they pick, and the three pictures they choose to sign in
              with. The pictures are stored scrambled, so nobody can read them back,
              including us.</li>
            <li>Their work in the course: weeks and activities finished, stars,
              badges, answers and reports they write as part of a lesson, and when
              they last worked.</li>
          </ul>
          <p>
            We do not ask for a pupil&rsquo;s date of birth, email address, phone number,
            home address or photograph. A pupil&rsquo;s account has no working email
            address, so nothing can be sent to them.
          </p>
          <p>Who can see it:</p>
          <ul>
            <li>A teacher sees the pupils in their own classes. Whoever holds the
              school&rsquo;s licence sees every class in that school.</li>
            <li>Other pupils in the class see each pupil&rsquo;s full name (first name,
              and family name if the school gives one) on the list they sign in from,
              so every child can find their own. Where two pupils have exactly the same
              name, a number is added. Login cards show the same name and never a
              password.</li>
            <li>Another school sees nothing.</li>
            <li>The screens our own staff use show how many pupils a school has and
              how far they have got, not who they are.</li>
          </ul>
          <p>
            Pupils cannot message each other or anybody else, and have no public page.
            What a pupil types in Cyber Heroes, Cyber Explorers or Cyber Ops is never
            sent to an AI service. Cyber Pro, which youth organisations can choose for
            older learners, has an AI tutor and note maker: what a learner types to the
            tutor, and any passage they ask it to shorten, is sent to Anthropic to write
            the reply. Their name is not sent with it.
          </p>
          <p>
            On a shared computer, a pupil&rsquo;s saved place in a game is also kept in
            that browser, under their own account, so the next pupil to sign in is not
            shown it.
          </p>
        </Section>

        <Section title="School staff">
          <p>
            For the adults at a school we hold a name, a work email address, a scrambled
            password, and the classes they run. Whoever holds the school&rsquo;s licence
            sees the name and email address of everyone on its staff, and can invite and
            remove them.
          </p>
        </Section>

        <Section title="How long schools’ information is kept">
          <ul>
            <li>If a teacher removes a pupil, that pupil&rsquo;s account and all of
              their work are deleted straight away.</li>
            <li>When a class finishes its year, its pupils can no longer sign in, and
              their work stays so the school can report on it.</li>
            <li>When a school&rsquo;s licence ends, we keep its pupils&rsquo; accounts
              for up to 90 days in case it renews.</li>
            <li>A school can ask us for a copy of its information, or to delete it, at
              any time. We delete within 30 days of being asked.</li>
          </ul>
          <p>
            If your child has an account through their school and you want to see it,
            correct it or have it deleted, ask the school first, because the account is
            theirs. If you cannot reach them, email <ContactEmail /> and we will pass it
            on.
          </p>
        </Section>

        <Section title="Companies that help us run AlgorithmX">
          <p>
            These companies handle some information for us, and only to do the job named
            here:
          </p>
          <ul>
            <li>Vercel: runs the website, from London.</li>
            <li>Plausible: counts visits to our pages and how lessons are used, such as
              how many people finish one, from servers in the EU. It uses no cookies
              and does not keep internet addresses. It is never told anyone&rsquo;s name
              or email address.</li>
            <li>Neon: holds our database, in London.</li>
            <li>Resend: sends our emails, which go to adults only.</li>
            <li>Sentry: tells us when something breaks, from servers in the EU. It is
              set not to collect names, email addresses or internet addresses.</li>
            <li>Stripe: takes card payments from adults and organisations.</li>
            <li>Anthropic: writes the AI replies in Cyber Pro and in our courses for
              adults. It is never used in Cyber Heroes, Cyber Explorers or Cyber Ops.</li>
          </ul>
        </Section>

        <Section title="Questions">
          <p>
            For privacy questions, data exports, or deletion requests, email{" "}
            <ContactEmail />.
          </p>
        </Section>
    </ReadingRoom>
  );
}

function ContactEmail() {
  return (
    <a href="mailto:support@algorithmx.co.uk">
      support@algorithmx.co.uk
    </a>
  );
}
