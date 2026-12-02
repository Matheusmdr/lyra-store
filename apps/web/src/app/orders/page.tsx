import OrdersPage from "@/app/orders/orders-client";
import { orderListSchema } from "@app/contracts";
import { fetchServerData } from "@/lib/server-data";

export default async function OrdersRoute() {
  const result = await fetchServerData(
    "/api/orders",
    orderListSchema,
    (status) => status === 401
      ? "Você precisa estar autenticado para ver seus pedidos."
      : "Erro ao carregar pedidos.",
  );

  return (
    <OrdersPage
      initialOrders={result.data?.orders ?? []}
      initialError={result.errorMessage}
    />
  );
}
