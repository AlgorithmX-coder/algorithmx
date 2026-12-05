import type { Metadata } from "next";
import type { ReactNode } from "react";

/* Every /corporate page carries the Cyber Secured shield in the browser tab. */
export const metadata: Metadata = {
  icons: { icon: "/cyber-secured/icon.svg" },
};

export default function CorporateLayout({ children }: { children: ReactNode }) {
  return children;
}
