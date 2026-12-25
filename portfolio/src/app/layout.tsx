import type { Metadata, Viewport } from "next";
import { Host_Grotesk, IBM_Plex_Mono } from "next/font/google";
import ScreenTransitionProvider from "@/components/ScreenTransitionProvider";
import "./globals.css";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-host-grotesk",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rehan Khan: 3D, IoT, Web, and Field Notes",
  description:
    "Interactive portfolio by Rehan Khan featuring a 3D orbital entrance, a spatial contact-sheet archive, full-screen case studies, and hardware bench notes.",
};

export const viewport: Viewport = {
  themeColor: "#171813",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${hostGrotesk.variable} ${ibmPlexMono.variable}`}
    >
      <body className="bg-[var(--paper)] font-sans text-[var(--olive-ink)] antialiased selection:bg-[var(--accent-lime)] selection:text-[var(--olive-ink)]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ScreenTransitionProvider>{children}</ScreenTransitionProvider>
      </body>
    </html>
  );
}
