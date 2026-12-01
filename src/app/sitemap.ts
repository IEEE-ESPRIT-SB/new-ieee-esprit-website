import type { MetadataRoute } from 'next';

const BASE = 'https://ieee-esprit.tn';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  // The site is a single page; the former routes redirect to its sections.
  return [
    {
      url: `${BASE}/`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];
}
