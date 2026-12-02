import OrderDetailPage from "@/app/orders/[id]/order-detail-client";
import { orderEnvelopeSchema } from "@app/contracts";
import { fetchServerData } from "@/lib/server-data";

type OrderRouteProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function OrderRoute({ params, searchParams }: OrderRouteProps) {
  const [routeParams, query] = await Promise.all([params, searchParams]);
  const orderId = routeParams.id;
  const result = await fetchServerData(
    `/api/payments/${encodeURIComponent(orderId)}`,
    orderEnvelopeSchema,
    "Erro ao carregar dados do pedido.",
  );

  return (
    <OrderDetailPage
      orderId={orderId}
      initialOrder={result.data?.order ?? null}
      initialError={result.errorMessage}
      paymentResult={typeof query.payment === "string" ? query.payment : null}
    />
  );
}
