import AdminProductsPage from "@/app/admin/products/product-management-client";
import { adminProductListSchema } from "@app/contracts";
import { fetchServerData } from "@/lib/server-data";

export default async function AdminProductsRoute() {
  const result = await fetchServerData(
    "/api/admin/products",
    adminProductListSchema,
    "Erro ao carregar produtos.",
  );

  return (
    <AdminProductsPage
      initialData={result.data ?? { products: [], categories: [] }}
      initialError={result.errorMessage}
    />
  );
}
