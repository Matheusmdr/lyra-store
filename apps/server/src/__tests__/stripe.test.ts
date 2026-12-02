import Stripe from "stripe";
import { describe, expect, it } from "vitest";

import { HttpError } from "../app";
import { createStripeGateway } from "../lib/stripe";

const webhookSecret = "whsec_test_secret";

function createSignedEvent(type: string, object: Record<string, unknown>) {
  const payload = JSON.stringify({
    id: "evt_test_123",
    object: "event",
    api_version: "2025-03-31.basil",
    created: Math.floor(Date.now() / 1000),
    data: { object },
    livemode: false,
    pending_webhooks: 1,
    request: null,
    type,
  });
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret });
  return { rawBody: Buffer.from(payload), signature };
}

describe("Stripe gateway", () => {
  it("verifica assinatura real do payload bruto e mapeia pagamento assíncrono", () => {
    const gateway = createStripeGateway({
      secretKey: "sk_test_123456789012345678901234",
      webhookSecret,
    });
    const signed = createSignedEvent("checkout.session.async_payment_succeeded", {
      id: "cs_test_123",
      object: "checkout.session",
      payment_status: "paid",
      status: "complete",
      url: null,
      payment_intent: "pi_test_123",
      metadata: { orderId: "order_123" },
    });

    expect(gateway.constructWebhookEvent(signed.rawBody, signed.signature)).toMatchObject({
      type: "checkout.session.async_payment_succeeded",
      session: {
        id: "cs_test_123",
        paymentStatus: "paid",
        paymentIntentId: "pi_test_123",
        metadata: { orderId: "order_123" },
      },
    });
  });

  it("rejeita assinatura inválida", () => {
    const gateway = createStripeGateway({
      secretKey: "sk_test_123456789012345678901234",
      webhookSecret,
    });
    const signed = createSignedEvent("checkout.session.completed", { id: "cs_test_123" });

    expect(() => gateway.constructWebhookEvent(signed.rawBody, "t=1,v1=invalid")).toThrow(HttpError);
  });

  it("valida assinatura e mapeia estorno integral da Stripe", () => {
    const gateway = createStripeGateway({ secretKey: "sk_test_123456789012345678901234", webhookSecret });
    const signed = createSignedEvent("charge.refunded", {
      id: "ch_test_123",
      object: "charge",
      amount: 39900,
      amount_refunded: 39900,
      currency: "brl",
      payment_intent: "pi_test_123",
      refunded: true,
    });
    expect(gateway.constructWebhookEvent(signed.rawBody, signed.signature)).toEqual({
      type: "charge.refunded",
      paymentIntentId: "pi_test_123",
      fullyRefunded: true,
    });
  });

  it("retorna indisponível quando falta o segredo de webhook", () => {
    const gateway = createStripeGateway({ secretKey: "sk_test_123456789012345678901234" });
    expect(() => gateway.constructWebhookEvent(Buffer.from("{}"), "signature")).toThrow(
      /Webhook Stripe não configurado/,
    );
  });
});
