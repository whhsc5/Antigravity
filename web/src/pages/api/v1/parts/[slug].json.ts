import type { APIRoute } from 'astro';
import { catalog, getModelBySlug, type ReplacementProduct } from '../../../../lib/data';

export function getStaticPaths() {
  return catalog.parts.map((part) => ({
    params: { slug: part.slug },
    props: { part },
  }));
}

export const GET: APIRoute = ({ props, site }) => {
  const part = (props as { part: ReplacementProduct }).part;
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');

  const compatibleModels = part.compatible_models
    .map((link) => {
      const model = getModelBySlug(link.model_slug);
      if (!model) return null;
      return {
        model_slug: model.slug,
        brand_name: model.brand_name,
        model_number: model.model_number,
        model_name: model.model_name,
        quantity_required_per_unit: link.quantity_required_per_unit,
        confidence_status: link.confidence_status,
        compatibility_restrictions: link.compatibility_restrictions,
        compatibility_evidence: link.compatibility_evidence,
        verification_date: link.verification_date,
        model_html_url: `${base}/models/${model.slug}/`,
        model_json_url: `${base}/api/v1/models/${model.slug}.json`,
      };
    })
    .filter(Boolean);

  const payload = {
    schema_version: '1.0.0',
    generated_at: catalog.generated_at,
    monetization: {
      active: catalog.monetization.active,
      disclosure: catalog.monetization.disclosure_text,
    },
    part: {
      slug: part.slug,
      category_slug: part.category_slug,
      category_name: part.category_name,
      brand_name: part.brand_name,
      part_number: part.part_number,
      normalized_part_number: part.normalized_part_number,
      product_name: part.product_name,
      part_type: part.part_type,
      is_oem: part.is_oem,
      oem_equivalent_part_number: part.oem_equivalent_part_number,
      pack_quantity: part.pack_quantity,
      dimensions_in: part.dimensions_in,
      dimensions_mm: part.dimensions_mm,
      filtration_grade: part.filtration_grade,
      carbon_media_type: part.carbon_media_type,
      recommended_interval_months: part.recommended_interval_months,
      guidance_notes: part.guidance_notes,
      confidence_status: part.confidence_status,
      verification_date: part.verification_date,
      source_url: part.source_url,
      source_document_ref: part.source_document_ref,
      html_url: `${base}/parts/${part.slug}/`,
      json_url: `${base}/api/v1/parts/${part.slug}.json`,
      purchase_links: part.retailer_links,
    },
    compatible_models: compatibleModels,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
