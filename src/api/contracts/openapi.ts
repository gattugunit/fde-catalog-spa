// Builds the OpenAPI 3.1 description of the API from the Zod contracts, so
// the document the backend team builds against can never drift from what the
// frontend validates. Written to docs/api/openapi.json by `npm run openapi`;
// a test fails if the committed file is out of date.
import { z } from "zod";
import {
  AccessTokenSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  UserSchema,
} from "./auth";
import { ApiErrorBodySchema } from "./error";
import {
  CreateOrderRequestSchema,
  OrderPageSchema,
  OrderPatchSchema,
  OrderQuerySchema,
  OrderSchema,
} from "./order";
import { ProductListSchema, ProductSchema } from "./product";

type JsonSchema = Record<string, unknown>;

/** JSON Schema 2020-12 (what OpenAPI 3.1 uses), minus the $schema header. */
function toSchema(
  schema: z.ZodType,
  io: "input" | "output" = "output",
): JsonSchema {
  const result = z.toJSONSchema(schema, { io }) as JsonSchema;
  delete result.$schema;
  return result;
}

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema: object) => ({ "application/json": { schema } });

const errorResponse = (description: string) => ({
  description,
  content: json(ref("ApiError")),
});

const unauthorized = errorResponse(
  "Missing, invalid or expired access token (code: unauthorized | token_expired)",
);

/** GET /orders query parameters, one per property of OrderQuerySchema. */
function orderQueryParameters() {
  const { properties = {} } = toSchema(OrderQuerySchema, "input") as {
    properties?: Record<string, JsonSchema>;
  };
  return Object.entries(properties).map(([name, schema]) => ({
    name,
    in: "query",
    required: false,
    schema,
  }));
}

export function buildOpenApiDocument() {
  return {
    openapi: "3.1.0",
    info: {
      title: "FDE Store API",
      version: "1.0.0",
      description:
        "Contract between the FDE Store frontend and its backend. Generated from the Zod schemas in src/api/contracts; do not edit by hand. Every error response uses the ApiError body.",
    },
    servers: [{ url: "/api", description: "Mock API built into the frontend" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer" },
        refreshCookie: {
          type: "apiKey",
          in: "cookie",
          name: "fde_refresh",
          description:
            "httpOnly, Secure, SameSite=Strict, Path=/api/auth. Set by login, rotated by refresh, cleared by logout.",
        },
      },
      schemas: {
        Product: toSchema(ProductSchema),
        ProductList: toSchema(ProductListSchema),
        Order: toSchema(OrderSchema),
        OrderPage: toSchema(OrderPageSchema),
        CreateOrderRequest: toSchema(CreateOrderRequestSchema, "input"),
        OrderPatch: toSchema(OrderPatchSchema, "input"),
        User: toSchema(UserSchema),
        LoginRequest: toSchema(LoginRequestSchema, "input"),
        LoginResponse: toSchema(LoginResponseSchema),
        AccessToken: toSchema(AccessTokenSchema),
        ApiError: toSchema(ApiErrorBodySchema),
      },
    },
    paths: {
      "/products": {
        get: {
          operationId: "listProducts",
          tags: ["Products"],
          summary: "List all products",
          responses: {
            "200": {
              description: "All products",
              content: json(ref("ProductList")),
            },
          },
        },
      },
      "/products/{id}": {
        get: {
          operationId: "getProduct",
          tags: ["Products"],
          summary: "Get one product",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          responses: {
            "200": {
              description: "The product",
              content: json(ref("Product")),
            },
            "404": errorResponse("No product with this id (code: not_found)"),
          },
        },
      },
      "/auth/login": {
        post: {
          operationId: "login",
          tags: ["Auth"],
          summary: "Sign in; sets the refresh cookie",
          requestBody: { required: true, content: json(ref("LoginRequest")) },
          responses: {
            "200": {
              description: "Signed in. Also sets the fde_refresh cookie.",
              content: json(ref("LoginResponse")),
            },
            "400": errorResponse("Invalid body (code: validation_failed)"),
            "401": errorResponse(
              "Wrong email or password (code: invalid_credentials)",
            ),
          },
        },
      },
      "/auth/refresh": {
        post: {
          operationId: "refreshAccessToken",
          tags: ["Auth"],
          summary: "Exchange the refresh cookie for a new access token",
          security: [{ refreshCookie: [] }],
          responses: {
            "200": {
              description: "New access token. The refresh cookie is rotated.",
              content: json(ref("AccessToken")),
            },
            "401": errorResponse(
              "Cookie missing or invalid (code: refresh_failed)",
            ),
          },
        },
      },
      "/auth/logout": {
        post: {
          operationId: "logout",
          tags: ["Auth"],
          summary: "Clear the refresh cookie",
          responses: { "204": { description: "Signed out" } },
        },
      },
      "/orders": {
        get: {
          operationId: "listOrders",
          tags: ["Orders"],
          summary: "One page of the user's orders, filtered and sorted",
          security: [{ bearerAuth: [] }],
          parameters: orderQueryParameters(),
          responses: {
            "200": {
              description: "A page of orders",
              content: json(ref("OrderPage")),
            },
            "400": errorResponse("Invalid query (code: validation_failed)"),
            "401": unauthorized,
          },
        },
        post: {
          operationId: "createOrder",
          tags: ["Orders"],
          summary: "Place an order",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "Idempotency-Key",
              in: "header",
              required: true,
              description:
                "Unique per checkout attempt. A repeated key must return the original order, not create a second one.",
              schema: { type: "string", format: "uuid" },
            },
          ],
          requestBody: {
            required: true,
            content: json(ref("CreateOrderRequest")),
          },
          responses: {
            "201": {
              description: "Order created",
              content: json(ref("Order")),
            },
            "400": errorResponse("Invalid order (code: validation_failed)"),
            "401": unauthorized,
          },
        },
      },
      "/orders/{id}": {
        patch: {
          operationId: "cancelOrder",
          tags: ["Orders"],
          summary: "Cancel an order that hasn't shipped",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          requestBody: { required: true, content: json(ref("OrderPatch")) },
          responses: {
            "200": {
              description: "The cancelled order",
              content: json(ref("Order")),
            },
            "400": errorResponse("Invalid body (code: validation_failed)"),
            "401": unauthorized,
            "404": errorResponse("No such order (code: not_found)"),
            "409": errorResponse(
              "Order already shipped or delivered (code: conflict)",
            ),
          },
        },
      },
    },
  };
}
