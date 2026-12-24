import CertificateView from "@/app/ai-cleared/certificate/CertificateView";

/* /ai-fluent/certificate: the AI Fluent certificate screen, AXF serial.
 * ?c=earlier: for a learner with two (edition 3), the earlier course's. */
export const dynamic = "force-dynamic";

export default async function FluentCertificatePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const c = (await searchParams).c;
  return <CertificateView course="ai-fluent" which={c === "earlier" ? "earlier" : undefined} />;
}
