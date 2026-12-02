import AdminCategoriesPage from "@/app/admin/categories/category-management-client";
import { adminCategoryListSchema } from "@app/contracts";
import { fetchServerData } from "@/lib/server-data";

export default async function AdminCategoriesRoute() {
  const result = await fetchServerData(
    "/api/admin/categories",
    adminCategoryListSchema,
    "Erro ao carregar categorias.",
  );

  return (
    <AdminCategoriesPage
      initialCategories={result.data?.categories ?? []}
      initialError={result.errorMessage}
    />
  );
}
