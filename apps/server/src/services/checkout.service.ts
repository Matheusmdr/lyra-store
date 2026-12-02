import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

import { HttpError } from "../app";
import type { StripeGateway } from "../lib/stripe";
import type { AuthSessionUser } from "../middlewares/auth.middleware";
import type { OrderRecord, StoreRepository } from "../repositories/store.repository";
import type { CheckoutInput } from "../schemas/store.schema";

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `LYR-${year}-${suffix}`;
}

function consolidateItems(items: CheckoutInput["items"]) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }
  return Array.from(quantities.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

function hashAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function matchesAccessToken(token: string, expectedHash: string | null): boolean {
  if (!expectedHash) return false;
  const received = Buffer.from(hashAccessToken(token), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function serializeOrder(order: OrderRecord) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerDocument: order.customerDocument,
    shippingAddress: order.shippingAddress,
    status: order.status,
    paymentStatus: order.paymentStatus,
    currency: order.currency,
    subtotalCents: order.subtotalCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    stripeSessionId: order.stripeSessionId,
    stripeCheckoutUrl: order.stripeCheckoutUrl,
    paidAt: order.paidAt,
    fulfillmentStatus: order.fulfillmentStatus,
    trackingCode: order.trackingCode,
    shippedAt: order.shippedAt,
    deliveredAt: order.deliveredAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      productSlug: item.productSlug,
      productImageUrl: item.productImageUrl,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      totalCents: item.totalCents,
      requiresShipping: item.requiresShipping,
    })),
  };
}

export function createCheckoutService(options: {
  repo: StoreRepository;
  stripe: StripeGateway;
  webAppUrl: string;
  shippingFeeCents?: number;
}) {
  const { repo, stripe, webAppUrl } = options;
  const shippingFeeCents = options.shippingFeeCents ?? 0;
  const normalizedWebUrl = webAppUrl.endsWith("/") ? webAppUrl.slice(0, -1) : webAppUrl;

  async function syncPendingOrderWithStripe(order: OrderRecord): Promise<OrderRecord> {
    if (order.status !== "PENDING" || !order.stripeSessionId || !stripe.isConfigured()) {
      return order;
    }

    const session = await stripe.retrieveCheckoutSession(order.stripeSessionId);

    if (session.paymentStatus === "paid") {
      const updated = await repo.markOrderPaidAndDeductStock(order.id, session.paymentIntentId);
      return updated ?? order;
    }

    if (session.status === "expired") {
      const updated = await repo.markOrderTerminalStatus(order.id, "CANCELED", "CANCELED");
      return updated ?? order;
    }

    return order;
  }

  return {
    async createCheckout(input: CheckoutInput, sessionUser?: AuthSessionUser | null) {
      if (!stripe.isConfigured()) {
        throw new HttpError(
          503,
          "Gateway Stripe não configurado. Defina STRIPE_SECRET_KEY para processar checkouts.",
        );
      }

      const normalizedItems = consolidateItems(input.items);
      const products = await repo.findProductsByIds(normalizedItems.map((i) => i.productId));
      const productMap = new Map(products.map((product) => [product.id, product]));

      const orderItems = normalizedItems.map((item) => {
        const product = productMap.get(item.productId);
        if (!product || !product.active) {
          throw new HttpError(404, "Um ou mais produtos do carrinho não estão mais disponíveis.");
        }
        if (!product.requiresShipping) {
          throw new HttpError(409, `O produto "${product.name}" foi arquivado e não está disponível para compra.`);
        }
        if (product.stock < item.quantity) {
          throw new HttpError(
            409,
            `Estoque insuficiente para "${product.name}". Disponível: ${product.stock}.`,
          );
        }

        const lineTotalCents = product.priceCents * item.quantity;
        return {
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          productImageUrl: product.imageUrl,
          subtitle: product.subtitle,
          unitPriceCents: product.priceCents,
          quantity: item.quantity,
          totalCents: lineTotalCents,
          requiresShipping: product.requiresShipping,
        };
      });

      if (!input.shippingAddress) {
        throw new HttpError(400, "Informe o endereço de entrega.");
      }
      const orderShippingCents = shippingFeeCents;
      const guestAccessToken = sessionUser ? null : randomBytes(32).toString("base64url");
      const subtotalCents = orderItems.reduce((sum, item) => sum + item.totalCents, 0);
      const order = await repo.createOrder({
        orderNumber: generateOrderNumber(),
        userId: sessionUser?.id ?? null,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerDocument: input.customerDocument,
        shippingAddress: input.shippingAddress,
        subtotalCents,
        shippingCents: orderShippingCents,
        totalCents: subtotalCents + orderShippingCents,
        guestAccessTokenHash: guestAccessToken ? hashAccessToken(guestAccessToken) : undefined,
        items: orderItems.map(({ subtitle: _subtitle, ...rest }) => rest),
      });

      let checkoutSession: Awaited<ReturnType<StripeGateway["createCheckoutSession"]>> | null = null;
      try {
        checkoutSession = await stripe.createCheckoutSession({
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerEmail: order.customerEmail,
          items: orderItems.map((item) => ({
            name: item.productName,
            description: item.subtitle,
            unitAmountCents: item.unitPriceCents,
            quantity: item.quantity,
          })).concat(orderShippingCents > 0 ? [{
            name: "Frete",
            description: "Entrega dos produtos físicos",
            unitAmountCents: orderShippingCents,
            quantity: 1,
          }] : []),
          successUrl: `${normalizedWebUrl}/orders/${order.id}?payment=success`,
          cancelUrl: `${normalizedWebUrl}/orders/${order.id}?payment=canceled`,
        });

        if (!checkoutSession.url) {
          throw new HttpError(502, "O Stripe não retornou uma URL de checkout válida.");
        }

        const updatedOrder = await repo.attachStripeSession(
          order.id,
          checkoutSession.id,
          checkoutSession.url,
        );

        return {
          orderId: updatedOrder.id,
          orderNumber: updatedOrder.orderNumber,
          checkoutUrl: checkoutSession.url,
          stripeSessionId: checkoutSession.id,
          status: updatedOrder.status,
          paymentStatus: updatedOrder.paymentStatus,
          totalCents: updatedOrder.totalCents,
          ...(guestAccessToken ? { guestAccessToken } : {}),
        };
      } catch (error) {
        if (!checkoutSession) {
          // Stripe's idempotency key makes transport retries safe. If creation failed
          // before returning a session, this order can be released as a failed checkout.
          await repo.markOrderTerminalStatus(order.id, "FAILED", "FAILED");
        } else if (checkoutSession.paymentStatus === "paid") {
          await repo.attachStripeSession(order.id, checkoutSession.id, checkoutSession.url);
          await repo.markOrderPaidAndDeductStock(order.id, checkoutSession.paymentIntentId);
        } else if (checkoutSession.status === "expired") {
          await repo.markOrderTerminalStatus(order.id, "CANCELED", "CANCELED");
        } else if (checkoutSession.status === "open") {
          // Never release reserved stock while a live Stripe checkout may still collect
          // payment. If expiration cannot be confirmed, the webhook/session lifecycle
          // will settle the pending order and release the reservation later.
          try {
            const expiredSession = await stripe.expireCheckoutSession(checkoutSession.id);
            if (expiredSession.status === "expired" && expiredSession.paymentStatus !== "paid") {
              await repo.markOrderTerminalStatus(order.id, "CANCELED", "CANCELED");
            }
          } catch {
            // Keep the order pending and inventory reserved until Stripe confirms state.
          }
        }
        throw error;
      }
    },

    async getPaymentOrOrder(
      orderId: string,
      options?: {
        sessionUser?: AuthSessionUser | null;
        guestAccessToken?: string;
        requireOwnerIfAuthenticated?: boolean;
      },
    ) {
      const order = await repo.findOrderById(orderId);
      if (!order) {
        throw new HttpError(404, "Pedido não encontrado.");
      }

      const user = options?.sessionUser;
      const isAdmin = user?.role === "ADMIN";
      const isOwner = Boolean(order.userId && user?.id === order.userId);
      const hasGuestAccess = matchesAccessToken(
        options?.guestAccessToken ?? "",
        order.guestAccessTokenHash,
      );

      if (options?.requireOwnerIfAuthenticated) {
        if (!user) {
          throw new HttpError(401, "Autenticação necessária para visualizar este pedido.");
        }
        if (!isOwner && !isAdmin) {
          throw new HttpError(403, "Você não tem permissão para acessar este pedido.");
        }
      } else if ((order.userId && !isOwner && !isAdmin) || (!order.userId && !isAdmin && !hasGuestAccess)) {
        throw new HttpError(403, "Você não tem permissão para consultar este pagamento.");
      }

      const syncedOrder = await syncPendingOrderWithStripe(order);
      return serializeOrder(syncedOrder);
    },

    async listUserOrders(userId: string) {
      const orders = await repo.listOrdersByUserId(userId);
      return orders.map(serializeOrder);
    },

    async cancelUserOrder(orderId: string, userId: string) {
      const order = await repo.findOrderById(orderId);
      if (!order) throw new HttpError(404, "Pedido não encontrado.");
      if (order.userId !== userId) throw new HttpError(403, "Você não pode cancelar este pedido.");
      if (order.status !== "PENDING") throw new HttpError(409, "Somente pedidos aguardando pagamento podem ser cancelados.");
      if (order.stripeSessionId) {
        const currentSession = await stripe.retrieveCheckoutSession(order.stripeSessionId);
        if (currentSession.paymentStatus === "paid") {
          await repo.markOrderPaidAndDeductStock(order.id, currentSession.paymentIntentId);
          throw new HttpError(409, "O pagamento foi confirmado antes do cancelamento.");
        }
        if (currentSession.status === "expired") {
          const canceled = await repo.markOrderTerminalStatus(order.id, "CANCELED", "CANCELED");
          return serializeOrder(canceled ?? order);
        }
        if (currentSession.status !== "open") {
          throw new HttpError(409, "O checkout não pode mais ser cancelado neste estado.");
        }
        const session = await stripe.expireCheckoutSession(order.stripeSessionId);
        if (session.paymentStatus === "paid") {
          await repo.markOrderPaidAndDeductStock(order.id, session.paymentIntentId);
          throw new HttpError(409, "O pagamento foi confirmado antes do cancelamento.");
        }
        if (session.status !== "expired") {
          throw new HttpError(409, "O checkout não pôde ser encerrado no Stripe.");
        }
      }
      const canceled = await repo.markOrderTerminalStatus(order.id, "CANCELED", "CANCELED");
      return serializeOrder(canceled ?? (await repo.findOrderById(order.id)) ?? order);
    },

    async refundUserOrder(orderId: string, userId: string) {
      const order = await repo.findOrderById(orderId);
      if (!order) throw new HttpError(404, "Pedido não encontrado.");
      if (order.userId !== userId) throw new HttpError(403, "Você não pode solicitar o estorno deste pedido.");
      if (order.status !== "PAID" || order.paymentStatus !== "PAID") {
        throw new HttpError(409, "Somente pedidos pagos podem ser estornados.");
      }
      if (!order.stripePaymentIntentId) {
        throw new HttpError(409, "O identificador do pagamento ainda não está disponível para estorno.");
      }
      const refundStatus = await stripe.refundPaymentIntent(order.stripePaymentIntentId, order.id);
      if (refundStatus === "failed" || refundStatus === "canceled") {
        throw new HttpError(502, "A Stripe não concluiu o estorno. O pedido permanece pago.");
      }
      const updated = refundStatus === "succeeded"
        ? await repo.markOrderRefunded(order.id)
        : await repo.markOrderRefundPending(order.id);
      return serializeOrder(updated ?? (await repo.findOrderById(order.id)) ?? order);
    },

    async listAdminOrders() {
      const orders = await repo.listAllOrders();
      return orders.map(serializeOrder);
    },

    async updateAdminOrderFulfillment(
      orderId: string,
      input: { status: "PROCESSING" | "SHIPPED" | "DELIVERED"; trackingCode?: string },
    ) {
      const order = await repo.findOrderById(orderId);
      if (!order) throw new HttpError(404, "Pedido não encontrado.");
      if (order.paymentStatus !== "PAID") {
        throw new HttpError(409, "A expedição só pode avançar depois da confirmação do pagamento.");
      }

      const nextStatus: Partial<
        Record<OrderRecord["fulfillmentStatus"], "PROCESSING" | "SHIPPED" | "DELIVERED">
      > = {
        UNFULFILLED: "PROCESSING",
        PROCESSING: "SHIPPED",
        SHIPPED: "DELIVERED",
      };
      if (order.fulfillmentStatus === input.status) return serializeOrder(order);
      const allowedNextStatus = nextStatus[order.fulfillmentStatus];
      if (allowedNextStatus !== input.status) {
        throw new HttpError(409, "Esta etapa de envio não pode ser alterada a partir do estado atual.");
      }

      const updated = await repo.updateOrderFulfillment(
        order.id,
        order.fulfillmentStatus,
        input.status,
        input.status === "SHIPPED" ? input.trackingCode?.trim() || null : undefined,
      );
      if (!updated) throw new HttpError(409, "O pedido mudou durante a atualização. Recarregue e tente novamente.");
      if (updated.fulfillmentStatus !== input.status) {
        throw new HttpError(409, "O pedido mudou durante a atualização. Recarregue e tente novamente.");
      }
      return serializeOrder(updated);
    },

    getShippingRate() {
      return { shippingFeeCents };
    },

    async handleStripeWebhook(rawBody: Buffer | undefined, signature: string | undefined) {
      if (!rawBody || rawBody.length === 0) {
        throw new HttpError(400, "Payload bruto do webhook ausente.");
      }
      if (!signature) {
        throw new HttpError(400, "Cabeçalho stripe-signature ausente.");
      }

      const event = stripe.constructWebhookEvent(rawBody, signature);

      if (
        (event.type === "checkout.session.completed" ||
          event.type === "checkout.session.async_payment_succeeded") &&
        "session" in event
      ) {
        const orderId = event.session.metadata?.orderId;
        const order =
          (orderId ? await repo.findOrderById(orderId) : null) ??
          (await repo.findOrderByStripeSessionId(event.session.id));

        if (!order) {
          return { received: true, eventType: event.type, ignored: true };
        }

        if (event.session.paymentStatus === "paid") {
          await repo.markOrderPaidAndDeductStock(order.id, event.session.paymentIntentId);
        }

        return { received: true, eventType: event.type, orderId: order.id };
      }

      if (
        (event.type === "checkout.session.expired" ||
          event.type === "checkout.session.async_payment_failed") &&
        "session" in event
      ) {
        const orderId = event.session.metadata?.orderId;
        const order =
          (orderId ? await repo.findOrderById(orderId) : null) ??
          (await repo.findOrderByStripeSessionId(event.session.id));

        if (order) {
          const status = event.type === "checkout.session.expired" ? "CANCELED" : "FAILED";
          const paymentStatus = status;
          await repo.markOrderTerminalStatus(order.id, status, paymentStatus);
        }
        return { received: true, eventType: event.type, orderId: order?.id };
      }

      if (event.type === "payment_intent.payment_failed") {
        // Stripe Checkout can be retried after an individual card attempt fails.
        // Only the Checkout Session lifecycle events may terminate the order.
        return { received: true, eventType: event.type, ignored: true };
      }

      if (event.type === "charge.refunded" && "fullyRefunded" in event && event.fullyRefunded) {
        const order = await repo.findOrderByPaymentIntentId(event.paymentIntentId);
        if (order?.status === "PAID" || order?.status === "REFUND_PENDING") {
          await repo.markOrderRefunded(order.id);
        }
        return { received: true, eventType: event.type, orderId: order?.id };
      }

      if (event.type === "refund.updated" && "status" in event && event.status === "failed") {
        const order = await repo.findOrderByPaymentIntentId(event.paymentIntentId);
        if (order?.status === "REFUND_PENDING") await repo.markOrderRefundFailed(order.id);
        return { received: true, eventType: event.type, orderId: order?.id };
      }

      return { received: true, eventType: event.type };
    },
  };
}
