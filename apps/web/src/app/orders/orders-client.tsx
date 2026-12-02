"use client";

import { Button, buttonVariants } from "@app/ui/components/button";
import { Skeleton } from "@app/ui/components/skeleton";
import { cn } from "@app/ui/lib/utils";
import { PackageIcon, PlusIcon, RefreshCwIcon, ShoppingBagIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { OrderStatusBadge } from "@/components/order-status-badge";
import { apiFetch, ApiError } from "@/lib/api-client";
import { orderListSchema } from "@app/contracts";
import { formatCents, formatDateTime } from "@/lib/format";
import type { OrderDto } from "@/lib/types";

export default function OrdersPage({
  initialOrders,
  initialError,
}: {
  initialOrders: OrderDto[];
  initialError: string | null;
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await apiFetch("/api/orders", orderListSchema);
      setOrders(data.orders);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setErrorMessage("Você precisa estar autenticado para ver seus pedidos.");
      } else {
        const message =
          error instanceof ApiError ? error.message : "Erro ao carregar pedidos.";
        setErrorMessage(message);
        toast.error(message);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="mx-auto max-w-4xl pt-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <PackageIcon className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Meus Pedidos</h1>
            <p className="text-xs text-slate-500">
              Histórico de compras e status de pagamentos
            </p>
          </div>
        </div>

        <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-xl gap-1.5")}>
          <PlusIcon className="size-3.5" />
          Nova compra
        </Link>
      </div>

      {errorMessage ? (
        <div className="glass flex flex-col items-center gap-4 rounded-3xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900">{errorMessage}</p>
          {errorMessage.includes("autenticado") ? (
            <Link href="/login" className={cn(buttonVariants(), "rounded-xl")}>
              Fazer login
            </Link>
          ) : (
            <Button variant="outline" onClick={() => void loadOrders()}>
              <RefreshCwIcon className="size-4" />
              Tentar novamente
            </Button>
          )}
        </div>
      ) : isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="glass flex gap-4 rounded-2xl p-5">
              <Skeleton className="size-14 rounded-xl bg-white/75" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-48 rounded-lg bg-white/75" />
                <Skeleton className="h-4 w-32 rounded-lg bg-white/60" />
              </div>
              <Skeleton className="h-6 w-24 rounded-full bg-white/60" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="glass flex flex-col items-center gap-4 rounded-3xl p-12 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-white/85 text-slate-400">
            <ShoppingBagIcon className="size-6" />
          </div>
          <p className="text-base font-semibold text-slate-900">Nenhum pedido ainda</p>
          <p className="max-w-sm text-xs text-slate-600">
            Seus pedidos aparecerão aqui após a finalização do checkout.
          </p>
          <Link href="/" className={cn(buttonVariants(), "rounded-xl")}>
            Explorar vitrine
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}` as `/orders/${string}`}
              className="glass glass-hover group flex flex-col gap-3 rounded-2xl p-5 transition-all sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/75">
                  <PackageIcon className="size-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 group-hover:text-primary">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDateTime(order.createdAt)} • {order.items.length}{" "}
                    {order.items.length === 1 ? "item" : "itens"}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {order.items
                      .slice(0, 3)
                      .map((item) => item.productName)
                      .join(", ")}
                    {order.items.length > 3 && ` +${order.items.length - 3}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1.5">
                <span className="text-base font-semibold text-slate-900 tabular-nums">
                  {formatCents(order.totalCents)}
                </span>
                <OrderStatusBadge status={order.paymentStatus} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
