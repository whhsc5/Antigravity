import type { APIRoute } from 'astro';
import { catalog } from '../../../lib/data';

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');

  const payload = {
    schema_version: '1.0.0',
    service: catalog.brand_name,
    working_name: catalog.working_name,
    generated_at: catalog.generated_at,
    verification_policy: {
      zero_inference: true,
      published_confidence_tiers: ['manufacturer_confirmed', 'documented_third_party'],
      excluded_confidence_tiers: ['unverified_potential', 'conflicting'],
      negative_fit_traps_explicitly_modeled: true,
      safety_scope: 'non_safety_critical_consumables_only',
    },
    monetization: {
      active: catalog.monetization.active,
      default_region: catalog.monetization.default_region,
      disclosure: catalog.monetization.disclosure_text,
      disclosure_url: `${base}/affiliate-disclosure/`,
    },
    stats: catalog.stats,
    endpoints: {
      llms_txt: `${base}/llms.txt`,
      llms_full_txt: `${base}/llms-full.txt`,
      openapi: `${base}/api/v1/openapi.json`,
      agent_card: `${base}/.well-known/agent.json`,
      models_index: `${base}/api/v1/models.json`,
      compatibility_lookup_map: `${base}/api/v1/compatibility.json`,
      model_detail_template: `${base}/api/v1/models/{slug}.json`,
      part_detail_template: `${base}/api/v1/parts/{slug}.json`,
      mcp_server_docs: `${base}/agents/`,
    },
    categories: catalog.categories,
    brands: catalog.manufacturers.map((m) => ({
      slug: m.slug,
      name: m.name,
      model_count: m.model_count,
      part_count: m.part_count,
      url: `${base}/brands/${m.slug}/`,
    })),
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
