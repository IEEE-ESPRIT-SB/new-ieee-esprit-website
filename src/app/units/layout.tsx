import { OG_IMAGE } from "../../lib/siteMeta";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Our Units - IEEE ESPRIT SB",
  description:
    "Explore our various IEEE Technical Societies, each dedicated to a specialized area of engineering and technology.",
  openGraph: {
      images: [OG_IMAGE],
    title: "Our Units - IEEE ESPRIT SB",
    description:
      "Explore our various IEEE Technical Societies, each dedicated to a specialized area of engineering and technology.",
    type: "website",
    url: "https://ieee-esprit.tn/units",
    siteName: "IEEE ESPRIT SB",
  },
  twitter: {
    card: "summary_large_image",
      images: ["/og.webp"],
    title: "Our Units - IEEE ESPRIT SB",
    description:
      "Explore our various IEEE Technical Societies, each dedicated to a specialized area of engineering and technology.",
  },
  alternates: {
    canonical: "https://ieee-esprit.tn/units",
  },
};

export default function UnitsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
