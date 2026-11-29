import "./globals.css";
import "./editorial.css";
import "./design-system.css";
import { Montserrat, Plus_Jakarta_Sans, Sora } from "next/font/google";
import SiteChrome from "../components/chrome/SiteChrome";
import SiteFooter from "../components/chrome/SiteFooter";
import BackgroundFX from "../components/shared/BackgroundFX";

import { OG_IMAGE } from "../lib/siteMeta";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
  preload: true,
  fallback: ["system-ui", "arial", "sans-serif"],
  adjustFontFallback: true,
  variable: "--font-sans-editorial",
});

const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-display-sora",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-body-jakarta",
});

export const metadata = {
  metadataBase: new URL("https://ieee-esprit.tn"),
  title: "IEEE ESPRIT SB",
  description:
    "IEEE ESPRIT Student Branch — innovation et excellence technologique. The largest student branch in the IEEE Tunisia Section and Region 8.",
  keywords: "IEEE, ESPRIT, Student Branch, technologie, innovation, étudiants, Tunisia",
  authors: [{ name: "IEEE ESPRIT SB" }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "IEEE ESPRIT SB",
    locale: "en_US",
    // The generated opengraph-image route exports as an extensionless file, so
    // the meta tag ends up as ".../opengraph-image?<hash>" and most crawlers
    // will not render it. A real static PNG is referenced instead.
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og.webp"],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#070825",
};

const editorialSerif = "'Cormorant Garamond', Georgia, serif";
const editorialSans = `${montserrat.style.fontFamily}, 'Montserrat', system-ui, sans-serif`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${sora.variable} ${plusJakarta.variable}`}
      style={{
        '--font-editorial': editorialSerif,
        '--font-sans-editorial': editorialSans,
        '--font-display': `var(--font-display-sora), 'Sora', system-ui, sans-serif`,
        '--font-primary': `var(--font-body-jakarta), 'Plus Jakarta Sans', system-ui, sans-serif`,
        '--font-body': `var(--font-body-jakarta), 'Plus Jakarta Sans', system-ui, sans-serif`,
        '--font-main': `var(--font-body-jakarta), 'Plus Jakarta Sans', system-ui, sans-serif`,
      }}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500;1,600&display=swap"
        />
      </head>
      <body>
        <BackgroundFX />
        <SiteChrome />
        <div className="page-shell">
          {children}
        </div>
        <SiteFooter />
      </body>
    </html>
  );
}
