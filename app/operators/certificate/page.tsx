import type { Metadata } from "next";
import CourseCertificateScreen from "@/app/components/CourseCertificateScreen";

/**
 * /operators/certificate: the Cyber Ops certificate of completion, for a learner
 * whose account the server shows has finished the whole course
 * (app/lib/courseCertificate.ts). Anyone without one goes back to the
 * course home.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your certificate | Cyber Ops",
  robots: { index: false, follow: false },
};

export default function CertificatePage() {
  return <CourseCertificateScreen course="ops" />;
}
