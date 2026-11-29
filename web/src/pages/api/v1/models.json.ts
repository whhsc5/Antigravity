import type { APIRoute } from 'astro';
import { catalog } from '../../../lib/data';

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');

  const payload = {
    schema_version: '1.0.0',
    generated_at: catalog.generated_at,
    total_models: catalog.models.length,
    models: catalog.models.map((m) => ({
      slug: m.slug,
      brand_name: m.brand_name,
      model_number: m.model_number,
      normalized_model: m.normalized_model,
      model_name: m.model_name,
      category_slug: m.category_slug,
      series: m.series,
      status: m.status,
      aliases: m.aliases.map((a) => a.text),
      normalized_aliases: m.aliases.map((a) => a.normalized),
      has_fit_trap: Boolean(m.fit_trap_warning),
      compatible_part_count: m.compatible_links.length,
      incompatible_warning_count: m.incompatible_warnings.length,
      verification_date: m.verification_date,
      json_url: `${base}/api/v1/models/${m.slug}.json`,
      html_url: `${base}/models/${m.slug}/`,
    })),
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
