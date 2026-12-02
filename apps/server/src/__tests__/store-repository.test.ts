import type { Database, Prisma } from "@app/db";
import { describe, expect, it, vi } from "vitest";

import { HttpError } from "../app";
import { createPrismaStoreRepository } from "../repositories/store.repository";

const pendingOrder = {
  id: "order_1",
  status: "PENDING",
  paymentStatus: "PENDING",
  stockReserved: false,
  stockDeducted: false,
  userId: null,
  paidAt: null,
  items: [{ id: "item_1", productId: "product_1", productName: "Produto", quantity: 2, requiresShipping: true }],
};

function repositoryWithTransaction(overrides: {
  order?: Record<string, unknown>;
  claimCount?: number;
  stockCount?: number;
} = {}) {
  const order = { ...pendingOrder, ...overrides.order };
  const tx = {
    order: {
      findUnique: vi.fn().mockResolvedValue(order),
      findUniqueOrThrow: vi.fn().mockResolvedValue(order),
      updateMany: vi.fn().mockImplementation(async ({ data }: { data: Record<string, unknown> }) => {
        const count = overrides.claimCount ?? 1;
        if (count > 0) Object.assign(order, data);
        return { count };
      }),
      update: vi.fn().mockResolvedValue({ ...order, status: "PAID", paymentStatus: "PAID", stockDeducted: true }),
    },
    product: { updateMany: vi.fn().mockResolvedValue({ count: overrides.stockCount ?? 1 }) },
    cartItem: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
  };
  const db = {
    $transaction: vi.fn(async (callback: (tx: Prisma.TransactionClient) => unknown) =>
      callback(tx as unknown as Prisma.TransactionClient)),
  } as unknown as Database;
  return { repo: createPrismaStoreRepository(db), tx, db };
}

describe("order payment transaction", () => {
  it("deducts inventory conditionally and only then marks the order paid", async () => {
    const { repo, tx } = repositoryWithTransaction();

    const result = await repo.markOrderPaidAndDeductStock("order_1", "pi_1");

    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: "order_1", status: "PENDING", stockDeducted: false },
      data: expect.objectContaining({
        status: "PAID",
        paymentStatus: "PAID",
        stockReserved: false,
        stockDeducted: true,
        stripePaymentIntentId: "pi_1",
      }),
    });
    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: "product_1", stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    });
    expect(tx.order.update).not.toHaveBeenCalled();
    expect(result?.status).toBe("PAID");
  });

  it("does not mark a payment fulfilled when stock is insufficient", async () => {
    const { repo, tx } = repositoryWithTransaction({ stockCount: 0 });

    await expect(repo.markOrderPaidAndDeductStock("order_1", "pi_1")).rejects.toMatchObject({
      statusCode: 409,
    } satisfies Partial<HttpError>);
    expect(tx.order.update).not.toHaveBeenCalled();
  });

  it("does not deduct inventory again when another delivery already claimed the order", async () => {
    const paidOrder = { ...pendingOrder, status: "PAID", paymentStatus: "PAID", stockDeducted: true };
    const { repo, tx } = repositoryWithTransaction({ claimCount: 0 });
    tx.order.findUniqueOrThrow.mockResolvedValue(paidOrder);

    await repo.markOrderPaidAndDeductStock("order_1", "pi_1");

    expect(tx.product.updateMany).not.toHaveBeenCalled();
    expect(tx.order.update).not.toHaveBeenCalled();
    expect(tx.order.findUniqueOrThrow).toHaveBeenCalled();
  });

  it("returns an already-paid order without touching stock", async () => {
    const { repo, tx } = repositoryWithTransaction({
      order: { status: "PAID", paymentStatus: "PAID", stockDeducted: true },
    });

    await repo.markOrderPaidAndDeductStock("order_1", "pi_1");

    expect(tx.order.updateMany).not.toHaveBeenCalled();
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });
});
