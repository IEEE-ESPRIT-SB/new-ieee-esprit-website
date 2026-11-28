import { OG_IMAGE } from "../../lib/siteMeta";
export const metadata = {
  title: "Awards - IEEE ESPRIT SB",
  description:
    "Recognition received by IEEE ESPRIT Student Branch chapters for innovation, engagement and service across the Tunisia Section and Region 8.",
  openGraph: {
      images: [OG_IMAGE],
    title: "Awards - IEEE ESPRIT SB",
    description:
      "Recognition received by IEEE ESPRIT Student Branch chapters for innovation, engagement and service.",
    type: "website",
    url: "https://ieee-esprit.tn/awards",
    siteName: "IEEE ESPRIT SB",
  },
  twitter: {
    card: "summary_large_image",
      images: ["/og.webp"],
    title: "Awards - IEEE ESPRIT SB",
    description:
      "Recognition received by IEEE ESPRIT Student Branch chapters for innovation, engagement and service.",
  },
  alternates: {
    canonical: "https://ieee-esprit.tn/awards",
  },
};

export default function AwardsLayout({ children }) {
  return children;
}
