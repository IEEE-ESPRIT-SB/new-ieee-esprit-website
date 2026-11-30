import "./globals.css";
import "./editorial.css";
import "./design-system.css";
import "./light-theme.css";
import localFont from "next/font/local";
import PegasusLoader from "../components/pegasus-loader/PegasusLoader";
import { bootstrapScript } from "../components/pegasus-loader/policy";
import SiteChrome from "../components/chrome/SiteChrome";
import SiteFooter from "../components/chrome/SiteFooter";
import BackgroundFX from "../components/shared/BackgroundFX";

import { OG_IMAGE } from "../lib/siteMeta";

// Self-hosted so the static export never depends on Google Fonts being
// reachable at build time. Archivo is a variable font, so one latin file
// covers every weight used by the design system.
const archivo = localFont({
  src: "../assets/fonts/Archivo-latin.woff2",
  weight: "100 900",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "arial", "sans-serif"],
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

const editorialSans = `${archivo.style.fontFamily}, 'Archivo', system-ui, sans-serif`;

// Applied before hydration so the committed dark design is the default and a
// saved light preference never flashes the wrong palette on first paint.
const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem('ieee-esprit-theme');
    document.documentElement.setAttribute('data-theme', stored === 'light' ? 'light' : 'dark');
  } catch (error) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-pegasus-static=""
      className={archivo.variable}
      style={{
        '--font-editorial': editorialSans,
        '--font-sans-editorial': editorialSans,
        '--font-display': editorialSans,
        '--font-primary': editorialSans,
        '--font-body': editorialSans,
        '--font-main': editorialSans,
      }}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {bootstrapScript && <script dangerouslySetInnerHTML={{ __html: bootstrapScript }} />}
      </head>
      <body>
        <PegasusLoader>
          <BackgroundFX />
          <SiteChrome />
          <div className="page-shell">
            {children}
          </div>
          <SiteFooter />
        </PegasusLoader>
      </body>
    </html>
  );
}
