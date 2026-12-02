import { HttpError } from "../app";
import type { CartItemRecord, StoreRepository } from "../repositories/store.repository";
import type { CartItemInput, CartMergeInput } from "../schemas/store.schema";

function formatCart(items: CartItemRecord[]) {
  const activeItems = items.filter(
    (item) => item.product.active && item.product.requiresShipping && item.quantity > 0,
  );
  const subtotalCents = activeItems.reduce(
    (sum, item) => sum + item.product.priceCents * item.quantity,
    0,
  );
  const totalQuantity = activeItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: activeItems.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      lineTotalCents: item.product.priceCents * item.quantity,
      product: item.product,
    })),
    subtotalCents,
    totalQuantity,
  };
}

export function createCartService(repo: StoreRepository) {
  return {
    async getCart(userId: string) {
      const items = await repo.getCartByUserId(userId);
      return formatCart(items);
    },

    async addItem(userId: string, input: CartItemInput) {
      const product = await repo.findProductById(input.productId);
      if (!product || !product.active || !product.requiresShipping) {
        throw new HttpError(404, "Produto não encontrado ou indisponível.");
      }
      if (product.stock < 1) {
        throw new HttpError(409, `Produto "${product.name}" está sem estoque disponível.`);
      }

      const currentItems = await repo.getCartByUserId(userId);
      const existing = currentItems.find((item) => item.productId === input.productId);
      const requestedQuantity = (existing?.quantity ?? 0) + input.quantity;
      const nextQuantity = Math.min(product.stock, requestedQuantity);

      if (nextQuantity <= 0) {
        throw new HttpError(409, `Estoque insuficiente para "${product.name}".`);
      }

      await repo.upsertCartItem(userId, input.productId, nextQuantity);
      return this.getCart(userId);
    },

    async updateItemQuantity(userId: string, productId: string, quantity: number) {
      if (quantity === 0) {
        await repo.removeCartItem(userId, productId);
        return this.getCart(userId);
      }

      const product = await repo.findProductById(productId);
      if (!product || !product.active || !product.requiresShipping) {
        throw new HttpError(404, "Produto não encontrado ou indisponível.");
      }
      if (quantity > product.stock) {
        throw new HttpError(
          409,
          `Quantidade solicitada excede o estoque disponível (${product.stock}) de "${product.name}".`,
        );
      }

      await repo.upsertCartItem(userId, productId, quantity);
      return this.getCart(userId);
    },

    async removeItem(userId: string, productId: string) {
      await repo.removeCartItem(userId, productId);
      return this.getCart(userId);
    },

    async clearCart(userId: string) {
      await repo.clearCartByUserId(userId);
      return this.getCart(userId);
    },

    async mergeCart(userId: string, input: CartMergeInput) {
      if (input.items.length === 0) {
        return this.getCart(userId);
      }

      const productIds = [...new Set(input.items.map((item) => item.productId))];
      const [products, existingItems] = await Promise.all([
        repo.findProductsByIds(productIds),
        repo.getCartByUserId(userId),
      ]);

      const productMap = new Map(products.map((product) => [product.id, product]));
      const existingMap = new Map(existingItems.map((item) => [item.productId, item.quantity]));

      for (const item of input.items) {
        const product = productMap.get(item.productId);
        if (!product || !product.active || !product.requiresShipping || product.stock <= 0) {
          continue;
        }
        const currentQty = existingMap.get(item.productId) ?? 0;
        const mergedQty = Math.min(product.stock, Math.max(currentQty, item.quantity));
        await repo.upsertCartItem(userId, item.productId, mergedQty);
      }

      return this.getCart(userId);
    },
  };
}
