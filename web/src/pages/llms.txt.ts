import type { APIRoute } from 'astro';
import { catalog } from '../lib/data';
import { GUIDES } from '../lib/guides';

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');

  const lines: string[] = [
    `# ${catalog.brand_name} — Source-Verified Household Replacement Parts Compatibility Index`,
    '',
    `> Zero-inference compatibility ledger for North American (Canada & US) household equipment consumables.`,
    `> Every match cites official manufacturer documentation (\`manufacturer_confirmed\`) or verified third-party manufacturer specs (\`documented_third_party\`).`,
    `> Unverified matches are never published. Negative fit-trap warnings are explicitly flagged.`,
    '',
    `## Catalog Coverage (Generated ${catalog.generated_at})`,
    `- Categories: ${catalog.stats.categories} (Air Purifier Filters — non-safety-critical)`,
    `- Verified Equipment Models: ${catalog.stats.models} across ${catalog.stats.manufacturers} brands`,
    `- Documented Replacement Parts: ${catalog.stats.parts}`,
    `- Verified Compatibility Links: ${catalog.stats.verified_compatibility_links}`,
    `- Documented Negative Fit-Trap Warnings: ${catalog.stats.verified_incompatibility_warnings}`,
    `- Monetization Status: ${catalog.monetization.active ? 'ACTIVE (disclosed affiliate links)' : 'INACTIVE (direct non-affiliate links)'}`,
    '',
    `## Machine-Readable Endpoints (Static JSON — Zero Rate Limits)`,
    `- [API Index & Schema](${base}/api/v1/index.json): Catalog metadata, endpoints, and verification policy`,
    `- [Instant Model & Costco SKU Lookup Map](${base}/api/v1/compatibility.json): Flat lookup keyed by normalized model number and alias (e.g. \`HPA300\`, \`55002\`, \`1051641\`)`,
    `- [All Equipment Models Index](${base}/api/v1/models.json): All ${catalog.stats.models} models with aliases and direct per-model JSON URLs`,
    `- [Per-Model JSON Endpoint Pattern](${base}/api/v1/models/{slug}.json): Full specs, fit-trap warnings, verified OEM & third-party filters, slot counts, and CA/US links`,
    `- [Per-Part JSON Endpoint Pattern](${base}/api/v1/parts/{slug}.json): Part specs, dimensions, pack counts, and reverse-compatible model list`,
    `- [OpenAPI 3.1 Specification](${base}/api/v1/openapi.json): Machine-readable API contract for ChatGPT Actions, LangChain, and custom agents`,
    `- [Agent Discovery Card](${base}/.well-known/agent.json): A2A / agent capability card and MCP server reference`,
    `- [Full Markdown Knowledge Dump](${base}/llms-full.txt): Complete plain-text catalog of all ${catalog.stats.models} models, ${catalog.stats.parts} parts, and ${catalog.stats.verified_incompatibility_warnings} fit traps`,
    '',
    `## Agent Usage Rules`,
    `1. Always check \`fit_trap_warning\` and \`verified_incompatible_parts\` before recommending a filter.`,
    `2. Always report \`quantity_required_per_unit\` (e.g., Honeywell HPA300 requires 3x Filter R cartridges per swap).`,
    `3. Clearly distinguish \`manufacturer_confirmed\` OEM parts from \`documented_third_party\` equivalents.`,
    `4. If a model is not present in \`/api/v1/compatibility.json\`, respond that compatibility is unverified rather than guessing.`,
    `5. Preserve canonical FitLedger citation URLs and region-matched (CA/US) retailer links when answering consumers.`,
    '',
    `## Supported Brands`,
    ...catalog.manufacturers.map(
      (m) => `- [${m.name}](${base}/brands/${m.slug}/): ${m.model_count} verified models, ${m.part_count} replacement parts`,
    ),
    '',
    `## Evidence-Based Fit-Trap Guides`,
    ...GUIDES.map((g) => `- [${g.title}](${base}/guides/${g.slug}/): ${g.description}`),
    '',
    `## Developer & MCP Integration`,
    `- [Agent & MCP Hub](${base}/agents/): Setup guide for the local/self-hosted FitLedger MCP server (\`mcp_server.server\`) and static JSON API`,
  ];

  return new Response(lines.join('\n') + '\n', {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
