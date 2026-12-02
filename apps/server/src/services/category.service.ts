import { HttpError } from "../app";
import type { StoreRepository } from "../repositories/store.repository";
import type { CreateCategoryInput, UpdateCategoryInput } from "../schemas/store.schema";

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function createCategoryService(repo: StoreRepository) {
  return {
    async listPublicCategories() {
      return repo.listCategories(false);
    },

    async listAdminCategories() {
      return repo.listCategories(true);
    },

    async createCategory(input: CreateCategoryInput) {
      const existingByName = await repo.findCategoryByName(input.name);
      if (existingByName) {
        throw new HttpError(409, "Já existe uma categoria com este nome.");
      }

      const baseSlug = input.slug ? slugify(input.slug) : slugify(input.name);
      if (!baseSlug) {
        throw new HttpError(400, "Não foi possível gerar um slug válido para a categoria.");
      }

      const existingBySlug = await repo.findCategoryBySlug(baseSlug);
      const uniqueSlug = existingBySlug
        ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
        : baseSlug;

      return repo.createCategory({
        ...input,
        slug: uniqueSlug,
      });
    },

    async updateCategory(id: string, input: UpdateCategoryInput) {
      if (input.name) {
        const existingByName = await repo.findCategoryByName(input.name);
        if (existingByName && existingByName.id !== id) {
          throw new HttpError(409, "Já existe outra categoria com este nome.");
        }
      }

      if (input.slug) {
        const normalizedSlug = slugify(input.slug);
        if (!normalizedSlug) {
          throw new HttpError(400, "Slug inválido.");
        }
        const existingBySlug = await repo.findCategoryBySlug(normalizedSlug);
        if (existingBySlug && existingBySlug.id !== id) {
          throw new HttpError(409, "Já existe outra categoria usando este slug.");
        }
        input = { ...input, slug: normalizedSlug };
      }

      const updated = await repo.updateCategory(id, input);
      if (!updated) {
        throw new HttpError(404, "Categoria não encontrada.");
      }
      return updated;
    },

    async deleteCategory(id: string) {
      const linkedProducts = await repo.countProductsByCategoryId(id);
      if (linkedProducts > 0) {
        throw new HttpError(
          409,
          "Esta categoria possui produtos vinculados. Reatribua ou remova os produtos antes de excluí-la.",
        );
      }

      const deleted = await repo.deleteCategory(id);
      if (!deleted) {
        throw new HttpError(404, "Categoria não encontrada.");
      }
    },
  };
}
