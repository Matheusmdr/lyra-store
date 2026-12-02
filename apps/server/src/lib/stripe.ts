import Stripe from "stripe";

import { HttpError } from "../app";

export type CreateCheckoutSessionInput = {
  orderId: string;
  orderNumber: string;
  customerEmail: string;
  items: Array<{
    name: string;
    description: string;
    unitAmountCents: number;
    quantity: number;
  }>;
  successUrl: string;
  cancelUrl: string;
};

export type StripeCheckoutSessionResult = {
  id: string;
  url: string | null;
  paymentStatus: string;
  status: string | null;
  paymentIntentId: string | null;
  metadata?: Record<string, string> | null;
};

export type StripeWebhookEvent =
  | {
      type: "checkout.session.completed";
      session: StripeCheckoutSessionResult;
    }
  | {
      type: "checkout.session.async_payment_succeeded";
      session: StripeCheckoutSessionResult;
    }
  | {
      type: "checkout.session.async_payment_failed";
      session: StripeCheckoutSessionResult;
    }
  | {
      type: "checkout.session.expired";
      session: StripeCheckoutSessionResult;
    }
  | {
      type: "payment_intent.payment_failed";
      paymentIntentId: string;
      orderId?: string;
    }
  | {
      type: "charge.refunded";
      paymentIntentId: string;
      fullyRefunded: boolean;
    }
  | {
      type: "refund.updated";
      paymentIntentId: string;
      status: string | null;
    }
  | {
      type: string;
    };

export interface StripeGateway {
  isConfigured(): boolean;
  createCheckoutSession(input: CreateCheckoutSessionInput): Promise<StripeCheckoutSessionResult>;
  retrieveCheckoutSession(sessionId: string): Promise<StripeCheckoutSessionResult>;
  expireCheckoutSession(sessionId: string): Promise<StripeCheckoutSessionResult>;
  refundPaymentIntent(paymentIntentId: string, orderId: string): Promise<string | null>;
  constructWebhookEvent(rawBody: Buffer, signature: string): StripeWebhookEvent;
}

function normalizePaymentIntentId(
  paymentIntent: string | Stripe.PaymentIntent | null | undefined,
): string | null {
  if (!paymentIntent) {
    return null;
  }
  return typeof paymentIntent === "string" ? paymentIntent : paymentIntent.id;
}

function mapCheckoutSession(session: Stripe.Checkout.Session): StripeCheckoutSessionResult {
  return {
    id: session.id,
    url: session.url ?? null,
    paymentStatus: session.payment_status,
    status: session.status ?? null,
    paymentIntentId: normalizePaymentIntentId(session.payment_intent),
    metadata: session.metadata ?? null,
  };
}

export function createStripeGateway(config: {
  secretKey?: string;
  webhookSecret?: string;
}): StripeGateway {
  const secretKey = config.secretKey?.trim() || "";
  const webhookSecret = config.webhookSecret?.trim() || "";
  const client = secretKey ? new Stripe(secretKey) : null;

  return {
    isConfigured() {
      return Boolean(client);
    },

    async createCheckoutSession(input) {
      if (!client) {
        throw new HttpError(
          503,
          "Gateway Stripe não configurado. Defina STRIPE_SECRET_KEY no ambiente do servidor.",
        );
      }

      try {
        const session = await client.checkout.sessions.create({
          mode: "payment",
          customer_email: input.customerEmail,
          client_reference_id: input.orderId,
          metadata: {
            orderId: input.orderId,
            orderNumber: input.orderNumber,
          },
          payment_intent_data: {
            metadata: {
              orderId: input.orderId,
              orderNumber: input.orderNumber,
            },
          },
          line_items: input.items.map((item) => ({
            quantity: item.quantity,
            price_data: {
              currency: "brl",
              unit_amount: item.unitAmountCents,
              product_data: {
                name: item.name,
                description: item.description,
              },
            },
          })),
          success_url: input.successUrl,
          cancel_url: input.cancelUrl,
        }, {
          idempotencyKey: `lyra-order-${input.orderId}-checkout`,
        });

        return mapCheckoutSession(session);
      } catch (error) {
        if (error instanceof HttpError) {
          throw error;
        }
        const message =
          error instanceof Stripe.errors.StripeError
            ? `Erro ao iniciar pagamento no Stripe: ${error.message}`
            : "Não foi possível criar a sessão de pagamento no Stripe.";
        throw new HttpError(502, message);
      }
    },

    async retrieveCheckoutSession(sessionId) {
      if (!client) {
        throw new HttpError(503, "Gateway Stripe não configurado.");
      }

      try {
        const session = await client.checkout.sessions.retrieve(sessionId);
        return mapCheckoutSession(session);
      } catch (error) {
        const message =
          error instanceof Stripe.errors.StripeError
            ? `Erro ao consultar sessão Stripe: ${error.message}`
            : "Não foi possível consultar a sessão de pagamento.";
        throw new HttpError(502, message);
      }
    },

    async expireCheckoutSession(sessionId) {
      if (!client) throw new HttpError(503, "Gateway Stripe não configurado.");
      try {
        return mapCheckoutSession(await client.checkout.sessions.expire(sessionId));
      } catch (error) {
        const message = error instanceof Stripe.errors.StripeError
          ? `Erro ao cancelar checkout no Stripe: ${error.message}`
          : "Não foi possível cancelar o checkout.";
        throw new HttpError(502, message);
      }
    },

    async refundPaymentIntent(paymentIntentId, orderId) {
      if (!client) throw new HttpError(503, "Gateway Stripe não configurado.");
      try {
        const refund = await client.refunds.create(
          { payment_intent: paymentIntentId, reason: "requested_by_customer" },
          { idempotencyKey: `lyra-order-${orderId}-refund` },
        );
        return refund.status;
      } catch (error) {
        const message = error instanceof Stripe.errors.StripeError
          ? `Erro ao solicitar estorno no Stripe: ${error.message}`
          : "Não foi possível solicitar o estorno.";
        throw new HttpError(502, message);
      }
    },

    constructWebhookEvent(rawBody, signature) {
      if (!client || !webhookSecret) {
        throw new HttpError(
          503,
          "Webhook Stripe não configurado. Defina STRIPE_SECRET_KEY e STRIPE_WEBHOOK_SECRET.",
        );
      }

      let event: Stripe.Event;
      try {
        event = client.webhooks.constructEvent(rawBody, signature, webhookSecret);
      } catch {
        throw new HttpError(400, "Assinatura do webhook Stripe inválida.");
      }

      if (
        event.type === "checkout.session.completed" ||
        event.type === "checkout.session.expired" ||
        event.type === "checkout.session.async_payment_succeeded" ||
        event.type === "checkout.session.async_payment_failed"
      ) {
        const session = event.data.object;
        return {
          type: event.type,
          session: mapCheckoutSession(session),
        };
      }

      if (event.type === "payment_intent.payment_failed") {
        const intent = event.data.object;
        return {
          type: event.type,
          paymentIntentId: intent.id,
          orderId: intent.metadata?.orderId,
        };
      }

      if (event.type === "charge.refunded") {
        const charge = event.data.object;
        const paymentIntentId = normalizePaymentIntentId(charge.payment_intent);
        if (!paymentIntentId) return { type: event.type };
        return { type: event.type, paymentIntentId, fullyRefunded: charge.refunded };
      }

      if (event.type === "refund.updated") {
        const refund = event.data.object;
        const paymentIntentId = normalizePaymentIntentId(refund.payment_intent);
        if (!paymentIntentId) return { type: event.type };
        return { type: event.type, paymentIntentId, status: refund.status };
      }

      return { type: event.type };
    },
  };
}
