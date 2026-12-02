import AdminOrdersPage from "@/app/admin/orders/order-management-client";
import { orderListSchema } from "@app/contracts";
import { fetchServerData } from "@/lib/server-data";

export default async function AdminOrdersRoute() {
  const result = await fetchServerData(
    "/api/admin/orders",
    orderListSchema,
    "Erro ao carregar pedidos.",
  );

  return (
    <AdminOrdersPage
      initialOrders={result.data?.orders ?? []}
      initialError={result.errorMessage}
    />
  );
}
