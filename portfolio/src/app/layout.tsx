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
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://resume1-pi-mauve.vercel.app"
  ),
  title: "Rehan Khan: 3D Systems, Hardware, and Web Apps",
  description:
    "Interactive 3D portfolio by Rehan Khan featuring an exploded laptop hero, a spatial contact-sheet archive, case studies, and ESP32 bench notes.",
  openGraph: {
    type: "website",
    title: "Rehan Khan: 3D Systems, Hardware, and Web Apps",
    description:
      "Interactive 3D portfolio featuring an exploded laptop hero, spatial archive, case studies, and hardware bench notes.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Rehan Khan portfolio preview showing dark studio typography and disciplines",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rehan Khan: 3D Systems, Hardware, and Web Apps",
    description:
      "Interactive 3D portfolio featuring an exploded laptop hero, spatial archive, case studies, and hardware bench notes.",
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0c0d0a",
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
