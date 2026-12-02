import CheckoutPage from "@/app/checkout/checkout-client";
import { shippingRateSchema } from "@app/contracts";
import { fetchServerData } from "@/lib/server-data";

export default async function CheckoutRoute() {
  const result = await fetchServerData(
    "/api/shipping",
    shippingRateSchema,
    "Não foi possível carregar o valor do frete. Atualize a página para tentar novamente.",
  );

  return (
    <CheckoutPage
      initialShippingFeeCents={result.data?.shippingFeeCents ?? null}
      initialError={result.errorMessage}
    />
  );
}
