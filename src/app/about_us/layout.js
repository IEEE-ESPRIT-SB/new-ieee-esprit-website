import { OG_IMAGE } from "../../lib/siteMeta";
export const metadata = {
  title: "About Us | IEEE ESPRIT SB",
  description:
    "Découvrez l'équipe, les distinctions et l'impact d'IEEE ESPRIT Student Branch. Innovation, excellence et engagement !",
  openGraph: {
      images: [OG_IMAGE],
    title: "About Us | IEEE ESPRIT SB",
    description:
      "Découvrez l'équipe, les distinctions et l'impact d'IEEE ESPRIT Student Branch.",
    type: "website",
    url: "https://ieee-esprit.tn/about_us",
    siteName: "IEEE ESPRIT SB",
  },
  twitter: {
    card: "summary_large_image",
      images: ["/og.webp"],
    title: "About Us | IEEE ESPRIT SB",
    description:
      "Découvrez l'équipe, les distinctions et l'impact d'IEEE ESPRIT Student Branch.",
  },
  alternates: {
    canonical: "https://ieee-esprit.tn/about_us",
  },
};

const DESCRIPTION =
  "Découvrez l'équipe, les distinctions et l'impact d'IEEE ESPRIT Student Branch. Innovation, excellence et engagement !";

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "IEEE ESPRIT Student Branch",
  url: "https://ieee-esprit.tn",
  logo: "https://ieee-esprit.tn/ieee-logo.webp",
  sameAs: [
    "https://www.facebook.com/IEEE.ESPRIT.SB/",
    "https://www.instagram.com/ieee.esprit.sb/",
    "https://www.linkedin.com/company/ieee-esprit-sb/",
  ],
  description: DESCRIPTION,
};

export default function AboutLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      {children}
    </>
  );
}
