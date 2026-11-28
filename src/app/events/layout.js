import { OG_IMAGE } from "../../lib/siteMeta";
export const metadata = {
  title: "Events - IEEE ESPRIT Student Branch",
  description:
    "Discover extraordinary events, workshops, and competitions organized by IEEE ESPRIT Student Branch. Join our vibrant community of innovation and excellence.",
  keywords: "IEEE ESPRIT, events, workshops, competitions, technology, engineering, student branch",
  openGraph: {
      images: [OG_IMAGE],
    title: "Events - IEEE ESPRIT Student Branch",
    description:
      "Discover extraordinary events, workshops, and competitions organized by IEEE ESPRIT Student Branch.",
    type: "website",
    url: "https://ieee-esprit.tn/events",
    siteName: "IEEE ESPRIT SB",
  },
  twitter: {
    card: "summary_large_image",
      images: ["/og.webp"],
    title: "Events - IEEE ESPRIT Student Branch",
    description:
      "Discover extraordinary events, workshops, and competitions organized by IEEE ESPRIT Student Branch.",
  },
  alternates: {
    canonical: "https://ieee-esprit.tn/events",
  },
};

export default function EventsLayout({ children }) {
  return children;
}
