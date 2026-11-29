import type { APIRoute } from 'astro';
import { catalog } from '../../lib/data';

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');

  const agentCard = {
    schema_version: '1.0.0',
    name: catalog.brand_name,
    description:
      'Source-verified household replacement parts & filter compatibility engine for North America (Canada & US). Zero-inference verification with explicit fit-trap warnings.',
    url: base,
    documentation_url: `${base}/agents/`,
    llms_txt_url: `${base}/llms.txt`,
    llms_full_txt_url: `${base}/llms-full.txt`,
    openapi_url: `${base}/api/v1/openapi.json`,
    static_api_index_url: `${base}/api/v1/index.json`,
    capabilities: {
      model_number_normalization: true,
      costco_sku_resolution: true,
      negative_fit_trap_detection: true,
      oem_vs_third_party_comparison: true,
      regional_retailer_links: ['CA', 'US'],
      mcp_server_available: true,
      zero_inference_verification: true,
    },
    mcp: {
      transport: 'stdio',
      entrypoint: 'python3 -m mcp_server.server',
      tools: [
        'lookup_equipment_model',
        'verify_filter_compatibility',
        'compare_filters_for_model',
        'get_replacement_part',
        'list_catalog_coverage',
      ],
    },
    stats: catalog.stats,
  };

  return new Response(JSON.stringify(agentCard, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
