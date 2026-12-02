import { HttpError } from "../app";
import type { StoreRepository } from "../repositories/store.repository";
import type {
  CreateProductInput,
  ProductQueryInput,
  UpdateProductInput,
} from "../schemas/store.schema";

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export function createProductService(repo: StoreRepository) {
  return {
    async listStoreCatalog(query: ProductQueryInput) {
      const [products, categories] = await Promise.all([
        repo.listProducts({ ...query, includeInactive: false }),
        repo.listCategories(false),
      ]);

      return { products, categories };
    },

    async getStoreProductBySlug(slug: string) {
      const product = await repo.findProductBySlug(slug);
      if (!product || !product.active || !product.requiresShipping) {
        throw new HttpError(404, "Produto não encontrado.");
      }
      return product;
    },

    async listAdminProducts(query: ProductQueryInput) {
      const [products, categories] = await Promise.all([
        repo.listProducts({ ...query, includeInactive: true }),
        repo.listCategories(true),
      ]);
      return { products, categories };
    },

    async createProduct(input: CreateProductInput) {
      const category = await repo.findCategoryById(input.categoryId);
      if (!category) {
        throw new HttpError(404, "Categoria informada não foi encontrada.");
      }
      const baseSlug = input.slug ? slugify(input.slug) : slugify(input.name);
      if (!baseSlug) {
        throw new HttpError(400, "Não foi possível gerar um slug válido para o produto.");
      }

      const existing = await repo.findProductBySlug(baseSlug);
      const uniqueSlug = existing
        ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
        : baseSlug;

      return repo.createProduct({
        ...input,
        slug: uniqueSlug,
      });
    },

    async updateProduct(id: string, input: UpdateProductInput) {
      if (input.active === true) {
        const current = await repo.findProductById(id);
        if (!current) throw new HttpError(404, "Produto não encontrado.");
        if (!current.requiresShipping) {
          throw new HttpError(409, "Este produto digital legado foi arquivado e não pode ser reativado.");
        }
      }

      if (input.categoryId) {
        const category = await repo.findCategoryById(input.categoryId);
        if (!category) {
          throw new HttpError(404, "Categoria informada não foi encontrada.");
        }
      }

      if (input.slug) {
        const normalizedSlug = slugify(input.slug);
        const existingWithSlug = await repo.findProductBySlug(normalizedSlug);
        if (existingWithSlug && existingWithSlug.id !== id) {
          throw new HttpError(409, "Já existe outro produto usando este slug.");
        }
        input = { ...input, slug: normalizedSlug };
      }

      const updated = await repo.updateProduct(id, input);
      if (!updated) {
        throw new HttpError(404, "Produto não encontrado.");
      }
      return updated;
    },

    async findDigitalAssetKey(id: string) {
      return repo.findDigitalAssetKeyByProductId(id);
    },

    async deleteProduct(id: string) {
      const linkedOrders = await repo.countOrderItemsByProductId(id);
      if (linkedOrders > 0) {
        throw new HttpError(
          409,
          "Este produto já faz parte de pedidos registrados. Desative-o em vez de excluir.",
        );
      }

      const deleted = await repo.deleteProduct(id);
      if (!deleted) {
        throw new HttpError(404, "Produto não encontrado.");
      }
    },
  };

}
