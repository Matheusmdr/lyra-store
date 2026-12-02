"use client";

import { Badge } from "@app/ui/components/badge";
import { Button, buttonVariants } from "@app/ui/components/button";
import { Separator } from "@app/ui/components/separator";
import { cn } from "@app/ui/lib/utils";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CopyIcon,
  PackageIcon,
  RefreshCwIcon,
  ShoppingBagIcon,
  XCircleIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { OrderStatusBadge } from "@/components/order-status-badge";
import { authClient } from "@/lib/auth-client";
import { apiFetch, ApiError } from "@/lib/api-client";
import { orderEnvelopeSchema } from "@app/contracts";
import { formatCents, formatDateTime } from "@/lib/format";
import { getApiBaseUrl } from "@/lib/server-url";
import type { OrderDto } from "@/lib/types";

export default function OrderDetailPage({
  orderId,
  initialOrder,
  initialError,
  paymentResult,
}: {
  orderId: string;
  initialOrder: OrderDto | null;
  initialError: string | null;
  paymentResult: string | null;
}) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [order, setOrder] = useState<OrderDto | null>(initialOrder);
  const [isSubmittingOrderAction, setIsSubmittingOrderAction] = useState(false);
  const errorMessage = initialError;
  const handleOrderAction = async (action: "cancel" | "refund") => {
    const message = action === "cancel"
      ? "Cancelar este pedido e encerrar a sessão de pagamento?"
      : "Solicitar o estorno integral deste pagamento pelo Stripe?";
    if (!window.confirm(message)) return;
    setIsSubmittingOrderAction(true);
    try {
      const data = await apiFetch(`/api/orders/${orderId}/${action}`, orderEnvelopeSchema, { method: "POST" });
      setOrder(data.order);
      toast.success(action === "cancel" ? "Pedido cancelado." : "Estorno solicitado e pedido atualizado.");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Não foi possível atualizar o pedido.");
    } finally {
      setIsSubmittingOrderAction(false);
    }
  };
  useEffect(() => {
    if (!order || (order.paymentStatus !== "PENDING" && order.paymentStatus !== "REFUND_PENDING")) {
      return;
    }

    let count = 0;
    const interval = window.setInterval(async () => {
      count++;
      if (count >= 12) {
        window.clearInterval(interval);
        return;
      }
      try {
        const data = await apiFetch(`/api/payments/${orderId}`, orderEnvelopeSchema);
        setOrder(data.order);
        if (data.order.paymentStatus !== "PENDING" && data.order.paymentStatus !== "REFUND_PENDING") {
          window.clearInterval(interval);
        }
      } catch {
        // Ignore transient polling failures.
      }
    }, 5000);

    return () => window.clearInterval(interval);
  }, [order?.paymentStatus, orderId]);

  if (errorMessage) {
    return (
      <div className="mx-auto max-w-lg pt-12">
        <div className="glass flex flex-col items-center gap-4 rounded-3xl p-10 text-center">
          <XCircleIcon className="size-10 text-red-500" />
          <p className="text-sm font-medium text-slate-900">{errorMessage}</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.refresh()} className="rounded-xl">
              <RefreshCwIcon className="size-4" />
              Tentar novamente
            </Button>
            <Link href="/orders" className={cn(buttonVariants({ variant: "ghost" }), "rounded-xl")}>
              Ir para pedidos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return null;
  }

  const isPaid = order.paymentStatus === "PAID";
  const isCanceled = order.paymentStatus === "CANCELED";
  const isFailed = order.paymentStatus === "FAILED";
  const canManageOrder = Boolean(session?.user && order.userId === session.user.id);

  return (
    <div className="mx-auto max-w-3xl pt-6">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
      >
        <ArrowLeftIcon className="size-3.5" />
        Voltar aos pedidos
      </Link>
      {paymentResult === "success" && isPaid && (
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-500/10 p-4 ring-1 ring-emerald-500/10">
          <CheckCircle2Icon className="size-5 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold text-emerald-900">Pagamento confirmado!</p>
            <p className="text-xs text-emerald-700">
              Seu pedido foi processado com sucesso. Obrigado pela compra.
            </p>
          </div>
        </div>
      )}

      {isFailed && (
        <div role="alert" className="mt-4 flex items-start gap-3 rounded-2xl border border-red-200/80 bg-red-500/10 p-4 ring-1 ring-red-500/10">
          <XCircleIcon className="mt-0.5 size-5 shrink-0 text-red-600" />
          <div>
            <p className="text-sm font-semibold text-red-950">O pagamento não foi concluído</p>
            <p className="text-xs leading-5 text-red-800">
              O Stripe não confirmou este pagamento. Você pode voltar à vitrine e iniciar uma nova compra.
            </p>
          </div>
        </div>
      )}

      {isCanceled && (
        <div role="status" className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-500/10 p-4 ring-1 ring-amber-500/10">
          <XCircleIcon className="size-5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-950">Este checkout foi encerrado</p>
            <p className="text-xs leading-5 text-amber-800">
              O pagamento expirou ou foi cancelado antes da confirmação. Volte à vitrine para fazer uma nova compra.
            </p>
          </div>
        </div>
      )}

      {paymentResult === "canceled" && order.paymentStatus === "PENDING" && (
        <div role="status" className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-500/10 p-4 ring-1 ring-amber-500/10">
          <XCircleIcon className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-950">Checkout interrompido</p>
            <p className="text-xs leading-5 text-amber-800">
              Você saiu do checkout sem concluir o pagamento. Se ainda quiser comprar, use o botão para continuar o pagamento.
            </p>
          </div>
        </div>
      )}
      <div className="glass-strong mt-5 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <PackageIcon className="size-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                Pedido {order.orderNumber}
              </h1>
              <p className="text-xs text-slate-500">
                Criado em {formatDateTime(order.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.paymentStatus} />
            {order.paidAt && (
              <Badge variant="success" className="text-[11px]">
                Pago em {formatDateTime(order.paidAt)}
              </Badge>
            )}
          </div>
        </div>

        <Separator className="my-5" />
        <div className="mb-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Comprador
            </p>
            <p className="text-sm font-medium text-slate-900">{order.customerName}</p>
            <p className="text-xs text-slate-600">{order.customerEmail}</p>
            {order.customerDocument && (
              <p className="text-xs text-slate-500">Doc: {order.customerDocument}</p>
            )}
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              ID do Pedido
            </p>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(order.id);
                toast.success("ID copiado");
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-700 hover:text-primary cursor-pointer"
            >
              <code className="font-mono text-[11px]">{order.id.slice(0, 20)}…</code>
              <CopyIcon className="size-3" />
            </button>
            {order.shippingAddress && (
              <p className="mt-1 text-xs text-slate-600">Endereço: {order.shippingAddress}</p>
            )}
          </div>
        </div>

        <Separator className="my-5" />

        {order.paymentStatus === "PAID" && order.fulfillmentStatus !== "NOT_APPLICABLE" && (
          <section aria-label="Acompanhamento da entrega" className="glass-subtle mb-5 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Entrega do pedido</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {{ UNFULFILLED: "Pagamento confirmado", PROCESSING: "Pedido em preparação", SHIPPED: "Pedido a caminho", DELIVERED: "Pedido entregue", NOT_APPLICABLE: "Sem envio" }[order.fulfillmentStatus]}
                </p>
              </div>
              {order.fulfillmentStatus === "DELIVERED" && order.deliveredAt && (
                <Badge variant="success">Entregue em {formatDateTime(order.deliveredAt)}</Badge>
              )}
            </div>
            {order.trackingCode && (
              <p className="mt-3 text-xs text-slate-600">
                Código de rastreio: <code className="rounded bg-white/75 px-2 py-1 font-mono text-slate-900">{order.trackingCode}</code>
              </p>
            )}
            {order.shippedAt && order.fulfillmentStatus === "SHIPPED" && (
              <p className="mt-2 text-xs text-slate-500">Enviado em {formatDateTime(order.shippedAt)}</p>
            )}
          </section>
        )}
        <div>
          <p className="mb-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
            Itens ({order.items.length})
          </p>
          <ul className="space-y-3">
            {order.items.map((item) => (
              <li
                key={item.id}
                className="glass-subtle flex items-center gap-3.5 rounded-2xl p-3"
              >
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/80 bg-white/75 p-1.5">
                  <img
                    src={item.productImageUrl}
                    alt={item.productName}
                    className="size-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {item.productName}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {item.quantity}× {formatCents(item.unitPriceCents)}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatCents(item.totalCents)}
                </p>
                {isPaid && !item.requiresShipping && (
                  <a
                    href={`${getApiBaseUrl()}/api/payments/${order.id}/download/${item.productId}`}
                    className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                  >
                    Baixar arquivo
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>

        <Separator className="my-5" />
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatCents(order.subtotalCents)}</span>
          </div>
          {order.shippingCents > 0 && (
            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>Frete</span>
              <span className="tabular-nums">{formatCents(order.shippingCents)}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-lg font-semibold text-slate-900">
            <span>Total</span>
            <span className="tabular-nums">{formatCents(order.totalCents)}</span>
          </div>
        </div>
        {(isCanceled || isFailed) && (
          <div className="mt-5">
            <Link href="/" className={cn(buttonVariants(), "w-full justify-center rounded-xl")}>
              <ShoppingBagIcon className="size-4" />
              Voltar à vitrine e comprar novamente
            </Link>
          </div>
        )}

        {order.paymentStatus === "PENDING" && order.stripeCheckoutUrl && (
          <div className="mt-5 space-y-2">
            <a
              href={order.stripeCheckoutUrl}
              className={cn(buttonVariants(), "w-full justify-center rounded-xl")}
            >
              Continuar pagamento no Stripe
            </a>
            <p className="text-center text-[11px] text-slate-500">
              A sessão de checkout continua ativa. Clique acima para concluir o pagamento.
            </p>
          </div>
        )}

        {canManageOrder && order.paymentStatus === "PENDING" && (
          <div className="mt-3 text-center">
            <button type="button" disabled={isSubmittingOrderAction} onClick={() => void handleOrderAction("cancel")} className="text-xs font-medium text-slate-500 underline underline-offset-4 hover:text-slate-900 disabled:opacity-50">
              {isSubmittingOrderAction ? "Atualizando pedido…" : "Cancelar pedido"}
            </button>
          </div>
        )}

        {canManageOrder && order.paymentStatus === "PAID" && (
          <div className="mt-5 border-t border-slate-200/70 pt-4 text-right">
            <button type="button" disabled={isSubmittingOrderAction} onClick={() => void handleOrderAction("refund")} className="text-xs font-medium text-slate-500 underline underline-offset-4 hover:text-rose-700 disabled:opacity-50">
              {isSubmittingOrderAction ? "Solicitando estorno…" : "Solicitar estorno integral"}
            </button>
            <p className="mt-1 text-[11px] text-slate-500">O pedido será estornado pelo Stripe. A devolução pode levar alguns dias para aparecer no cartão.</p>
          </div>
        )}
      </div>
    </div>
  );
}
