import type { APIRoute } from 'astro';
import { catalog, getPartBySlug } from '../lib/data';

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');

  const lines: string[] = [
    `# ${catalog.brand_name} — Full Verified Compatibility Ledger (llms-full.txt)`,
    '',
    `Generated: ${catalog.generated_at}`,
    `Coverage: ${catalog.stats.models} models | ${catalog.stats.parts} parts | ${catalog.stats.verified_compatibility_links} verified compatibility links | ${catalog.stats.verified_incompatibility_warnings} negative fit-trap warnings`,
    `Policy: Zero-inference publishing. Only manufacturer_confirmed and documented_third_party records are included.`,
    `JSON API: ${base}/api/v1/index.json | OpenAPI: ${base}/api/v1/openapi.json`,
    '',
    '---',
    '',
    '## Equipment Models & Verified Compatible Filters',
    '',
  ];

  for (const model of catalog.models) {
    lines.push(`### ${model.brand_name} ${model.model_number} (${model.model_name})`);
    lines.push(`- Slug: \`${model.slug}\` | Normalized: \`${model.normalized_model}\` | Status: ${model.status} | Verified: ${model.verification_date}`);
    lines.push(`- URL: ${base}/models/${model.slug}/ | JSON: ${base}/api/v1/models/${model.slug}.json`);
    if (model.aliases.length > 0) {
      lines.push(`- Aliases / SKUs: ${model.aliases.map((a) => a.text).join(', ')}`);
    }
    if (model.fit_trap_warning) {
      lines.push(`- FIT-TRAP WARNING: ${model.fit_trap_warning}`);
    }
    lines.push(`- Compatible Filters (${model.compatible_links.length}):`);
    for (const link of model.compatible_links) {
      const part = getPartBySlug(link.part_slug);
      if (!part) continue;
      const tier = part.is_oem ? 'OEM' : '3rd-Party';
      const qty = link.quantity_required_per_unit;
      const pack = part.pack_quantity;
      const dims = part.dimensions_in ? ` | Dim: ${part.dimensions_in}` : '';
      const restr = link.compatibility_restrictions ? ` | Note: ${link.compatibility_restrictions}` : '';
      lines.push(
        `  - ${part.brand_name} ${part.part_number} [${tier} / ${link.confidence_status}] — ${part.product_name} | Qty/unit: ${qty} | Pack: ${pack}${dims}${restr} | Source: ${link.source_url}`,
      );
    }
    if (model.incompatible_warnings.length > 0) {
      lines.push(`- VERIFIED INCOMPATIBLE (DO NOT RECOMMEND):`);
      for (const warn of model.incompatible_warnings) {
        const part = getPartBySlug(warn.part_slug);
        const label = part ? `${part.brand_name} ${part.part_number}` : warn.part_slug;
        lines.push(`  - DO NOT USE ${label}: ${warn.compatibility_restrictions || warn.compatibility_evidence}`);
      }
    }
    lines.push('');
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
