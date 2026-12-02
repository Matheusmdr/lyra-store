"use client";

import { Button, buttonVariants } from "@app/ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@app/ui/components/sheet";
import { cn } from "@app/ui/lib/utils";
import { ArrowRightIcon, MinusIcon, PlusIcon, ShoppingBagIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";

import { useCart } from "@/lib/cart-store";
import { formatCents } from "@/lib/format";

export default function CartDrawer() {
  const {
    cart,
    isDrawerOpen,
    setDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
    isMutating,
  } = useCart();

  return (
    <Sheet open={isDrawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent side="right">
        <SheetHeader>
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-slate-900/8 text-slate-800">
              <ShoppingBagIcon className="size-4" />
            </span>
            <div>
              <SheetTitle>Seu Carrinho</SheetTitle>
              <SheetDescription className="tabular-nums">
                {cart.totalQuantity === 0
                  ? "Nenhum item selecionado"
                  : `${cart.totalQuantity} ${cart.totalQuantity === 1 ? "item" : "itens"} pronto(s) para checkout`}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.items.length === 0 ? (
            <div className="glass-subtle flex h-64 flex-col items-center justify-center rounded-2xl p-6 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-white/80 text-slate-400 shadow-xs">
                <ShoppingBagIcon className="size-5" />
              </div>
              <p className="text-sm font-medium text-slate-900">Carrinho vazio</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Explore a vitrine da Lyra Store e encontre peças para completar seu setup.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {cart.items.map((item) => (
                <li
                  key={item.productId}
                  className="glass-subtle flex gap-3.5 rounded-2xl p-3 transition-colors hover:bg-white/65"
                >
                  <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/80 bg-white/75 p-1.5">
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      className="size-full object-contain"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {formatCents(item.product.priceCents)} cada
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() => void removeItem(item.productId)}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-600 cursor-pointer"
                        aria-label={`Remover ${item.product.name}`}
                      >
                        <Trash2Icon className="size-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-xl border border-white/80 bg-white/75 p-0.5 ring-1 ring-black/[0.04]">
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void updateQuantity(item.productId, item.quantity - 1)}
                          className="flex size-6 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          aria-label="Diminuir quantidade"
                        >
                          <MinusIcon className="size-3" />
                        </button>
                        <span className="min-w-7 text-center text-xs font-semibold text-slate-900 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={isMutating || item.quantity >= item.product.stock}
                          onClick={() => void updateQuantity(item.productId, item.quantity + 1)}
                          className="flex size-6 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                          aria-label="Aumentar quantidade"
                        >
                          <PlusIcon className="size-3" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-slate-900 tabular-nums">
                        {formatCents(item.lineTotalCents)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.items.length > 0 && (
          <SheetFooter>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCents(cart.subtotalCents)}</span>
              </div>
              <div className="flex items-center justify-between text-base font-semibold text-slate-900">
                <span>Total estimado</span>
                <span className="tabular-nums">{formatCents(cart.subtotalCents)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "w-full justify-between rounded-xl font-semibold",
                )}
              >
                <span>Finalizar Compra</span>
                <ArrowRightIcon className="size-4" />
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isMutating}
                onClick={() => void clearCart()}
                className="w-full text-xs text-slate-500 hover:text-red-600"
              >
                Limpar carrinho
              </Button>
            </div>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
