import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import { createPrismaClient } from "@app/db";

import { createPrismaStoreRepository } from "../repositories/store.repository";

const databaseUrl = process.env.DATABASE_URL;
const database = databaseUrl ? createPrismaClient({ DATABASE_URL: databaseUrl }) : null;
const repository = database ? createPrismaStoreRepository(database) : null;
const describeDatabase = describe.skipIf(process.env.RUN_DB_INTEGRATION_TESTS !== "true");

type InventoryFixture = {
  categoryId: string;
  productId: string;
  orderNumbers: string[];
};

async function createInventoryFixture(stock: number, orderCount: number): Promise<InventoryFixture> {
  if (!database || !repository) {
    throw new Error("Database integration tests require DATABASE_URL and RUN_DB_INTEGRATION_TESTS=true.");
  }

  const suffix = randomUUID();
  const category = await database.category.create({
    data: { name: `Integration ${suffix}`, slug: `integration-${suffix}`, active: true },
  });
  const product = await database.product.create({
    data: {
      slug: `integration-${suffix}`,
      name: "Integration stock item",
      subtitle: "Physical product used by a database integration test",
      description: "A sufficiently long description for the PostgreSQL integration fixture.",
      priceCents: 2500,
      categoryId: category.id,
      imageUrl: "/products/integration.svg",
      stock,
      requiresShipping: true,
      active: true,
    },
  });

  return {
    categoryId: category.id,
    productId: product.id,
    orderNumbers: Array.from({ length: orderCount }, (_, index) => `IT-${suffix}-${index}`),
  };
}

function createOrderData(fixture: InventoryFixture, orderNumber: string, quantity = 1) {
  return {
    orderNumber,
    userId: null,
    customerName: "Integration Test",
    customerEmail: "integration@example.test",
    shippingAddress: "1 Test Street, Test City",
    subtotalCents: 2500 * quantity,
    shippingCents: 1990,
    totalCents: 2500 * quantity + 1990,
    items: [{
      productId: fixture.productId,
      productName: "Integration stock item",
      productSlug: "integration-stock-item",
      productImageUrl: "/products/integration.svg",
      unitPriceCents: 2500,
      quantity,
      totalCents: 2500 * quantity,
      requiresShipping: true,
    }],
  };
}

async function cleanFixture(fixture: InventoryFixture) {
  if (!database) return;
  await database.order.deleteMany({ where: { orderNumber: { in: fixture.orderNumbers } } });
  await database.product.deleteMany({ where: { id: fixture.productId } });
  await database.category.deleteMany({ where: { id: fixture.categoryId } });
}

afterAll(async () => {
  await database?.$disconnect();
});

describeDatabase("PostgreSQL inventory integration", () => {
  it("allows only one concurrent checkout to reserve the final unit", async () => {
    const fixture = await createInventoryFixture(1, 2);
    try {
      const outcomes = await Promise.allSettled(
        fixture.orderNumbers.map((orderNumber) =>
          repository!.createOrder(createOrderData(fixture, orderNumber)),
        ),
      );

      expect(outcomes.filter((outcome) => outcome.status === "fulfilled")).toHaveLength(1);
      expect(outcomes.filter((outcome) => outcome.status === "rejected")).toHaveLength(1);
      await expect(database!.product.findUniqueOrThrow({ where: { id: fixture.productId } }))
        .resolves.toMatchObject({ stock: 0 });
      await expect(database!.order.findMany({
        where: { orderNumber: { in: fixture.orderNumbers } },
      })).resolves.toHaveLength(1);
    } finally {
      await cleanFixture(fixture);
    }
  });

  it("returns a reserved unit once when an order reaches a terminal state", async () => {
    const fixture = await createInventoryFixture(4, 1);
    try {
      const order = await repository!.createOrder(createOrderData(fixture, fixture.orderNumbers[0]!));
      await repository!.markOrderTerminalStatus(order.id, "CANCELED", "CANCELED");
      await repository!.markOrderTerminalStatus(order.id, "CANCELED", "CANCELED");

      await expect(database!.product.findUniqueOrThrow({ where: { id: fixture.productId } }))
        .resolves.toMatchObject({ stock: 4 });
      await expect(database!.order.findUniqueOrThrow({ where: { id: order.id } }))
        .resolves.toMatchObject({ status: "CANCELED", stockReserved: false });
    } finally {
      await cleanFixture(fixture);
    }
  });

  it("converts a reservation to a sale without deducting stock twice", async () => {
    const fixture = await createInventoryFixture(4, 1);
    try {
      const order = await repository!.createOrder(createOrderData(fixture, fixture.orderNumbers[0]!));
      await repository!.markOrderPaidAndDeductStock(order.id, "pi_integration_test");
      await repository!.markOrderPaidAndDeductStock(order.id, "pi_integration_test");

      await expect(database!.product.findUniqueOrThrow({ where: { id: fixture.productId } }))
        .resolves.toMatchObject({ stock: 3 });
      await expect(database!.order.findUniqueOrThrow({ where: { id: order.id } }))
        .resolves.toMatchObject({ status: "PAID", stockReserved: false, stockDeducted: true });
    } finally {
      await cleanFixture(fixture);
    }
  });

  it("persists the paid order fulfillment sequence and optional tracking code", async () => {
    const fixture = await createInventoryFixture(2, 1);
    try {
      const order = await repository!.createOrder(createOrderData(fixture, fixture.orderNumbers[0]!));
      await repository!.markOrderPaidAndDeductStock(order.id, "pi_fulfillment_test");

      const processing = await repository!.updateOrderFulfillment(order.id, "UNFULFILLED", "PROCESSING");
      expect(processing).toMatchObject({ paymentStatus: "PAID", fulfillmentStatus: "PROCESSING" });

      const shipped = await repository!.updateOrderFulfillment(order.id, "PROCESSING", "SHIPPED", "BR123456789");
      expect(shipped).toMatchObject({ fulfillmentStatus: "SHIPPED", trackingCode: "BR123456789" });
      expect(shipped?.shippedAt).toBeInstanceOf(Date);

      const delivered = await repository!.updateOrderFulfillment(order.id, "SHIPPED", "DELIVERED");
      expect(delivered).toMatchObject({ fulfillmentStatus: "DELIVERED", trackingCode: "BR123456789" });
      expect(delivered?.deliveredAt).toBeInstanceOf(Date);
    } finally {
      await cleanFixture(fixture);
    }
  });
});
