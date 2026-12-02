import "server-only";

import z from "zod";

import { categoryDtoSchema, productDtoSchema } from "@app/contracts";
import type { ProductSortOption } from "@/lib/catalog-schema";
import { getApiBaseUrl } from "@/lib/server-url";
import type { CategoryDto, ProductDto } from "@/lib/types";

const catalogSchema = z.object({
  products: z.array(productDtoSchema),
  categories: z.array(categoryDtoSchema),
});

export type CatalogData = {
  products: ProductDto[];
  categories: CategoryDto[];
  errorMessage: string | null;
};

export async function loadCatalog(filters: {
  category: string;
  search: string;
  sort: ProductSortOption;
}): Promise<CatalogData> {
  const params = new URLSearchParams();
  if (filters.category) params.set("category", filters.category);
  if (filters.search.trim()) params.set("search", filters.search.trim());
  params.set("sort", filters.sort);

  try {
    const response = await fetch(`${getApiBaseUrl()}/api/products?${params.toString()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Catalog request failed with status ${response.status}`);

    const data = catalogSchema.parse(await response.json());
    return { ...data, errorMessage: null };
  } catch {
    return {
      products: [],
      categories: [],
      errorMessage: "Não foi possível carregar o catálogo da Lyra Store.",
    };
  }
}
