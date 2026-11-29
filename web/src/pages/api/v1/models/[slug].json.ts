import type { APIRoute } from 'astro';
import { catalog, getPartBySlug, type EquipmentModel } from '../../../../lib/data';

export function getStaticPaths() {
  return catalog.models.map((model) => ({
    params: { slug: model.slug },
    props: { model },
  }));
}

export const GET: APIRoute = ({ props, site }) => {
  const model = (props as { model: EquipmentModel }).model;
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');

  const compatibleParts = model.compatible_links
    .map((link) => {
      const part = getPartBySlug(link.part_slug);
      if (!part) return null;
      return {
        part_slug: part.slug,
        brand_name: part.brand_name,
        part_number: part.part_number,
        product_name: part.product_name,
        is_oem: part.is_oem,
        oem_equivalent_part_number: part.oem_equivalent_part_number,
        confidence_status: link.confidence_status,
        compatibility_role: link.compatibility_role,
        quantity_required_per_unit: link.quantity_required_per_unit,
        pack_quantity: part.pack_quantity,
        filtration_grade: part.filtration_grade,
        carbon_media_type: part.carbon_media_type,
        dimensions_in: part.dimensions_in,
        dimensions_mm: part.dimensions_mm,
        recommended_interval_months: part.recommended_interval_months,
        compatibility_restrictions: link.compatibility_restrictions,
        compatibility_evidence: link.compatibility_evidence,
        source_url: link.source_url,
        source_document_ref: link.source_document_ref,
        verification_date: link.verification_date,
        part_html_url: `${base}/parts/${part.slug}/`,
        part_json_url: `${base}/api/v1/parts/${part.slug}.json`,
        purchase_links: part.retailer_links,
      };
    })
    .filter(Boolean);

  const incompatibleParts = model.incompatible_warnings.map((warn) => {
    const part = getPartBySlug(warn.part_slug);
    return {
      part_slug: warn.part_slug,
      part_number: part ? part.part_number : warn.part_slug,
      product_name: part ? part.product_name : warn.part_slug,
      reason: warn.compatibility_restrictions || warn.compatibility_evidence,
      source_url: warn.source_url,
      source_document_ref: warn.source_document_ref,
      verification_date: warn.verification_date,
    };
  });

  const payload = {
    schema_version: '1.0.0',
    generated_at: catalog.generated_at,
    monetization: {
      active: catalog.monetization.active,
      disclosure: catalog.monetization.disclosure_text,
    },
    model: {
      slug: model.slug,
      category_slug: model.category_slug,
      category_name: model.category_name,
      brand_name: model.brand_name,
      model_number: model.model_number,
      normalized_model: model.normalized_model,
      model_name: model.model_name,
      series: model.series,
      status: model.status,
      specs: model.specs,
      aliases: model.aliases.map((a) => a.text),
      fit_trap_warning: model.fit_trap_warning,
      confidence_status: model.confidence_status,
      verification_date: model.verification_date,
      source_url: model.source_url,
      source_document_ref: model.source_document_ref,
      html_url: `${base}/models/${model.slug}/`,
      comparison_html_url: compatibleParts.length >= 2 ? `${base}/compare/${model.slug}/` : null,
      json_url: `${base}/api/v1/models/${model.slug}.json`,
    },
    compatible_parts: compatibleParts,
    verified_incompatible_parts: incompatibleParts,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
