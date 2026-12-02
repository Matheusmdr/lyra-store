import { describe, it, expect, vi } from "vitest";
import request from "supertest";

import { createApp } from "../app";
import type { StripeGateway, StripeCheckoutSessionResult } from "../lib/stripe";
import type { StorageGateway } from "../lib/s3";
import type { StoreRepository, OrderRecord, ProductRecord } from "../repositories/store.repository";
import { createStoreRouter, type StoreRouterDependencies } from "../routes/store.routes";

// --- Mock data ---

const MOCK_CATEGORY = {
  id: "cat_001",
  name: "Áudio",
  slug: "audio",
  active: true,
  sortOrder: 1,
  productCount: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const MOCK_PRODUCT: ProductRecord = {
  id: "prod_001",
  slug: "mock-headphones",
  name: "Mock Headphones",
  subtitle: "High quality headphones",
  description: "Description of mock headphones.",
  priceCents: 100_00,
  categoryId: "cat_001",
  category: "Áudio",
  categorySlug: "audio",
  imageUrl: "/products/mock.svg",
  badge: null,
  specs: ["Spec A"],
  stock: 10,
  requiresShipping: true,
  active: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function createMockOrder(overrides: Partial<OrderRecord> = {}): OrderRecord {
  return {
    id: "order_001",
    orderNumber: "LYR-2026-ABC123",
    userId: null,
    customerName: "Test User",
    customerEmail: "test@example.com",
    customerDocument: null,
    shippingAddress: null,
    status: "PENDING",
    paymentStatus: "PENDING",
    currency: "brl",
    subtotalCents: 100_00,
    totalCents: 100_00,
    shippingCents: 0,
    guestAccessTokenHash: null,
    stripeSessionId: null,
    stripePaymentIntentId: null,
    stripeCheckoutUrl: null,
    stockDeducted: false,
    stockReserved: false,
    paidAt: null,
    fulfillmentStatus: "UNFULFILLED",
    trackingCode: null,
    shippedAt: null,
    deliveredAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    items: [
      {
        id: "oi_001",
        orderId: "order_001",
        productId: "prod_001",
        productName: "Mock Headphones",
        productSlug: "mock-headphones",
        productImageUrl: "/products/mock.svg",
        unitPriceCents: 100_00,
        quantity: 1,
        totalCents: 100_00,
        requiresShipping: true,
      },
    ],
    ...overrides,
  };
}

// --- Mock factories ---

function createMockRepo(overrides: Partial<StoreRepository> = {}): StoreRepository {
  return {
    listProducts: vi.fn().mockResolvedValue([MOCK_PRODUCT]),
    listCategories: vi.fn().mockResolvedValue([MOCK_CATEGORY]),
    findCategoryById: vi.fn().mockResolvedValue(MOCK_CATEGORY),
    findCategoryBySlug: vi.fn().mockResolvedValue(null),
    findCategoryByName: vi.fn().mockResolvedValue(null),
    createCategory: vi.fn().mockResolvedValue(MOCK_CATEGORY),
    updateCategory: vi.fn().mockResolvedValue(MOCK_CATEGORY),
    countProductsByCategoryId: vi.fn().mockResolvedValue(0),
    deleteCategory: vi.fn().mockResolvedValue(true),
    findProductBySlug: vi.fn().mockResolvedValue(null),
    findProductById: vi.fn().mockResolvedValue(MOCK_PRODUCT),
    findDigitalAssetKeyByProductId: vi.fn().mockResolvedValue("downloads/demo.zip"),
    findProductsByIds: vi.fn().mockResolvedValue([MOCK_PRODUCT]),
    createProduct: vi.fn().mockResolvedValue(MOCK_PRODUCT),
    updateProduct: vi.fn().mockResolvedValue(MOCK_PRODUCT),
    countOrderItemsByProductId: vi.fn().mockResolvedValue(0),
    deleteProduct: vi.fn().mockResolvedValue(true),
    getCartByUserId: vi.fn().mockResolvedValue([]),
    upsertCartItem: vi.fn().mockResolvedValue(undefined),
    setCartItemQuantity: vi.fn().mockResolvedValue(undefined),
    removeCartItem: vi.fn().mockResolvedValue(undefined),
    clearCartByUserId: vi.fn().mockResolvedValue(undefined),
    createOrder: vi.fn().mockResolvedValue(createMockOrder()),
    attachStripeSession: vi.fn().mockResolvedValue(
      createMockOrder({
        stripeSessionId: "cs_test_session",
        stripeCheckoutUrl: "https://checkout.stripe.com/pay/cs_test_session",
      }),
    ),
    findOrderById: vi.fn().mockResolvedValue(createMockOrder()),
    findOrderByStripeSessionId: vi.fn().mockResolvedValue(null),
    findOrderByPaymentIntentId: vi.fn().mockResolvedValue(null),
    listOrdersByUserId: vi.fn().mockResolvedValue([createMockOrder()]),
    listAllOrders: vi.fn().mockResolvedValue([createMockOrder()]),
    markOrderPaidAndDeductStock: vi.fn().mockResolvedValue(
      createMockOrder({ status: "PAID", paymentStatus: "PAID", paidAt: new Date() }),
    ),
    markOrderTerminalStatus: vi.fn().mockResolvedValue(
      createMockOrder({ status: "CANCELED", paymentStatus: "CANCELED" }),
    ),
    markOrderRefunded: vi.fn().mockResolvedValue(createMockOrder({ status: "REFUNDED", paymentStatus: "REFUNDED" })),
    markOrderRefundPending: vi.fn().mockResolvedValue(createMockOrder({ status: "REFUND_PENDING", paymentStatus: "REFUND_PENDING" })),
    markOrderRefundFailed: vi.fn().mockResolvedValue(createMockOrder({ status: "PAID", paymentStatus: "PAID" })),
    updateOrderFulfillment: vi.fn().mockImplementation(async (_id, _expected, status, trackingCode) =>
      createMockOrder({
        status: "PAID",
        paymentStatus: "PAID",
        fulfillmentStatus: status,
        trackingCode: status === "SHIPPED" ? trackingCode ?? null : null,
        shippedAt: status === "SHIPPED" ? new Date() : null,
        deliveredAt: status === "DELIVERED" ? new Date() : null,
      }),
    ),
    ...overrides,
  };
}

function createMockStripe(overrides: Partial<StripeGateway> = {}): StripeGateway {
  return {
    isConfigured: vi.fn().mockReturnValue(true),
    createCheckoutSession: vi.fn().mockResolvedValue({
      id: "cs_test_session",
      url: "https://checkout.stripe.com/pay/cs_test_session",
      paymentStatus: "unpaid",
      status: "open",
      paymentIntentId: "pi_test_123",
      metadata: { orderId: "order_001" },
    } satisfies StripeCheckoutSessionResult),
    retrieveCheckoutSession: vi.fn().mockResolvedValue({
      id: "cs_test_session",
      url: null,
      paymentStatus: "paid",
      status: "complete",
      paymentIntentId: "pi_test_123",
      metadata: { orderId: "order_001" },
    } satisfies StripeCheckoutSessionResult),
    expireCheckoutSession: vi.fn().mockResolvedValue({
      id: "cs_test_session",
      url: null,
      paymentStatus: "unpaid",
      status: "expired",
      paymentIntentId: null,
      metadata: { orderId: "order_001" },
    } satisfies StripeCheckoutSessionResult),
    refundPaymentIntent: vi.fn().mockResolvedValue("succeeded"),
    constructWebhookEvent: vi.fn().mockReturnValue({
      type: "checkout.session.completed",
      session: {
        id: "cs_test_session",
        url: null,
        paymentStatus: "paid",
        status: "complete",
        paymentIntentId: "pi_test_123",
        metadata: { orderId: "order_001" },
      },
    }),
    ...overrides,
  };
}

function buildTestApp(
  depsOverrides: {
    repo?: Partial<StoreRepository>;
    stripe?: Partial<StripeGateway>;
    session?: { user: { id: string; name: string; email: string; role: string } } | null;
    digitalAssets?: StorageGateway;
    shippingFeeCents?: number;
  } = {},
) {
  const repo = createMockRepo(depsOverrides.repo);
  const stripe = createMockStripe(depsOverrides.stripe);

  const deps: StoreRouterDependencies = {
    repo,
    stripe,
    resolveSession: vi.fn().mockResolvedValue(depsOverrides.session ?? null),
    webAppUrl: "http://localhost:3001",
    shippingFeeCents: depsOverrides.shippingFeeCents,
    digitalAssets: depsOverrides.digitalAssets,
  };

  const app = createApp({
    corsOrigin: "http://localhost:3001",
    registerRoutes: (expressApp) => {
      expressApp.use("/api", createStoreRouter(deps));
    },
  });

  return { app, repo, stripe, deps };
}

// --- Test suites ---

describe("Store API — Checkout flow", () => {
  describe("download de produto digital", () => {
    const paidDigitalOrder = createMockOrder({
      userId: "user_001",
      status: "PAID",
      paymentStatus: "PAID",
      items: [{ ...createMockOrder().items[0]!, requiresShipping: false }],
    });
    const digitalAssets: StorageGateway = {
      ensureBucket: vi.fn(),
      uploadObject: vi.fn(),
      uploadProductImage: vi.fn(),
      downloadDigitalAsset: vi.fn().mockResolvedValue({ body: Buffer.from("zip"), filename: "kit.zip" }),
    };

    it("bloqueia download sem autenticação do dono", async () => {
      const { app } = buildTestApp({ repo: { findOrderById: vi.fn().mockResolvedValue(paidDigitalOrder) }, digitalAssets });
      const response = await request(app).get("/api/payments/order_001/download/prod_001");
      expect(response.status).toBe(403);
      expect(digitalAssets.downloadDigitalAsset).not.toHaveBeenCalled();
    });

    it("só libera o arquivo depois de o pedido estar pago", async () => {
      const pending = { ...paidDigitalOrder, status: "PENDING" as const, paymentStatus: "PENDING" as const };
      const { app } = buildTestApp({
        repo: { findOrderById: vi.fn().mockResolvedValue(pending) },
        session: { user: { id: "user_001", name: "Buyer", email: "buyer@example.com", role: "CUSTOMER" } },
        digitalAssets,
      });
      const response = await request(app).get("/api/payments/order_001/download/prod_001");
      expect(response.status).toBe(409);
      expect(digitalAssets.downloadDigitalAsset).not.toHaveBeenCalled();
    });

    it("entrega o arquivo privado ao dono do pedido pago", async () => {
      const { app } = buildTestApp({
        repo: { findOrderById: vi.fn().mockResolvedValue(paidDigitalOrder) },
        session: { user: { id: "user_001", name: "Buyer", email: "buyer@example.com", role: "CUSTOMER" } },
        digitalAssets,
      });
      const response = await request(app).get("/api/payments/order_001/download/prod_001");
      expect(response.status).toBe(200);
      expect(response.headers["content-disposition"]).toContain("kit.zip");
      expect(digitalAssets.downloadDigitalAsset).toHaveBeenCalledWith("downloads/demo.zip");
    });
  });

  describe("ações do pedido", () => {
    const owner = { user: { id: "user_001", name: "Buyer", email: "buyer@example.com", role: "CUSTOMER" } };

    it("cancela pedido pendente encerrando a sessão do Stripe e liberando reserva", async () => {
      const pending = createMockOrder({ userId: "user_001", stripeSessionId: "cs_test_session", stockReserved: true });
      const { app, stripe, repo } = buildTestApp({
        session: owner,
        stripe: { retrieveCheckoutSession: vi.fn().mockResolvedValue({
          id: "cs_test_session", url: null, paymentStatus: "unpaid", status: "open", paymentIntentId: null,
        }) },
        repo: { findOrderById: vi.fn().mockResolvedValue(pending) },
      });
      const response = await request(app).post("/api/orders/order_001/cancel");
      expect(response.status).toBe(200);
      expect(stripe.expireCheckoutSession).toHaveBeenCalledWith("cs_test_session");
      expect(repo.markOrderTerminalStatus).toHaveBeenCalledWith("order_001", "CANCELED", "CANCELED");
    });

    it("nega cancelamento de pedido de outra conta", async () => {
      const { app, stripe } = buildTestApp({ session: owner });
      const response = await request(app).post("/api/orders/order_001/cancel");
      expect(response.status).toBe(403);
      expect(stripe.expireCheckoutSession).not.toHaveBeenCalled();
    });

    it("solicita estorno idempotente ao Stripe antes de marcar o pedido estornado", async () => {
      const paid = createMockOrder({
        userId: "user_001",
        status: "PAID",
        paymentStatus: "PAID",
        stripePaymentIntentId: "pi_test_123",
      });
      const { app, stripe, repo } = buildTestApp({
        session: owner,
        repo: { findOrderById: vi.fn().mockResolvedValue(paid) },
      });
      const response = await request(app).post("/api/orders/order_001/refund");
      expect(response.status).toBe(200);
      expect(stripe.refundPaymentIntent).toHaveBeenCalledWith("pi_test_123", "order_001");
      expect(repo.markOrderRefunded).toHaveBeenCalledWith("order_001");
    });

    it("mantém estado de processamento quando o Stripe aceita estorno pendente", async () => {
      const paid = createMockOrder({ userId: "user_001", status: "PAID", paymentStatus: "PAID", stripePaymentIntentId: "pi_test_123" });
      const { app, repo } = buildTestApp({
        session: owner,
        stripe: { refundPaymentIntent: vi.fn().mockResolvedValue("pending") },
        repo: { findOrderById: vi.fn().mockResolvedValue(paid) },
      });
      const response = await request(app).post("/api/orders/order_001/refund");
      expect(response.status).toBe(200);
      expect(response.body.order.paymentStatus).toBe("REFUND_PENDING");
      expect(repo.markOrderRefundPending).toHaveBeenCalledWith("order_001");
      expect(repo.markOrderRefunded).not.toHaveBeenCalled();
    });
  });

  describe("admin and cart access", () => {
    it("requires authentication for cart routes", async () => {
      const { app } = buildTestApp();
      const response = await request(app).get("/api/cart");
      expect(response.status).toBe(401);
    });

    it("blocks customer role and allows admin role on admin routes", async () => {
      const customerApp = buildTestApp({
        session: { user: { id: "u1", name: "User", email: "user@test.com", role: "CUSTOMER" } },
      }).app;
      expect((await request(customerApp).get("/api/admin/products")).status).toBe(403);

      const { app, repo } = buildTestApp({
        session: { user: { id: "admin1", name: "Admin", email: "admin@test.com", role: "ADMIN" } },
      });
      const response = await request(app).get("/api/admin/products");
      expect(response.status).toBe(200);
      expect(response.body.products).toHaveLength(1);
      expect(repo.listProducts).toHaveBeenCalledWith(expect.objectContaining({ includeInactive: true }));
    });

    it("requires an admin role to update order fulfillment", async () => {
      const { app } = buildTestApp({
        session: { user: { id: "customer1", name: "Customer", email: "customer@test.com", role: "CUSTOMER" } },
      });
      const response = await request(app)
        .patch("/api/admin/orders/order_001/fulfillment")
        .send({ status: "PROCESSING" });
      expect(response.status).toBe(403);
    });

    it("advances a paid order to preparation and returns its fulfillment state", async () => {
      const { app, repo } = buildTestApp({
        session: { user: { id: "admin1", name: "Admin", email: "admin@test.com", role: "ADMIN" } },
        repo: { findOrderById: vi.fn().mockResolvedValue(createMockOrder({ status: "PAID", paymentStatus: "PAID" })) },
      });
      const response = await request(app)
        .patch("/api/admin/orders/order_001/fulfillment")
        .send({ status: "PROCESSING" });

      expect(response.status).toBe(200);
      expect(response.body.order.fulfillmentStatus).toBe("PROCESSING");
      expect(repo.updateOrderFulfillment).toHaveBeenCalledWith("order_001", "UNFULFILLED", "PROCESSING", undefined);
    });

    it("rejects shipment before payment and skips in the fulfillment sequence", async () => {
      const admin = { user: { id: "admin1", name: "Admin", email: "admin@test.com", role: "ADMIN" as const } };
      const unpaid = buildTestApp({ session: admin }).app;
      expect((await request(unpaid).patch("/api/admin/orders/order_001/fulfillment").send({ status: "PROCESSING" })).status).toBe(409);

      const paid = buildTestApp({
        session: admin,
        repo: { findOrderById: vi.fn().mockResolvedValue(createMockOrder({ status: "PAID", paymentStatus: "PAID" })) },
      });
      expect((await request(paid.app).patch("/api/admin/orders/order_001/fulfillment").send({ status: "SHIPPED", trackingCode: "BR123456789" })).status).toBe(409);
      expect(paid.repo.updateOrderFulfillment).not.toHaveBeenCalled();
    });

    it("validates and creates an admin category without a manually supplied slug", async () => {
      const { app, repo } = buildTestApp({
        session: { user: { id: "admin1", name: "Admin", email: "admin@test.com", role: "ADMIN" } },
        repo: {
          findCategoryByName: vi.fn().mockResolvedValue(null),
          findCategoryBySlug: vi.fn().mockResolvedValue(null),
          createCategory: vi.fn().mockImplementation(async (input) => ({ ...MOCK_CATEGORY, ...input })),
        },
      });

      const response = await request(app).post("/api/admin/categories").send({
        name: "Áudio portátil", sortOrder: 0, active: true,
      });
      expect(response.status).toBe(201);
      expect(response.body.category.slug).toBe("audio-portatil");
      expect(repo.createCategory).toHaveBeenCalledWith(expect.objectContaining({ slug: "audio-portatil" }));
    });
  });

  describe("POST /api/checkout", () => {
    it("cria checkout com payload válido e retorna 201 com orderId e checkoutUrl", async () => {
      const { app, repo, stripe } = buildTestApp();

      const res = await request(app)
        .post("/api/checkout")
        .send({
          customerName: "Mariana Costa",
          customerEmail: "mariana@test.com",
          shippingAddress: "Rua de teste, 100, Centro, SÃ£o Paulo - SP, 01000-000",
          items: [{ productId: "prod_001", quantity: 1 }],
        });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        orderId: expect.any(String),
        orderNumber: expect.any(String),
        checkoutUrl: expect.stringContaining("https://checkout.stripe.com"),
        stripeSessionId: "cs_test_session",
        status: "PENDING",
        paymentStatus: "PENDING",
        totalCents: expect.any(Number),
      });

      expect(repo.findProductsByIds).toHaveBeenCalledWith(["prod_001"]);
      expect(repo.createOrder).toHaveBeenCalled();
      expect(stripe.createCheckoutSession).toHaveBeenCalled();
      expect(repo.attachStripeSession).toHaveBeenCalled();
    });

    it("mantém pedido e estoque reservados se não consegue confirmar o fechamento da sessão Stripe", async () => {
      const { app, repo, stripe } = buildTestApp({
        repo: { attachStripeSession: vi.fn().mockRejectedValue(new Error("database unavailable")) },
        stripe: { expireCheckoutSession: vi.fn().mockRejectedValue(new Error("Stripe unavailable")) },
      });

      const response = await request(app).post("/api/checkout").send({
        customerName: "Mariana Costa",
        customerEmail: "mariana@test.com",
        shippingAddress: "Rua de teste, 100, Centro, São Paulo - SP, 01000-000",
        items: [{ productId: "prod_001", quantity: 1 }],
      });

      expect(response.status).toBe(500);
      expect(stripe.expireCheckoutSession).toHaveBeenCalledWith("cs_test_session");
      expect(repo.markOrderTerminalStatus).not.toHaveBeenCalled();
    });

    it("libera reserva quando Stripe confirma que a sessão aberta foi encerrada", async () => {
      const { app, repo, stripe } = buildTestApp({
        repo: { attachStripeSession: vi.fn().mockRejectedValue(new Error("database unavailable")) },
      });

      const response = await request(app).post("/api/checkout").send({
        customerName: "Mariana Costa",
        customerEmail: "mariana@test.com",
        shippingAddress: "Rua de teste, 100, Centro, São Paulo - SP, 01000-000",
        items: [{ productId: "prod_001", quantity: 1 }],
      });

      expect(response.status).toBe(500);
      expect(stripe.expireCheckoutSession).toHaveBeenCalledWith("cs_test_session");
      expect(repo.markOrderTerminalStatus).toHaveBeenCalledWith("order_001", "CANCELED", "CANCELED");
    });

    it("rejeita payload inválido com 400 (sem items)", async () => {
      const { app } = buildTestApp();

      const res = await request(app)
        .post("/api/checkout")
        .send({
          customerName: "Test",
          customerEmail: "bad-email",
          items: [],
        });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("error");
    });

    it("rejeita payload inválido com 400 (sem customerName)", async () => {
      const { app } = buildTestApp();

      const res = await request(app)
        .post("/api/checkout")
        .send({
          customerEmail: "valid@test.com",
          items: [{ productId: "prod_001", quantity: 1 }],
        });

      expect(res.status).toBe(400);
    });

    it("retorna 404 se produto não existe", async () => {
      const { app } = buildTestApp({
        repo: {
          findProductsByIds: vi.fn().mockResolvedValue([]),
        },
      });

      const res = await request(app)
        .post("/api/checkout")
        .send({
          customerName: "Test User",
          customerEmail: "test@test.com",
          items: [{ productId: "prod_missing", quantity: 1 }],
        });

      expect(res.status).toBe(404);
      expect(res.body.error).toContain("disponíveis");
    });

    it("retorna 409 se estoque é insuficiente", async () => {
      const { app } = buildTestApp({
        repo: {
          findProductsByIds: vi.fn().mockResolvedValue([
            { ...MOCK_PRODUCT, stock: 1 },
          ]),
        },
      });

      const res = await request(app)
        .post("/api/checkout")
        .send({
          customerName: "Test User",
          customerEmail: "test@test.com",
          items: [{ productId: "prod_001", quantity: 5 }],
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toContain("Estoque insuficiente");
    });

    it("bloqueia a compra de um produto legado arquivado", async () => {
      const { app, stripe, repo } = buildTestApp({
        repo: {
          findProductsByIds: vi.fn().mockResolvedValue([{
            ...MOCK_PRODUCT,
            requiresShipping: false,
          }]),
        },
      });
      const response = await request(app).post("/api/checkout").send({
        customerName: "Test User",
        customerEmail: "test@example.com",
        items: [{ productId: "prod_001", quantity: 1 }],
      });
      expect(response.status).toBe(409);
      expect(repo.createOrder).not.toHaveBeenCalled();
      expect(stripe.createCheckoutSession).not.toHaveBeenCalled();
    });

    it("cobra o frete fixo uma vez em um pedido com vários produtos físicos", async () => {
      const secondPhysicalProduct = {
        ...MOCK_PRODUCT,
        id: "prod_002",
        slug: "mouse-stand",
        name: "Mouse Stand",
        priceCents: 2500,
        stock: 4,
      };
      const { app, repo, stripe } = buildTestApp({
        shippingFeeCents: 1990,
        repo: { findProductsByIds: vi.fn().mockResolvedValue([MOCK_PRODUCT, secondPhysicalProduct]) },
      });
      const response = await request(app).post("/api/checkout").send({
        customerName: "Buyer Test",
        customerEmail: "buyer@example.com",
        shippingAddress: "Rua Teste, 123, São Paulo - SP",
        items: [
          { productId: "prod_001", quantity: 1 },
          { productId: "prod_002", quantity: 1 },
        ],
      });
      expect(response.status).toBe(201);
      expect(repo.createOrder).toHaveBeenCalledWith(expect.objectContaining({
        shippingCents: 1990,
        totalCents: MOCK_PRODUCT.priceCents + secondPhysicalProduct.priceCents + 1990,
      }));
      const stripeItems = vi.mocked(stripe.createCheckoutSession).mock.calls[0]?.[0].items ?? [];
      expect(stripeItems.filter((item) => item.name === "Frete")).toHaveLength(1);
    });

    it("retorna 503 se Stripe não está configurado", async () => {
      const { app } = buildTestApp({
        stripe: { isConfigured: vi.fn().mockReturnValue(false) },
      });

      const res = await request(app)
        .post("/api/checkout")
        .send({
          customerName: "Test User",
          customerEmail: "test@test.com",
          items: [{ productId: "prod_001", quantity: 1 }],
        });

      expect(res.status).toBe(503);
      expect(res.body.error).toContain("Stripe");
    });
  });

  describe("GET /api/payments/:id", () => {
    it("bloqueia pedido de visitante sem o cookie de acesso", async () => {
      const { app, repo } = buildTestApp();

      const res = await request(app).get("/api/payments/order_001");

      expect(res.status).toBe(403);

      expect(repo.findOrderById).toHaveBeenCalledWith("order_001");
    });

    it("sincroniza com Stripe quando pedido está PENDING e tem stripeSessionId", async () => {
      const pendingOrder = createMockOrder({
        userId: "customer1",
        stripeSessionId: "cs_test_session",
        status: "PENDING",
        paymentStatus: "PENDING",
      });

      const { app, stripe, repo } = buildTestApp({
        session: { user: { id: "customer1", name: "User", email: "user@test.com", role: "CUSTOMER" } },
        repo: {
          findOrderById: vi.fn().mockResolvedValue(pendingOrder),
        },
      });

      const res = await request(app).get("/api/payments/order_001");

      expect(res.status).toBe(200);
      expect(stripe.retrieveCheckoutSession).toHaveBeenCalledWith("cs_test_session");
      expect(repo.markOrderPaidAndDeductStock).toHaveBeenCalledWith(
        "order_001",
        "pi_test_123",
      );
    });

    it("retorna 404 para pedido inexistente", async () => {
      const { app } = buildTestApp({
        repo: {
          findOrderById: vi.fn().mockResolvedValue(null),
        },
      });

      const res = await request(app).get("/api/payments/nonexistent_order");

      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/webhooks/stripe", () => {
    it("finaliza o pedido quando o Stripe confirma um estorno pendente", async () => {
      const refundPendingOrder = createMockOrder({
        status: "REFUND_PENDING",
        paymentStatus: "REFUND_PENDING",
      });
      const { app, repo } = buildTestApp({
        repo: {
          findOrderByPaymentIntentId: vi.fn().mockResolvedValue(refundPendingOrder),
        },
        stripe: {
          constructWebhookEvent: vi.fn().mockReturnValue({
            type: "charge.refunded",
            paymentIntentId: "pi_test_123",
            fullyRefunded: true,
          }),
        },
      });

      const response = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("stripe-signature", "test_signature_valid")
        .send(JSON.stringify({ type: "charge.refunded" }));

      expect(response.status).toBe(200);
      expect(repo.markOrderRefunded).toHaveBeenCalledWith("order_001");
    });

    it("processa checkout.session.completed e atualiza pedido para PAID", async () => {
      const { app, repo, stripe } = buildTestApp();

      const payload = JSON.stringify({ type: "checkout.session.completed" });

      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("stripe-signature", "test_signature_valid")
        .send(payload);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        received: true,
        eventType: "checkout.session.completed",
        orderId: "order_001",
      });

      expect(stripe.constructWebhookEvent).toHaveBeenCalled();
      expect(repo.markOrderPaidAndDeductStock).toHaveBeenCalledWith(
        "order_001",
        "pi_test_123",
      );
    });

    it("processa checkout.session.async_payment_succeeded e confirma o pedido", async () => {
      const { app, repo } = buildTestApp({
        stripe: {
          constructWebhookEvent: vi.fn().mockReturnValue({
            type: "checkout.session.async_payment_succeeded",
            session: {
              id: "cs_test_async_paid",
              url: null,
              paymentStatus: "paid",
              status: "complete",
              paymentIntentId: "pi_test_async",
              metadata: { orderId: "order_001" },
            },
          }),
        },
      });

      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("stripe-signature", "test_signature_valid")
        .send(JSON.stringify({ type: "checkout.session.async_payment_succeeded" }));

      expect(res.status).toBe(200);
      expect(repo.markOrderPaidAndDeductStock).toHaveBeenCalledWith("order_001", "pi_test_async");
    });

    it("processa checkout.session.async_payment_failed como falha", async () => {
      const { app, repo } = buildTestApp({
        stripe: {
          constructWebhookEvent: vi.fn().mockReturnValue({
            type: "checkout.session.async_payment_failed",
            session: {
              id: "cs_test_async_failed",
              url: null,
              paymentStatus: "unpaid",
              status: "complete",
              paymentIntentId: "pi_test_async_failed",
              metadata: { orderId: "order_001" },
            },
          }),
        },
      });

      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("stripe-signature", "test_signature_valid")
        .send(JSON.stringify({ type: "checkout.session.async_payment_failed" }));

      expect(res.status).toBe(200);
      expect(repo.markOrderTerminalStatus).toHaveBeenCalledWith("order_001", "FAILED", "FAILED");
    });

    it("processa checkout.session.expired e marca pedido como CANCELED", async () => {
      const { app, repo } = buildTestApp({
        stripe: {
          constructWebhookEvent: vi.fn().mockReturnValue({
            type: "checkout.session.expired",
            session: {
              id: "cs_test_expired",
              url: null,
              paymentStatus: "unpaid",
              status: "expired",
              paymentIntentId: null,
              metadata: { orderId: "order_001" },
            },
          }),
        },
      });

      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("stripe-signature", "test_signature_valid")
        .send(JSON.stringify({ type: "checkout.session.expired" }));

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        received: true,
        eventType: "checkout.session.expired",
      });

      expect(repo.markOrderTerminalStatus).toHaveBeenCalledWith(
        "order_001",
        "CANCELED",
        "CANCELED",
      );
    });

    it("mantém o pedido pendente quando uma tentativa de cartão falha", async () => {
      const { app, repo } = buildTestApp({
        stripe: {
          constructWebhookEvent: vi.fn().mockReturnValue({
            type: "payment_intent.payment_failed",
            paymentIntentId: "pi_test_failed",
            orderId: "order_001",
          }),
        },
      });

      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("stripe-signature", "test_signature_valid")
        .send(JSON.stringify({ type: "payment_intent.payment_failed" }));

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        received: true,
        eventType: "payment_intent.payment_failed",
        ignored: true,
      });
      expect(repo.markOrderTerminalStatus).not.toHaveBeenCalled();
    });

    it("retorna 400 quando stripe-signature está ausente", async () => {
      const { app } = buildTestApp();

      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .send(JSON.stringify({ type: "checkout.session.completed" }));

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("stripe-signature");
    });

    it("retorna evento ignorado para evento desconhecido", async () => {
      const { app } = buildTestApp({
        stripe: {
          constructWebhookEvent: vi.fn().mockReturnValue({
            type: "unknown.event.type",
          }),
        },
      });

      const res = await request(app)
        .post("/api/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("stripe-signature", "test_valid")
        .send(JSON.stringify({ type: "unknown.event.type" }));

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        received: true,
        eventType: "unknown.event.type",
      });
    });
  });
});
