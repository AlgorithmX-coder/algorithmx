import Script from "next/script";

/**
 * Plausible Analytics - lightweight, privacy-friendly, GDPR-compliant.
 * No cookies, no PII, no compliance work to use it on a kids' site
 * (huge upside for a £99 product targeting children under 13).
 *
 * Two ways to load it, newest first:
 *
 *  - NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID (e.g. "pa-NDijM5rUwjuU_4LmmyX7G"): the
 *    per-site script Plausible has issued since October 2025. Its id is
 *    shown under Site settings > Site installation and is meant to sit in
 *    public HTML, so it is not a secret. The inline line is Plausible's own
 *    snippet: a queue stub so goals fired before the script lands are
 *    replayed, then plausible.init(). The same script reports every
 *    hostname it runs on (algorithmx.io and algorithmx.co.uk) into the one
 *    site; Plausible records the hostname for filtering.
 *
 *  - NEXT_PUBLIC_PLAUSIBLE_DOMAIN only: the older data-domain script, kept
 *    so nothing breaks if the id is missing. The domain variable is also
 *    read server-side as the Stats API site_id (app/lib/plausibleStats.ts),
 *    so set it in both cases.
 *
 * Neither renders unless its variable is set, so dev runs without the env
 * vars do not ship the script. Custom events (app/lib/plausible.ts) work the
 * same way with both: window.plausible(name, { props, revenue }).
 */
export default function PlausibleScript() {
  const scriptId = process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID;
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

  if (scriptId && /^pa-[A-Za-z0-9_-]+$/.test(scriptId)) {
    return (
      <>
        <Script strategy="afterInteractive" src={`https://plausible.io/js/${scriptId}.js`} />
        <Script id="plausible-init" strategy="afterInteractive">
          {"window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()"}
        </Script>
      </>
    );
  }

  if (!domain) return null;
  return (
    <Script
      strategy="afterInteractive"
      data-domain={domain}
      src="https://plausible.io/js/script.js"
    />
  );
}
