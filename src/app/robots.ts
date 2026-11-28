import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: 'https://ieee-esprit.tn/sitemap.xml',
    host: 'https://ieee-esprit.tn',
  };
}
