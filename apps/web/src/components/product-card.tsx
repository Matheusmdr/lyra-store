"use client";

import { Badge } from "@app/ui/components/badge";
import { Button } from "@app/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@app/ui/components/dialog";
import { CheckIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { useCart } from "@/lib/cart-store";
import { formatCents } from "@/lib/format";
import type { ProductDto } from "@/lib/types";

export default function ProductCard({ product }: { product: ProductDto }) {
  const { addItem, isMutating } = useCart();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const isOutOfStock = product.stock < 1;

  return (
    <>
      <article className="glass glass-hover group flex min-w-0 flex-col rounded-[24px] p-2.5 sm:rounded-[28px] sm:p-3.5">
        <button type="button" onClick={() => setDetailsOpen(true)} className="liquid-tile relative mb-3 flex aspect-[4/3] w-full cursor-pointer items-center justify-center overflow-hidden rounded-[18px] p-3 text-left sm:mb-4 sm:rounded-[22px] sm:p-5" aria-label={`Ver detalhes de ${product.name}`}>
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.06]" />
          {product.badge && <Badge variant="secondary" className="absolute left-3 top-3 max-w-[calc(100%-24px)] truncate border-0 bg-white/90 text-[9px] font-semibold text-[#43536a] shadow-sm backdrop-blur-sm sm:left-4 sm:top-4">{product.badge}</Badge>}
          <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-semibold text-[#56657a] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 sm:bottom-4 sm:right-4 sm:text-[10px]">Ver detalhes</span>
        </button>

        <div className="flex flex-1 flex-col px-0.5">
          <p className="text-[9px] font-semibold tracking-[0.14em] text-[#8994a2] uppercase sm:text-[10px]">{product.category}</p>
          <button type="button" onClick={() => setDetailsOpen(true)} className="mt-1 cursor-pointer text-left text-sm font-semibold tracking-[-0.02em] text-[#26364d] transition-colors hover:text-[#315fbd] sm:mt-1.5 sm:text-base"><h3>{product.name}</h3></button>
          <p className="mt-1 line-clamp-2 min-h-8 text-[11px] leading-4 text-[#758196] sm:text-xs sm:leading-5">{product.subtitle}</p>
          <span className="mt-2 w-fit rounded-full bg-white/60 px-2 py-1 text-[9px] font-medium text-[#65758a]">
            Envio para seu endereço
          </span>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 sm:pt-4">
            <div><p className="text-sm font-bold tracking-tight text-[#1e2d42] tabular-nums sm:text-base">{formatCents(product.priceCents)}</p>{isOutOfStock && <p className="mt-0.5 text-[10px] text-[#8a6470]">Esgotado</p>}</div>
            <Button type="button" size="sm" disabled={isOutOfStock || isMutating} onClick={() => void addItem(product, 1)} aria-label={`Adicionar ${product.name} à sacola`} className="size-9 rounded-full border border-white/80 bg-white/60 p-0 text-[#294467] shadow-sm backdrop-blur-xl hover:bg-white/90 hover:text-[#203a5d] disabled:bg-white/40 sm:w-auto sm:gap-1.5 sm:px-3.5"><PlusIcon className="size-4" /><span className="hidden sm:inline">Adicionar</span></Button>
          </div>
        </div>
      </article>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2"><Badge variant="secondary">{product.category}</Badge>{product.badge && <Badge variant="default">{product.badge}</Badge>}</div>
            <DialogTitle className="mt-1 text-xl">{product.name}</DialogTitle>
            <DialogDescription>{product.subtitle}</DialogDescription>
          </DialogHeader>
          <div className="flex aspect-[16/10] w-full items-center justify-center rounded-2xl bg-[#f0f3f5] p-6"><img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" /></div>
          <p className="text-sm leading-6 text-muted-foreground">{product.description}</p>
          {product.specs.length > 0 && <div className="space-y-2"><p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Especificações</p><ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">{product.specs.map((spec) => <li key={spec} className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-xs font-medium text-foreground"><CheckIcon className="size-3.5 shrink-0 text-[#426dca]" />{spec}</li>)}</ul></div>}
          <div className="mt-2 flex items-center justify-between gap-4 border-t pt-4"><div><p className="text-2xl font-semibold tracking-tight text-[#1e2d42] tabular-nums">{formatCents(product.priceCents)}</p><p className="text-xs text-muted-foreground">{isOutOfStock ? "Produto temporariamente esgotado" : `${product.stock} unidades disponíveis`}</p></div><Button type="button" size="lg" disabled={isOutOfStock || isMutating} onClick={() => { void addItem(product, 1); setDetailsOpen(false); }} className="rounded-xl font-semibold"><PlusIcon className="size-4" />{isOutOfStock ? "Indisponível" : "Adicionar à sacola"}</Button></div>
        </DialogContent>
      </Dialog>
    </>
  );
}
