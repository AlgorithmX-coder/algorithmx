import type { Metadata } from "next";
import CourseCertificateScreen from "@/app/components/CourseCertificateScreen";

/**
 * /explorers/certificate: the Cyber Explorers certificate of completion, for a learner
 * whose account the server shows has finished the whole course
 * (app/lib/courseCertificate.ts). Anyone without one goes back to the
 * course home.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your certificate | Cyber Explorers",
  robots: { index: false, follow: false },
};

export default function CertificatePage() {
  return <CourseCertificateScreen course="explorers" />;
}
