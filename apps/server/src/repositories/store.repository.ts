import {
  type Database,
  type FulfillmentStatus,
  type OrderStatus,
  type PaymentStatus,
  type Prisma,
} from "@app/db";

import type {
  CreateCategoryInput,
  CreateProductInput,
  ProductQueryInput,
  UpdateCategoryInput,
  UpdateProductInput,
} from "../schemas/store.schema";
import { HttpError } from "../app";

export type CategoryRecord = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  sortOrder: number;
  productCount?: number;
  createdAt: Date;
  updatedAt: Date;
};

export type ProductRecord = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  priceCents: number;
  categoryId: string;
  category: string;
  categorySlug?: string;
  imageUrl: string;
  badge: string | null;
  specs: string[];
  stock: number;
  requiresShipping: boolean;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type CartItemRecord = {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  product: ProductRecord;
};

export type OrderItemRecord = {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImageUrl: string;
  unitPriceCents: number;
  quantity: number;
  totalCents: number;
  requiresShipping: boolean;
};

export type OrderRecord = {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerDocument: string | null;
  shippingAddress: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  currency: string;
  subtotalCents: number;
  totalCents: number;
  shippingCents: number;
  guestAccessTokenHash: string | null;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  stripeCheckoutUrl: string | null;
  stockDeducted: boolean;
  stockReserved: boolean;
  paidAt: Date | null;
  fulfillmentStatus: FulfillmentStatus;
  trackingCode: string | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items: OrderItemRecord[];
};

export type CreateOrderData = {
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerDocument?: string;
  shippingAddress?: string;
  subtotalCents: number;
  totalCents: number;
  shippingCents: number;
  guestAccessTokenHash?: string;
  items: Array<{
    productId: string;
    productName: string;
    productSlug: string;
    productImageUrl: string;
    unitPriceCents: number;
    quantity: number;
    totalCents: number;
    requiresShipping: boolean;
  }>;
};

export interface StoreRepository {
  listProducts(query: ProductQueryInput & { includeInactive?: boolean }): Promise<ProductRecord[]>;
  listCategories(includeInactive?: boolean): Promise<CategoryRecord[]>;
  findCategoryById(id: string): Promise<CategoryRecord | null>;
  findCategoryBySlug(slug: string): Promise<CategoryRecord | null>;
  findCategoryByName(name: string): Promise<CategoryRecord | null>;
  createCategory(data: CreateCategoryInput & { slug: string }): Promise<CategoryRecord>;
  updateCategory(id: string, data: UpdateCategoryInput): Promise<CategoryRecord | null>;
  countProductsByCategoryId(categoryId: string): Promise<number>;
  deleteCategory(id: string): Promise<boolean>;

  findProductBySlug(slug: string): Promise<ProductRecord | null>;
  findProductById(id: string): Promise<ProductRecord | null>;
  findDigitalAssetKeyByProductId(id: string): Promise<string | null>;
  findProductsByIds(ids: string[]): Promise<ProductRecord[]>;
  createProduct(data: CreateProductInput & { slug: string }): Promise<ProductRecord>;
  updateProduct(id: string, data: UpdateProductInput): Promise<ProductRecord | null>;
  countOrderItemsByProductId(productId: string): Promise<number>;
  deleteProduct(id: string): Promise<boolean>;

  getCartByUserId(userId: string): Promise<CartItemRecord[]>;
  upsertCartItem(userId: string, productId: string, quantity: number): Promise<void>;
  setCartItemQuantity(userId: string, productId: string, quantity: number): Promise<void>;
  removeCartItem(userId: string, productId: string): Promise<void>;
  clearCartByUserId(userId: string): Promise<void>;

  createOrder(data: CreateOrderData): Promise<OrderRecord>;
  attachStripeSession(orderId: string, sessionId: string, checkoutUrl: string | null): Promise<OrderRecord>;
  findOrderById(orderId: string): Promise<OrderRecord | null>;
  findOrderByStripeSessionId(sessionId: string): Promise<OrderRecord | null>;
  findOrderByPaymentIntentId(paymentIntentId: string): Promise<OrderRecord | null>;
  listOrdersByUserId(userId: string): Promise<OrderRecord[]>;
  listAllOrders(): Promise<OrderRecord[]>;
  markOrderPaidAndDeductStock(orderId: string, paymentIntentId?: string | null): Promise<OrderRecord | null>;
  markOrderTerminalStatus(
    orderId: string,
    status: Extract<OrderStatus, "FAILED" | "CANCELED">,
    paymentStatus: Extract<PaymentStatus, "FAILED" | "CANCELED">,
  ): Promise<OrderRecord | null>;
  markOrderRefunded(orderId: string): Promise<OrderRecord | null>;
  markOrderRefundPending(orderId: string): Promise<OrderRecord | null>;
  markOrderRefundFailed(orderId: string): Promise<OrderRecord | null>;
  updateOrderFulfillment(
    orderId: string,
    expectedStatus: FulfillmentStatus,
    status: Exclude<FulfillmentStatus, "NOT_APPLICABLE" | "UNFULFILLED">,
    trackingCode?: string | null,
  ): Promise<OrderRecord | null>;
}

function parseSpecs(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function mapProduct(row: {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  priceCents: number;
  categoryId: string;
  category: { name: string; slug: string };
  imageUrl: string;
  badge: string | null;
  specs: Prisma.JsonValue | null;
  stock: number;
  requiresShipping: boolean;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}): ProductRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    priceCents: row.priceCents,
    categoryId: row.categoryId,
    category: row.category.name,
    categorySlug: row.category.slug,
    imageUrl: row.imageUrl,
    badge: row.badge,
    specs: parseSpecs(row.specs),
    stock: row.stock,
    requiresShipping: row.requiresShipping,
    active: row.active,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function resolveProductOrderBy(
  sort: ProductQueryInput["sort"],
): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return [{ priceCents: "asc" }, { createdAt: "desc" }];
    case "price_desc":
      return [{ priceCents: "desc" }, { createdAt: "desc" }];
    case "name_asc":
      return [{ name: "asc" }];
    case "featured":
    default:
      return [{ badge: "desc" }, { createdAt: "asc" }];
  }
}

export function createPrismaStoreRepository(db: Database): StoreRepository {
  return {
    async listProducts(query) {
      const where: Prisma.ProductWhereInput = {
        ...(query.includeInactive ? {} : { active: true }),
        ...(!query.includeInactive ? { requiresShipping: true } : {}),
        ...(query.category
          ? {
              category: {
                OR: [
                  { slug: query.category },
                  { name: query.category },
                  { id: query.category },
                ],
              },
            }
          : {}),
        ...(query.search
          ? {
              OR: [
                { name: { contains: query.search, mode: "insensitive" } },
                { subtitle: { contains: query.search, mode: "insensitive" } },
                { description: { contains: query.search, mode: "insensitive" } },
                { category: { name: { contains: query.search, mode: "insensitive" } } },
              ],
            }
          : {}),
      };

      const rows = await db.product.findMany({
        where,
        include: { category: { select: { name: true, slug: true } } },
        orderBy: resolveProductOrderBy(query.sort),
      });

      return rows.map(mapProduct);
    },

    async listCategories(includeInactive = false) {
      const visibleProduct: Prisma.ProductWhereInput = {
        active: true,
        requiresShipping: true,
      };
      const rows = await db.category.findMany({
        where: includeInactive
          ? undefined
          : {
              active: true,
              products: { some: visibleProduct },
            },
        include: {
          _count: {
            select: {
              products: includeInactive ? true : { where: visibleProduct },
            },
          },
        },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });

      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        active: row.active,
        sortOrder: row.sortOrder,
        productCount: row._count.products,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }));
    },

    async findCategoryById(id) {
      return db.category.findUnique({ where: { id } });
    },

    async findCategoryBySlug(slug) {
      return db.category.findUnique({ where: { slug } });
    },

    async findCategoryByName(name) {
      return db.category.findFirst({
        where: { name: { equals: name, mode: "insensitive" } },
      });
    },

    async createCategory(data) {
      return db.category.create({
        data: {
          name: data.name,
          slug: data.slug,
          sortOrder: data.sortOrder,
          active: data.active,
        },
      });
    },

    async updateCategory(id, data) {
      const existing = await db.category.findUnique({ where: { id } });
      if (!existing) {
        return null;
      }

      return db.category.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.slug !== undefined ? { slug: data.slug } : {}),
          ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
          ...(data.active !== undefined ? { active: data.active } : {}),
        },
      });
    },

    async countProductsByCategoryId(categoryId) {
      return db.product.count({ where: { categoryId } });
    },

    async deleteCategory(id) {
      const existing = await db.category.findUnique({ where: { id } });
      if (!existing) {
        return false;
      }
      await db.category.delete({ where: { id } });
      return true;
    },

    async findProductBySlug(slug) {
      const row = await db.product.findUnique({
        where: { slug },
        include: { category: { select: { name: true, slug: true } } },
      });
      return row ? mapProduct(row) : null;
    },

    async findProductById(id) {
      const row = await db.product.findUnique({
        where: { id },
        include: { category: { select: { name: true, slug: true } } },
      });
      return row ? mapProduct(row) : null;
    },

    async findDigitalAssetKeyByProductId(id) {
      const row = await db.product.findUnique({ where: { id }, select: { digitalAssetKey: true } });
      return row?.digitalAssetKey ?? null;
    },

    async findProductsByIds(ids) {
      if (ids.length === 0) {
        return [];
      }
      const rows = await db.product.findMany({
        where: { id: { in: ids } },
        include: { category: { select: { name: true, slug: true } } },
      });
      return rows.map(mapProduct);
    },

    async createProduct(data) {
      const row = await db.product.create({
        data: {
          slug: data.slug,
          name: data.name,
          subtitle: data.subtitle,
          description: data.description,
          priceCents: data.priceCents,
          categoryId: data.categoryId,
          imageUrl: data.imageUrl,
          badge: data.badge ?? null,
          specs: data.specs ?? [],
          stock: data.stock,
          requiresShipping: true,
          active: data.active,
        },
        include: { category: { select: { name: true, slug: true } } },
      });
      return mapProduct(row);
    },

    async updateProduct(id, data) {
      const existing = await db.product.findUnique({ where: { id } });
      if (!existing) {
        return null;
      }

      const row = await db.product.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.slug !== undefined ? { slug: data.slug } : {}),
          ...(data.subtitle !== undefined ? { subtitle: data.subtitle } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.priceCents !== undefined ? { priceCents: data.priceCents } : {}),
          ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
          ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
          ...(data.badge !== undefined ? { badge: data.badge } : {}),
          ...(data.specs !== undefined ? { specs: data.specs } : {}),
          ...(data.stock !== undefined
            ? { stock: existing.requiresShipping ? data.stock : 0 }
            : {}),
          ...(data.active !== undefined ? { active: data.active } : {}),
        },
        include: { category: { select: { name: true, slug: true } } },
      });
      return mapProduct(row);
    },

    async countOrderItemsByProductId(productId) {
      return db.orderItem.count({ where: { productId } });
    },

    async deleteProduct(id) {
      const existing = await db.product.findUnique({ where: { id } });
      if (!existing) {
        return false;
      }
      await db.product.delete({ where: { id } });
      return true;
    },

    async getCartByUserId(userId) {
      const rows = await db.cartItem.findMany({
        where: { userId },
        include: {
          product: {
            include: { category: { select: { name: true, slug: true } } },
          },
        },
        orderBy: { createdAt: "asc" },
      });
      return rows.map((row) => ({
        id: row.id,
        userId: row.userId,
        productId: row.productId,
        quantity: row.quantity,
        product: mapProduct(row.product),
      }));
    },

    async upsertCartItem(userId, productId, quantity) {
      await db.cartItem.upsert({
        where: {
          userId_productId: { userId, productId },
        },
        create: { userId, productId, quantity },
        update: { quantity },
      });
    },

    async setCartItemQuantity(userId, productId, quantity) {
      await db.cartItem.updateMany({
        where: { userId, productId },
        data: { quantity },
      });
    },

    async removeCartItem(userId, productId) {
      await db.cartItem.deleteMany({
        where: { userId, productId },
      });
    },

    async clearCartByUserId(userId) {
      await db.cartItem.deleteMany({ where: { userId } });
    },

    async createOrder(data) {
      return db.$transaction(async (tx) => {
        const physicalItems = data.items.filter((item) => item.requiresShipping);
        for (const item of physicalItems) {
          const reserved = await tx.product.updateMany({
            where: { id: item.productId, active: true, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (reserved.count !== 1) {
            throw new HttpError(409, `Estoque insuficiente para "${item.productName}". Atualize o carrinho e tente novamente.`);
          }
        }

        return tx.order.create({
          data: {
            orderNumber: data.orderNumber,
            userId: data.userId,
            customerName: data.customerName,
            customerEmail: data.customerEmail,
            customerDocument: data.customerDocument ?? null,
            shippingAddress: data.shippingAddress ?? null,
            status: "PENDING",
            paymentStatus: "PENDING",
            currency: "brl",
            subtotalCents: data.subtotalCents,
            shippingCents: data.shippingCents,
            totalCents: data.totalCents,
            guestAccessTokenHash: data.guestAccessTokenHash ?? null,
            stockReserved: physicalItems.length > 0,
            items: { create: data.items },
          },
          include: { items: true },
        });
      });
    },

    async attachStripeSession(orderId, sessionId, checkoutUrl) {
      return db.order.update({
        where: { id: orderId },
        data: {
          stripeSessionId: sessionId,
          stripeCheckoutUrl: checkoutUrl,
        },
        include: { items: true },
      });
    },

    async findOrderById(orderId) {
      return db.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
    },

    async findOrderByStripeSessionId(sessionId) {
      return db.order.findUnique({
        where: { stripeSessionId: sessionId },
        include: { items: true },
      });
    },

    async findOrderByPaymentIntentId(paymentIntentId) {
      return db.order.findFirst({
        where: { stripePaymentIntentId: paymentIntentId },
        include: { items: true },
      });
    },

    async listOrdersByUserId(userId) {
      return db.order.findMany({
        where: { userId },
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });
    },

    async listAllOrders() {
      return db.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });
    },

    async markOrderPaidAndDeductStock(orderId, paymentIntentId) {
      return db.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id: orderId },
          include: { items: true },
        });
        if (!order) {
          return null;
        }

        if (order.status === "PAID") {
          return order;
        }
        if (order.status !== "PENDING") {
          return order;
        }

        const claim = await tx.order.updateMany({
          where: { id: orderId, status: "PENDING", stockDeducted: false },
          data: {
            status: "PAID",
            paymentStatus: "PAID",
            stockReserved: false,
            stockDeducted: true,
            paidAt: order.paidAt ?? new Date(),
            ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
          },
        });
        if (claim.count === 0) {
          return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
        }

        for (const item of order.items.filter((orderItem) => orderItem.requiresShipping)) {
          if (order.stockReserved) {
            continue;
          }
          const changed = await tx.product.updateMany({
              where: {
                id: item.productId,
                stock: { gte: item.quantity },
              },
              data: {
                stock: { decrement: item.quantity },
              },
          });
          if (changed.count !== 1) {
            throw new HttpError(409, `Estoque insuficiente para o produto ${item.productName}. O webhook será reprocessado.`);
          }
        }

        if (order.userId) {
          await tx.cartItem.deleteMany({ where: { userId: order.userId } });
        }

        return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
      });
    },

    async markOrderTerminalStatus(orderId, status, paymentStatus) {
      return db.$transaction(async (tx) => {
        const existing = await tx.order.findUnique({
          where: { id: orderId },
          include: { items: true },
        });
        if (!existing) {
          return null;
        }
        const changed = await tx.order.updateMany({
          where: { id: orderId, status: "PENDING" },
          data: { status, paymentStatus, stockReserved: false },
        });
        if (changed.count === 0) {
          return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
        }

        if (existing.stockReserved) {
          for (const item of existing.items.filter((orderItem) => orderItem.requiresShipping)) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }

        return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
      });
    },

    async markOrderRefunded(orderId) {
      const changed = await db.order.updateMany({
        where: { id: orderId, status: { in: ["PAID", "REFUND_PENDING"] } },
        data: { status: "REFUNDED", paymentStatus: "REFUNDED" },
      });
      if (changed.count === 0) return db.order.findUnique({ where: { id: orderId }, include: { items: true } });
      return db.order.findUnique({ where: { id: orderId }, include: { items: true } });
    },

    async markOrderRefundPending(orderId) {
      await db.order.updateMany({
        where: { id: orderId, status: "PAID", paymentStatus: "PAID" },
        data: { status: "REFUND_PENDING", paymentStatus: "REFUND_PENDING" },
      });
      return db.order.findUnique({ where: { id: orderId }, include: { items: true } });
    },

    async markOrderRefundFailed(orderId) {
      await db.order.updateMany({
        where: { id: orderId, status: "REFUND_PENDING", paymentStatus: "REFUND_PENDING" },
        data: { status: "PAID", paymentStatus: "PAID" },
      });
      return db.order.findUnique({ where: { id: orderId }, include: { items: true } });
    },

    async updateOrderFulfillment(orderId, expectedStatus, status, trackingCode) {
      const changed = await db.order.updateMany({
        where: {
          id: orderId,
          paymentStatus: "PAID",
          fulfillmentStatus: expectedStatus,
        },
        data: {
          fulfillmentStatus: status,
          ...(status === "SHIPPED" ? { trackingCode: trackingCode ?? null, shippedAt: new Date() } : {}),
          ...(status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
        },
      });

      if (changed.count === 0) {
        return db.order.findUnique({ where: { id: orderId }, include: { items: true } });
      }
      return db.order.findUnique({ where: { id: orderId }, include: { items: true } });
    },
  };
}
