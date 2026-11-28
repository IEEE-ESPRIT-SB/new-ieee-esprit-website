import "./globals.css";
import "./editorial.css";
import { Montserrat } from "next/font/google";
import SiteChrome from "../components/chrome/SiteChrome";
import SiteFooter from "../components/chrome/SiteFooter";
import NightSkyBackground from "../components/background/NightSkyBackground";
import PegasusOverlay from "../components/three/PegasusOverlay";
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
      className={montserrat.variable}
      style={{
        '--font-editorial': editorialSerif,
        '--font-sans-editorial': editorialSans,
        '--font-display': editorialSerif,
        '--font-primary': editorialSans,
        '--font-body': editorialSans,
        '--font-main': editorialSans,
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
        <NightSkyBackground />
        <SiteChrome />
        {children}
        <SiteFooter />
        {/* Full-screen, non-blocking mascot. Sits under the navbar and never
            captures pointer events, so it cannot get in the way of the page. */}
        <PegasusOverlay />
      </body>
    </html>
  );
}
