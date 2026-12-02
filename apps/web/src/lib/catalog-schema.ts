import { productSortSchema, productSortValues, type ProductSortOption } from "@app/contracts";

export const productSortOptions = productSortValues;
export type { ProductSortOption };

export function parseProductSort(value: unknown): ProductSortOption {
  const parsed = productSortSchema.safeParse(value);
  return parsed.success ? parsed.data : "featured";
}
