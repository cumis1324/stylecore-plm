/**
 * OpenAPI 3 description of the REST API v1 (V6). Built in code so the
 * /api/openapi.json route and the in-app /api-docs page share one source.
 */

export interface OpenApiOperation {
  summary: string;
  tags: string[];
  parameters?: unknown[];
  requestBody?: unknown;
  responses: Record<string, { description: string }>;
}

export interface OpenApiSpec {
  openapi: string;
  info: { title: string; version: string; description: string };
  components: { securitySchemes: Record<string, unknown> };
  security: Record<string, unknown[]>[];
  paths: Record<string, Record<string, OpenApiOperation>>;
}

const paginationParams = [
  { name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 200, default: 50 }, description: "Page size" },
  { name: "offset", in: "query", required: false, schema: { type: "integer", minimum: 0, default: 0 }, description: "Items to skip" },
];

const ok = { "200": { description: "Success" } };
const created = { "201": { description: "Created" } };
const errors = {
  "401": { description: "Missing, invalid or revoked API key" },
  "404": { description: "Not found (or no organization configured for the legacy instance key)" },
};

export function buildOpenApiSpec(): OpenApiSpec {
  return {
    openapi: "3.0.3",
    info: {
      title: "StyleCore PLM REST API",
      version: "1.0.0",
      description:
        "Programmatic access to styles, materials, suppliers and purchase orders. Authenticate every request with the x-api-key header: either a per-organization key created under Settings → API keys & webhooks (scoped to that organization), or the legacy instance key from the API_KEY environment variable.",
    },
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: "apiKey",
          in: "header",
          name: "x-api-key",
          description: "Per-organization API key (sk_live_…) or the legacy instance API_KEY.",
        },
      },
    },
    security: [{ ApiKeyAuth: [] }],
    paths: {
      "/api/v1/styles": {
        get: {
          summary: "List styles",
          tags: ["Styles"],
          parameters: [
            ...paginationParams,
            { name: "status", in: "query", required: false, schema: { type: "string" }, description: "Filter by style status, e.g. CONCEPT, DEVELOPMENT, PRODUCTION" },
          ],
          responses: { ...ok, ...errors },
        },
        post: {
          summary: "Create a style",
          tags: ["Styles"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["styleNumber", "name"],
                  properties: {
                    styleNumber: { type: "string" },
                    name: { type: "string" },
                    brand: { type: "string" },
                    season: { type: "string" },
                    category: { type: "string" },
                    status: { type: "string" },
                    description: { type: "string" },
                    targetPrice: { type: "number" },
                    laborCost: { type: "number" },
                    overheadCost: { type: "number" },
                    targetDate: { type: "string", format: "date-time" },
                  },
                },
              },
            },
          },
          responses: {
            ...created,
            "401": errors["401"],
            "403": { description: "Plan limit reached for this organization" },
            "409": { description: "A style with this styleNumber already exists" },
            "422": { description: "styleNumber and name are required" },
          },
        },
      },
      "/api/v1/styles/{id}": {
        get: {
          summary: "Get one style with BOM lines, colors, sizes and SKUs",
          tags: ["Styles"],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { ...ok, ...errors },
        },
      },
      "/api/v1/materials": {
        get: {
          summary: "List materials",
          tags: ["Materials"],
          parameters: paginationParams,
          responses: { ...ok, "401": errors["401"] },
        },
      },
      "/api/v1/suppliers": {
        get: {
          summary: "List suppliers",
          tags: ["Suppliers"],
          parameters: paginationParams,
          responses: { ...ok, "401": errors["401"] },
        },
      },
      "/api/v1/purchase-orders": {
        get: {
          summary: "List purchase orders",
          tags: ["Purchase orders"],
          parameters: [
            ...paginationParams,
            { name: "status", in: "query", required: false, schema: { type: "string" }, description: "Filter by PO status, e.g. ISSUED, IN_PRODUCTION, SHIPPED" },
          ],
          responses: { ...ok, "401": errors["401"] },
        },
      },
    },
  };
}
