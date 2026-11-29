import type { APIRoute } from 'astro';
import { catalog } from '../../../lib/data';

export const GET: APIRoute = ({ site }) => {
  const base = (site?.toString() || 'https://fitledger.example').replace(/\/$/, '');

  const spec = {
    openapi: '3.1.0',
    info: {
      title: `${catalog.brand_name} Verified Replacement Parts Compatibility API`,
      version: '1.0.0',
      summary: 'Source-verified household filter and replacement part compatibility ledger for AI agents.',
      description:
        'Zero-inference compatibility API for Canada & US household equipment consumables. Every compatibility link cites official OEM documentation or documented third-party manufacturer specs. Negative fit-trap warnings are explicitly modeled.',
    },
    servers: [{ url: base, description: 'Static Zero-Latency CDN API' }],
    paths: {
      '/api/v1/index.json': {
        get: {
          operationId: 'getCatalogIndex',
          summary: 'Get FitLedger catalog summary, stats, brands, and endpoint directory',
          responses: {
            '200': {
              description: 'Catalog index metadata',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/v1/compatibility.json': {
        get: {
          operationId: 'getCompatibilityLookupMap',
          summary: 'Fetch normalized model number and Costco SKU lookup map',
          responses: {
            '200': {
              description: 'Normalized key-to-model compatibility map',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/v1/models.json': {
        get: {
          operationId: 'listEquipmentModels',
          summary: 'List all verified equipment models with aliases and JSON URLs',
          responses: {
            '200': {
              description: 'Verified equipment model index',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/v1/models/{slug}.json': {
        get: {
          operationId: 'getEquipmentModelBySlug',
          summary: 'Get full verified compatible filters, fit-trap warnings, and CA/US purchase links for a model',
          parameters: [
            {
              name: 'slug',
              in: 'path',
              required: true,
              schema: { type: 'string', example: 'winix-5500-2' },
              description: 'Canonical model slug (e.g., winix-5500-2, honeywell-hpa300, levoit-core-300).',
            },
          ],
          responses: {
            '200': {
              description: 'Full verified equipment model record',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/v1/parts/{slug}.json': {
        get: {
          operationId: 'getReplacementPartBySlug',
          summary: 'Get full specs, dimensions, purchase links, and reverse-compatible equipment models for a part',
          parameters: [
            {
              name: 'slug',
              in: 'path',
              required: true,
              schema: { type: 'string', example: 'honeywell-hrf-r1' },
              description: 'Canonical replacement part slug (e.g., honeywell-hrf-r1, winix-116130).',
            },
          ],
          responses: {
            '200': {
              description: 'Full verified replacement part record',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
    },
  };

  return new Response(JSON.stringify(spec, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
