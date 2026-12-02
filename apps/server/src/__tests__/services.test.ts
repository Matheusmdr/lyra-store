import { describe, expect, it, vi } from "vitest";

import { HttpError } from "../app";
import { createCartService } from "../services/cart.service";
import { createCategoryService } from "../services/category.service";
import { createProductService } from "../services/product.service";
import type { StoreRepository } from "../repositories/store.repository";
import {
  cartItemInputSchema,
  cartMergeSchema,
  cartUpdateSchema,
  checkoutSchema,
  createCategorySchema,
  createProductSchema,
  productQuerySchema,
  updateCategorySchema,
  updateProductSchema,
} from "../schemas/store.schema";

function repository(overrides: Partial<StoreRepository> = {}) {
  return {
    findProductById: vi.fn(),
    findProductsByIds: vi.fn(),
    getCartByUserId: vi.fn().mockResolvedValue([]),
    upsertCartItem: vi.fn(),
    removeCartItem: vi.fn(),
    clearCartByUserId: vi.fn(),
    findCategoryById: vi.fn(),
    findCategoryByName: vi.fn(),
    findCategoryBySlug: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    countProductsByCategoryId: vi.fn(),
    deleteCategory: vi.fn(),
    findProductBySlug: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    countOrderItemsByProductId: vi.fn(),
    deleteProduct: vi.fn(),
    ...overrides,
  } as unknown as StoreRepository;
}

const product = {
  id: "p1", slug: "fone", name: "Fone", subtitle: "Bom fone", description: "Descrição longa do produto",
  priceCents: 2500, categoryId: "c1", category: "Áudio", categorySlug: "audio", imageUrl: "/fone.svg",
  badge: null, specs: [], stock: 3, requiresShipping: true, active: true, createdAt: new Date(), updatedAt: new Date(),
};

describe("cart service", () => {
  it("calcula subtotal e quantidade ignorando produto inativo", async () => {
    const repo = repository({
      getCartByUserId: vi.fn().mockResolvedValue([
        { productId: "p1", quantity: 2, product },
        { productId: "p2", quantity: 1, product: { ...product, active: false } },
      ]),
    });

    await expect(createCartService(repo).getCart("u1")).resolves.toMatchObject({
      subtotalCents: 5000,
      totalQuantity: 2,
      items: [{ productId: "p1", lineTotalCents: 5000 }],
    });
  });

  it("limita adição ao estoque disponível", async () => {
    const repo = repository({
      findProductById: vi.fn().mockResolvedValue(product),
      getCartByUserId: vi.fn().mockResolvedValue([]),
    });
    await createCartService(repo).addItem("u1", { productId: "p1", quantity: 99 });
    expect(repo.upsertCartItem).toHaveBeenCalledWith("u1", "p1", 3);
  });

  it("rejeita produto inativo e quantidade acima do estoque", async () => {
    const inactiveRepo = repository({ findProductById: vi.fn().mockResolvedValue({ ...product, active: false }) });
    await expect(createCartService(inactiveRepo).addItem("u1", { productId: "p1", quantity: 1 })).rejects.toThrow(HttpError);

    const stockRepo = repository({ findProductById: vi.fn().mockResolvedValue(product) });
    await expect(createCartService(stockRepo).updateItemQuantity("u1", "p1", 4)).rejects.toThrow(/estoque disponível/);
  });

  it("rejects archived legacy products from cart operations", async () => {
    const legacyRepo = repository({
      findProductById: vi.fn().mockResolvedValue({ ...product, requiresShipping: false }),
      getCartByUserId: vi.fn().mockResolvedValue([
        { productId: "p1", quantity: 1, product: { ...product, requiresShipping: false } },
      ]),
    });

    await expect(createCartService(legacyRepo).addItem("u1", { productId: "p1", quantity: 1 })).rejects.toThrow(HttpError);
    await expect(createCartService(legacyRepo).getCart("u1")).resolves.toMatchObject({ items: [], totalQuantity: 0 });
    expect(legacyRepo.upsertCartItem).not.toHaveBeenCalled();
  });

});

describe("category service", () => {
  it("gera slug a partir do nome quando omitido", async () => {
    const repo = repository({
      findCategoryByName: vi.fn().mockResolvedValue(null),
      findCategoryBySlug: vi.fn().mockResolvedValue(null),
      createCategory: vi.fn().mockImplementation(async (input) => input),
    });
    await expect(createCategoryService(repo).createCategory({
      name: "Áudio e Vídeo", sortOrder: 0, active: true,
    })).resolves.toMatchObject({ name: "Áudio e Vídeo", slug: "audio-e-video" });
  });

  it("conflita com nomes duplicados e impede exclusão com produtos associados", async () => {
    const duplicateRepo = repository({ findCategoryByName: vi.fn().mockResolvedValue({ id: "c1" }) });
    await expect(createCategoryService(duplicateRepo).createCategory({ name: "Áudio", sortOrder: 0, active: true })).rejects.toThrow(/Já existe/);

    const linkedRepo = repository({ countProductsByCategoryId: vi.fn().mockResolvedValue(1) });
    await expect(createCategoryService(linkedRepo).deleteCategory("c1")).rejects.toThrow(/produtos vinculados/);
  });
});

describe("product service", () => {
  it("rejects attempts to create a digital product", () => {
    expect(createProductSchema.safeParse({
      name: "Digital item", subtitle: "A digital item", description: "A long description for a product.",
      priceCents: 1500, categoryId: "c1", imageUrl: "/item.png", stock: 1, active: true,
      requiresShipping: false,
    }).success).toBe(false);
  });

  it("rejects unknown fields in API request schemas", () => {
    expect(productQuerySchema.safeParse({ unexpected: true }).success).toBe(false);
    expect(createCategorySchema.safeParse({ name: "Áudio", unexpected: true }).success).toBe(false);
    expect(updateCategorySchema.safeParse({ unexpected: true }).success).toBe(false);
    expect(createProductSchema.safeParse({
      name: "Fone", subtitle: "Bom fone", description: "Descrição longa do produto",
      priceCents: 2500, categoryId: "c1", imageUrl: "/fone.svg", stock: 3, unexpected: true,
    }).success).toBe(false);
    expect(updateProductSchema.safeParse({ unexpected: true }).success).toBe(false);
    expect(cartItemInputSchema.safeParse({ productId: "p1", quantity: 1, unexpected: true }).success).toBe(false);
    expect(cartUpdateSchema.safeParse({ quantity: 1, unexpected: true }).success).toBe(false);
    expect(cartMergeSchema.safeParse({ items: [], unexpected: true }).success).toBe(false);
    expect(checkoutSchema.safeParse({
      customerName: "Cliente", customerEmail: "cliente@example.com",
      items: [{ productId: "p1", quantity: 1 }], unexpected: true,
    }).success).toBe(false);
  });

  it("blocks reactivation of archived legacy digital products", async () => {
    const updateRepo = repository({
      findProductById: vi.fn().mockResolvedValue({ ...product, requiresShipping: false, active: false }),
    });
    await expect(createProductService(updateRepo).updateProduct("p1", { active: true })).rejects.toThrow(/produto digital legado foi arquivado/);
    expect(updateRepo.updateProduct).not.toHaveBeenCalled();
  });

  it("gera slug, valida categoria e bloqueia exclusão de produto comprado", async () => {
    const repo = repository({
      findCategoryById: vi.fn().mockResolvedValue({ id: "c1" }),
      findProductBySlug: vi.fn().mockResolvedValue(null),
      createProduct: vi.fn().mockImplementation(async (input) => input),
    });
    await expect(createProductService(repo).createProduct({
      name: "Fone Áudio", subtitle: "Bom fone", description: "Descrição longa do produto", priceCents: 2500,
      categoryId: "c1", imageUrl: "/fone.svg", badge: null, stock: 3, active: true,
    })).resolves.toMatchObject({ slug: "fone-audio" });

    const linkedRepo = repository({ countOrderItemsByProductId: vi.fn().mockResolvedValue(1) });
    await expect(createProductService(linkedRepo).deleteProduct("p1")).rejects.toThrow(/Desative-o/);
  });
});
