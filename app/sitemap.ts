import { tools } from '@/lib/tools';
import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL;
  if (!base) return [];
  return ['/', '/guides', '/privacy', '/fuel-cost', ...tools.map((t) => '/' + t.slug)].map((path) => ({
    url: new URL(path, base).href,
  }));
}
