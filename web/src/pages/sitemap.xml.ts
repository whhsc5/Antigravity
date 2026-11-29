import type { APIRoute } from 'astro';
import { catalog } from '../lib/data';
import { GUIDES } from '../lib/guides';

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');
  const lastmod = catalog.generated_at.slice(0, 10);

  const urls: { loc: string; priority: string }[] = [
    { loc: `${base}/`, priority: '1.0' },
    { loc: `${base}/guides/`, priority: '0.8' },
    { loc: `${base}/agents/`, priority: '0.8' },
    { loc: `${base}/about/`, priority: '0.5' },
    { loc: `${base}/affiliate-disclosure/`, priority: '0.4' },
    { loc: `${base}/privacy/`, priority: '0.4' },
    { loc: `${base}/contact/`, priority: '0.4' },
  ];

  for (const cat of catalog.categories) {
    urls.push({ loc: `${base}/categories/${cat.slug}/`, priority: '0.9' });
  }
  for (const mfr of catalog.manufacturers) {
    urls.push({ loc: `${base}/brands/${mfr.slug}/`, priority: '0.8' });
  }
  // Only index verified models (already gated by export_site_data.py)
  for (const m of catalog.models) {
    urls.push({ loc: `${base}/models/${m.slug}/`, priority: '0.9' });
  }
  for (const p of catalog.parts) {
    urls.push({ loc: `${base}/parts/${p.slug}/`, priority: '0.8' });
  }
  for (const c of catalog.comparisons) {
    urls.push({ loc: `${base}/compare/${c.slug}/`, priority: '0.8' });
  }
  for (const g of GUIDES) {
    urls.push({ loc: `${base}/guides/${g.slug}/`, priority: '0.7' });
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
