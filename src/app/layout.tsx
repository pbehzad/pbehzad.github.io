import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google";
import "./fonts.css";
import "./globals.css";
import "./ui/ui.css";
import "./ui/shell.css";
import "./ui/crt.css";
import "./ui/home.css";
import "./ui/index.css";
import "./ui/page.css";
import "./ui/article.css";
import "./ui/metal.css";
import { SITE_NAME, SITE_URL } from "./seo/site";
import { MetalBackground } from "./ui/MetalBackground";

// Public typefaces, downloaded and self-hosted by next/font at build time.
// The three IBM Plex families each have one voice (see the type system in
// ui.css): Serif for the work (titles, introductions, reading text), Sans
// for the site (menu, navigation, headings within texts), Mono for the
// archive (the brand, labels, dates, metadata). latin-ext (Dvořák, Łódź)
// loads on demand through its unicode-range.
//
// next/font preloads every file it declares, on every page, so the faces
// are grouped by need. Serif Light and Regular and Mono Regular and Medium
// are above the fold on every page, so they are preloaded. Serif Bold, the
// Serif italic and every Sans weight appear only in some places, so they
// are declared without preload and a page downloads them only if it uses
// them. ui.css names each group through its own variable.
const plexSerif = IBM_Plex_Serif({
  subsets: ["latin"],
  weight: ["300", "400"],
  display: "swap",
  variable: "--font-plex-serif",
});

const plexSerifBold = IBM_Plex_Serif({
  subsets: ["latin"],
  weight: ["700"],
  display: "swap",
  preload: false,
  variable: "--font-plex-serif-bold",
});

const plexSerifItalic = IBM_Plex_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic"],
  display: "swap",
  preload: false,
  variable: "--font-plex-serif-italic",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["300", "500", "700"],
  display: "swap",
  preload: false,
  variable: "--font-plex-sans",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex-mono",
});

const FONT_VARIABLES = [plexSerif, plexSerifBold, plexSerifItalic, plexSans, plexMono]
  .map((font) => font.variable)
  .join(" ");

// No `alternates` here: a canonical URL set in the layout would be inherited
// by every page that does not set its own. Each public route sets its own.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: "Parham Behzad is a composer exploring emergent musical systems, ecological sound practices, and participatory performance.",
  // Icons come from the file conventions in this folder: icon.svg (the menu
  // control's glass droplet), and favicon.ico and apple-icon.png rendered
  // from it.
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#090a09",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={FONT_VARIABLES}>
      <body className="antialiased">
        <MetalBackground />
        {children}
      </body>
    </html>
  );
}
