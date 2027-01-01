import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Space_Grotesk, DM_Sans } from "next/font/google";
import BackStep from "./components/back-step/BackStep";
import OpenAtTop from "./components/OpenAtTop";
import DevFpsCounter from "./components/DevFpsCounter";
import PlausibleScript from "./components/PlausibleScript";
import TapTracking from "./components/TapTracking";
import "./globals.css";
import StyledJsxRegistry from "./StyledJsxRegistry";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Inter as display font for the redesigned `/landing-v2` cinematic
// landing. Other routes continue using Geist via `--font-geist-sans`.
const inter = Inter({
  variable: "--font-inter",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  display: "swap",
});

// Space Grotesk + DM Sans power the family dashboard (and the
// auth/dashboard cyber surfaces that reference them). They were
// previously named in inline font-family strings but never loaded, so
// those surfaces silently fell back to system-ui. Loading them here as
// CSS variables makes the intended typography real app-wide.
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  /* Resolves every relative metadata URL (Open Graph and Twitter images,
   * canonicals) against the live domain, on every route. Without it Next
   * falls back to localhost or the deployment URL. */
  metadataBase: new URL("https://algorithmx.io"),
  title: "AlgorithmX - Cyber and AI Skills for Every Age",
  description: "Cyber and AI skills for people, schools and companies. Interactive cybersecurity courses from age 6 to adult, plus AI training for every member of staff. UK-based and aligned with NCSC guidance.",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "AlgorithmX - Cyber and AI Skills for Every Age",
    description: "Cyber and AI skills for people, schools and companies. Interactive cybersecurity courses from age 6 to adult, plus AI training for every member of staff. UK-based and aligned with NCSC guidance.",
    type: "website",
    url: "https://algorithmx.io",
    siteName: "AlgorithmX",
    locale: "en_GB",
  },
  /* The image comes from app/opengraph-image.tsx; Next copies the Open
   * Graph title, description and image into the Twitter card. */
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${inter.variable} ${spaceGrotesk.variable} ${dmSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* The App Router does not server-render styled-jsx without this.
            Everything that uses it goes inside; the scripts below do not. */}
        <StyledJsxRegistry>{children}</StyledJsxRegistry>
        {/* "Back to home" on the public pages only; the list is in back-step/backStepRules.ts. */}
        <BackStep />
        {/* Every page opens at its top, not where the last one was scrolled to. */}
        <OpenAtTop />
        <PlausibleScript />
        {/* Counts taps on the public marketing pages; the list is in lib/tapTracking.ts. */}
        <TapTracking />
        <DevFpsCounter />
      </body>
    </html>
  );
}
