import CertificateView from "@/app/ai-cleared/certificate/CertificateView";

/* /cyber-awareness/certificate: the Cyber Awareness certificate screen, AXW
 * serial, for a learner who has finished every module. */
export const dynamic = "force-dynamic";

export default function AwarenessCertificatePage() {
  return <CertificateView course="cyber-awareness" />;
}
