"use client";

import { Badge } from "@app/ui/components/badge";
import { Button } from "@app/ui/components/button";
import { Input } from "@app/ui/components/input";
import { Skeleton } from "@app/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@app/ui/components/table";
import { RefreshCwIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { OrderStatusBadge } from "@/components/order-status-badge";
import { apiFetch, ApiError } from "@/lib/api-client";
import { orderEnvelopeSchema, orderListSchema } from "@app/contracts";
import { formatCents, formatDateTime } from "@/lib/format";
import type { OrderDto } from "@/lib/types";

export default function AdminOrdersPage({
  initialOrders,
  initialError,
}: {
  initialOrders: OrderDto[];
  initialError: string | null;
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [trackingCodes, setTrackingCodes] = useState<Record<string, string>>({});
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await apiFetch("/api/admin/orders", orderListSchema);
      setOrders(data.orders);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Erro ao carregar pedidos.";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateFulfillment = async (order: OrderDto) => {
    const nextStatus: Partial<
      Record<OrderDto["fulfillmentStatus"], "PROCESSING" | "SHIPPED" | "DELIVERED">
    > = {
      UNFULFILLED: "PROCESSING",
      PROCESSING: "SHIPPED",
      SHIPPED: "DELIVERED",
    };
    const status = nextStatus[order.fulfillmentStatus];
    if (!status) return;

    setUpdatingOrderId(order.id);
    try {
      const result = await apiFetch(
        `/api/admin/orders/${order.id}/fulfillment`,
        orderEnvelopeSchema,
        {
          method: "PATCH",
          body: JSON.stringify({
            status,
            ...(status === "SHIPPED" ? { trackingCode: trackingCodes[order.id] ?? "" } : {}),
          }),
        },
      );
      setOrders((current) => current.map((item) => item.id === order.id ? result.order : item));
      toast.success(status === "PROCESSING" ? "Pedido separado para expedição." : status === "SHIPPED" ? "Pedido marcado como enviado." : "Entrega confirmada.");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Não foi possível atualizar o envio.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  if (errorMessage) {
    return (
      <div className="glass flex flex-col items-center gap-4 rounded-3xl p-10 text-center">
        <p className="text-sm font-medium text-slate-900">{errorMessage}</p>
        <Button variant="outline" onClick={() => void loadOrders()}>
          <RefreshCwIcon className="size-4" />
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-600">
          {isLoading
            ? "Carregando…"
            : `${orders.length} ${orders.length === 1 ? "pedido" : "pedidos"} registrados`}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadOrders()}
          className="gap-1.5 rounded-xl"
        >
          <RefreshCwIcon className="size-3.5" />
          Atualizar
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        {isLoading ? (
          <div className="space-y-4 p-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-xl bg-white/75" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="text-sm font-medium text-slate-900">Nenhum pedido ainda</p>
            <p className="text-xs text-slate-500">
              Os pedidos aparecerão aqui após os clientes finalizarem o checkout.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-center">Itens</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead>Expedição</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">
                      {order.orderNumber}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {order.id.slice(0, 12)}…
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-medium text-slate-900">
                      {order.customerName}
                    </p>
                    <p className="text-[11px] text-slate-500">{order.customerEmail}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-600">
                    {formatDateTime(order.createdAt)}
                  </TableCell>
                  <TableCell className="text-center tabular-nums">
                    <Badge variant="secondary" className="text-[11px]">
                      {order.items.length} {order.items.length === 1 ? "item" : "itens"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatCents(order.totalCents)}
                  </TableCell>
                  <TableCell className="text-center">
                    <OrderStatusBadge status={order.paymentStatus} />
                  </TableCell>
                  <TableCell className="min-w-56">
                    {order.fulfillmentStatus === "NOT_APPLICABLE" ? (
                      <span className="text-xs text-muted-foreground">Sem envio</span>
                    ) : (
                      <div className="space-y-2">
                        <Badge variant={order.fulfillmentStatus === "DELIVERED" ? "default" : "secondary"}>
                          {{ UNFULFILLED: "Aguardando separação", PROCESSING: "Em preparação", SHIPPED: "Enviado", DELIVERED: "Entregue" }[order.fulfillmentStatus]}
                        </Badge>
                        {order.fulfillmentStatus === "PROCESSING" && (
                          <Input
                            aria-label={`Código de rastreio do pedido ${order.orderNumber}`}
                            placeholder="Código de rastreio (opcional)"
                            value={trackingCodes[order.id] ?? ""}
                            onChange={(event) => setTrackingCodes((current) => ({ ...current, [order.id]: event.target.value }))}
                            className="h-8 min-w-44 text-xs"
                          />
                        )}
                        {order.paymentStatus === "PAID" && order.fulfillmentStatus !== "DELIVERED" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={updatingOrderId === order.id}
                            onClick={() => void updateFulfillment(order)}
                            className="h-8 text-xs"
                          >
                            {updatingOrderId === order.id ? "Salvando…" : ({ UNFULFILLED: "Separar", PROCESSING: "Marcar enviado", SHIPPED: "Marcar entregue" }[order.fulfillmentStatus])}
                          </Button>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </>
  );
}
