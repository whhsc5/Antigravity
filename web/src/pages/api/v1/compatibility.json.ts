import type { APIRoute } from 'astro';
import { catalog, getPartBySlug } from '../../../lib/data';

function compact(val: string): string {
  return val.toUpperCase().replace(/[^A-Z0-9]+/g, '');
}

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');

  const byKey: Record<string, unknown> = {};

  for (const model of catalog.models) {
    const entry = {
      slug: model.slug,
      brand_name: model.brand_name,
      model_number: model.model_number,
      model_name: model.model_name,
      has_fit_trap: Boolean(model.fit_trap_warning),
      fit_trap_warning: model.fit_trap_warning,
      verification_date: model.verification_date,
      json_url: `${base}/api/v1/models/${model.slug}.json`,
      html_url: `${base}/models/${model.slug}/`,
      compatible_parts: model.compatible_links.map((link) => {
        const part = getPartBySlug(link.part_slug);
        return {
          part_slug: link.part_slug,
          brand_name: part?.brand_name || '',
          part_number: part?.part_number || link.part_slug,
          is_oem: Boolean(part?.is_oem),
          confidence_status: link.confidence_status,
          quantity_required_per_unit: link.quantity_required_per_unit,
          pack_quantity: part?.pack_quantity || 1,
        };
      }),
      incompatible_part_numbers: model.incompatible_warnings.map((w) => {
        const part = getPartBySlug(w.part_slug);
        return part?.part_number || w.part_slug;
      }),
    };

    const keys = new Set<string>([
      compact(model.model_number),
      compact(`${model.brand_name}${model.model_number}`),
      compact(model.normalized_model),
    ]);
    for (const alias of model.aliases) {
      const k = compact(alias.normalized || alias.text);
      if (k) keys.add(k);
    }

    for (const key of keys) {
      if (!byKey[key]) {
        byKey[key] = entry;
      }
    }
  }

  const payload = {
    schema_version: '1.0.0',
    generated_at: catalog.generated_at,
    lookup_instructions:
      'Normalize any model number or Costco SKU by stripping spaces/hyphens and uppercasing (e.g., "Winix 5500-2" -> "WINIX55002" or "55002", "HPA 300" -> "HPA300", Costco "#1051641" -> "1051641"). Then fetch json_url for full citations and CA/US purchase links.',
    total_lookup_keys: Object.keys(byKey).length,
    lookup: byKey,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
