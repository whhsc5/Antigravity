import catalogData from '../data/catalog.json';

export interface RetailerLink {
  program_key: string;
  retailer_name: string;
  region: 'CA' | 'US' | 'GLOBAL';
  url: string;
  is_affiliate: boolean;
  rel: string;
  network: string;
}

export interface ModelAlias {
  text: string;
  normalized: string;
  type: string;
}

export interface CompatibilityLink {
  model_slug: string;
  part_slug: string;
  relationship_type: 'compatible' | 'not_compatible';
  quantity_required_per_unit: number;
  compatibility_role: string;
  compatibility_restrictions: string | null;
  source_url: string;
  source_document_ref: string;
  compatibility_evidence: string;
  verification_date: string;
  confidence_status: 'manufacturer_confirmed' | 'documented_third_party';
}

export interface EquipmentModel {
  slug: string;
  category_slug: string;
  category_name: string;
  manufacturer_slug: string;
  manufacturer_name: string;
  brand_name: string;
  model_number: string;
  normalized_model: string;
  model_name: string;
  series: string | null;
  status: string;
  specs: Record<string, string | number | boolean>;
  fit_trap_warning: string | null;
  aliases: ModelAlias[];
  source_url: string;
  source_document_ref: string;
  verification_date: string;
  confidence_status: string;
  compatible_links: CompatibilityLink[];
  incompatible_warnings: CompatibilityLink[];
}

export interface ReplacementProduct {
  slug: string;
  category_slug: string;
  category_name: string;
  manufacturer_slug: string;
  manufacturer_name: string;
  brand_name: string;
  part_number: string;
  normalized_part_number: string;
  product_name: string;
  part_type: string;
  is_oem: boolean;
  oem_equivalent_part_number: string | null;
  pack_quantity: number;
  dimensions_in: string | null;
  dimensions_mm: string | null;
  filtration_grade: string | null;
  carbon_media_type: string | null;
  recommended_interval_months: string | null;
  specs: Record<string, string | number | boolean>;
  guidance_notes: string | null;
  source_url: string;
  source_document_ref: string;
  verification_date: string;
  confidence_status: string;
  retailer_links: RetailerLink[];
  compatible_models: CompatibilityLink[];
}

export interface CategoryInfo {
  id: number;
  slug: string;
  name: string;
  description: string;
  safety_classification: string;
}

export interface ManufacturerInfo {
  id: number;
  slug: string;
  name: string;
  website_url: string | null;
  support_url: string | null;
  country: string | null;
  notes: string | null;
  model_count: number;
  part_count: number;
}

export interface ComparisonEntry {
  slug: string;
  title: string;
  model_slug: string;
  brand_name: string;
  model_number: string;
  model_name: string;
  part_count: number;
  has_third_party: boolean;
}

export const catalog = catalogData as unknown as {
  generated_at: string;
  brand_name: string;
  working_name: string;
  monetization: {
    active: boolean;
    default_region: string;
    disclosure_text: string;
    programs: Record<string, { retailer_name: string; region: string; network: string; status: string }>;
  };
  stats: {
    categories: number;
    manufacturers: number;
    models: number;
    parts: number;
    verified_compatibility_links: number;
    verified_incompatibility_warnings: number;
    comparison_pages: number;
  };
  categories: CategoryInfo[];
  manufacturers: ManufacturerInfo[];
  models: EquipmentModel[];
  parts: ReplacementProduct[];
  comparisons: ComparisonEntry[];
};

const modelMap = new Map(catalog.models.map((m) => [m.slug, m]));
const partMap = new Map(catalog.parts.map((p) => [p.slug, p]));

export function getModelBySlug(slug: string): EquipmentModel | undefined {
  return modelMap.get(slug);
}

export function getPartBySlug(slug: string): ReplacementProduct | undefined {
  return partMap.get(slug);
}

export function formatConfidenceLabel(status: string): string {
  if (status === 'manufacturer_confirmed') return 'Manufacturer-Confirmed';
  if (status === 'documented_third_party') return 'Documented Third-Party';
  return 'Pending Verification';
}

export function formatRoleLabel(role: string): string {
  switch (role) {
    case 'primary':
      return 'Primary Filter';
    case 'pre_filter':
      return 'Carbon Pre-Filter';
    case 'specialty_upgrade':
      return 'OEM Specialty Upgrade';
    case 'alternative_aftermarket':
      return 'Third-Party Alternative';
    case 'incompatible_trap':
      return 'Verified Incompatible';
    default:
      return role;
  }
}

export function getSearchIndex() {
  return catalog.models.map((m) => ({
    slug: m.slug,
    brand: m.brand_name,
    model_number: m.model_number,
    normalized: m.normalized_model,
    model_name: m.model_name,
    category: m.category_name,
    filter_family: String(m.specs.filter_family || ''),
    aliases: m.aliases.map((a) => a.text),
    parts_count: m.compatible_links.length,
    has_trap: Boolean(m.fit_trap_warning),
  }));
}
