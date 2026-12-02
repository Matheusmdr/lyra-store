"use client";

import { Button } from "@app/ui/components/button";
import { Skeleton } from "@app/ui/components/skeleton";
import { ArrowDownIcon, ArrowRightIcon, RefreshCwIcon, ShieldCheckIcon } from "lucide-react";
import type { Route } from "next";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import ProductCard from "@/components/product-card";
import ProductFilters from "@/components/product-filters";
import type { ProductSortOption } from "@/lib/catalog-schema";
import type { CatalogData } from "@/lib/catalog-data";

export default function Storefront({
  catalog,
  category,
  search: initialSearch,
  sort: initialSort,
}: {
  catalog: CatalogData;
  category: string;
  search: string;
  sort: ProductSortOption;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState(category);
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState(initialSort);
  const [isPending, startTransition] = useTransition();
  const { products, categories, errorMessage } = catalog;

  function updateFilters(values: {
    category?: string;
    search?: string;
    sort?: ProductSortOption;
  }) {
    const params = new URLSearchParams(searchParams.toString());
    const nextCategory = values.category ?? selectedCategory;
    const nextSearch = values.search ?? search;
    const nextSort = values.sort ?? sort;

    if (nextCategory) params.set("category", nextCategory);
    else params.delete("category");
    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    else params.delete("search");
    if (nextSort !== "featured") params.set("sort", nextSort);
    else params.delete("sort");

    const query = params.toString();
    startTransition(() => {
      const href = query ? "/?" + query + "#catalogo" : "/#catalogo";
      router.replace(href as Route, { scroll: false });
    });
  }

  function refreshCatalog() {
    startTransition(() => router.refresh());
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-10 sm:space-y-14">
      <section className="store-hero liquid-panel relative isolate overflow-hidden rounded-[30px]">
        <div className="grid min-h-[420px] items-center lg:min-h-[500px] lg:grid-cols-[1fr_0.95fr]">
          <div className="relative z-10 px-6 py-10 sm:px-10 lg:px-14 lg:py-16">
            <p className="mb-5 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[#315fbd] uppercase"><span className="h-px w-7 bg-[#315fbd]" />Tecnologia para o seu espaço</p>
            <h1 className="max-w-[620px] text-[clamp(2.75rem,6vw,5.25rem)] leading-[0.98] font-semibold tracking-[-0.065em] text-[#172338]">Seu setup, <span className="text-[#426dca]">do seu jeito.</span></h1>
            <p className="mt-6 max-w-md text-base leading-7 text-[#536174] sm:text-lg">Áudio, acessórios e tecnologia escolhidos para acompanhar a rotina — da mesa de trabalho ao tempo livre.</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a href="#catalogo" className="inline-flex h-12 items-center gap-3 rounded-full bg-[#223653] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#31558e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#315fbd]">Explorar produtos <ArrowDownIcon className="size-4" /></a>
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[#536174]"><ShieldCheckIcon className="size-4 text-[#426dca]" />Pagamento seguro no checkout</span>
            </div>
          </div>
          <div aria-hidden="true" className="relative mx-5 mb-6 h-[280px] sm:mx-9 lg:mx-7 lg:mb-0 lg:h-[420px]">
            <div className="absolute inset-4 rounded-[30px] bg-[#dce5ec] lg:inset-8" />
            <div className="glass-strong absolute inset-y-0 left-[9%] right-[7%] flex items-center justify-center overflow-hidden rounded-[26px]">
              <div className="absolute -right-6 -bottom-9 size-56 rounded-full border border-[#d6e0e8] sm:size-72" />
              <div className="absolute -right-1 -bottom-3 size-40 rounded-full border border-[#d6e0e8] sm:size-52" />
              <img src="/products/pulse-anc.svg" alt="" className="relative z-10 w-[78%] max-w-[430px] -rotate-6 drop-shadow-[0_25px_24px_rgba(33,50,72,0.16)] transition-transform duration-500 hover:rotate-0" />
            </div>
            <div className="glass-strong absolute bottom-3 left-0 flex w-[152px] items-center gap-3 rounded-2xl p-2.5 sm:bottom-8 sm:w-[188px] sm:p-3">
              <img src="/products/nomad-qi2.svg" alt="" className="size-12 rounded-xl bg-[#eef2f6] object-cover sm:size-14" />
              <div className="min-w-0"><span className="block text-[9px] font-semibold tracking-[0.12em] text-[#8290a1] uppercase">Na vitrine</span><span className="mt-1 block truncate text-xs font-semibold text-[#26364d]">Acessórios de mesa</span></div>
            </div>
            <div className="glass-subtle absolute top-4 right-0 rounded-full px-3 py-2 text-[10px] font-semibold tracking-[0.12em] text-[#64748b] uppercase sm:top-10 sm:right-2 sm:px-4">Escolha Lyra</div>
          </div>
        </div>
      </section>

      <section aria-label="Categorias" className="glass-subtle flex flex-col gap-4 rounded-[24px] p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.18em] text-[#758196] uppercase">Navegue por categoria</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setSelectedCategory(""); updateFilters({ category: "" }); }} className={`rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-xl transition-all ${selectedCategory === "" ? "border-[#315fbd]/30 bg-[#315fbd]/90 text-white shadow-[0_6px_18px_rgba(49,95,189,0.22)]" : "border-white/75 bg-white/45 text-[#526176] hover:bg-white/75"}`}>Tudo</button>
            {categories.map((category) => <button key={category.id} type="button" onClick={() => { setSelectedCategory(category.slug); updateFilters({ category: category.slug }); }} className={`rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-xl transition-all ${selectedCategory === category.slug ? "border-[#315fbd]/30 bg-[#315fbd]/90 text-white shadow-[0_6px_18px_rgba(49,95,189,0.22)]" : "border-white/75 bg-white/45 text-[#526176] hover:bg-white/75"}`}>{category.name}</button>)}
          </div>
        </div>
        <a href="#catalogo" className="hidden items-center gap-2 pb-2 text-xs font-semibold text-[#365f9f] hover:text-[#223653] sm:inline-flex">Ver coleção <ArrowRightIcon className="size-3.5" /></a>
      </section>

      <section id="catalogo" className="scroll-mt-24">
        <div className="mb-5 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-[10px] font-semibold tracking-[0.18em] text-[#758196] uppercase">A seleção Lyra</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1e2d42] sm:text-3xl">Encontre o que combina com você</h2></div>
          {!isPending && !errorMessage && <p className="text-xs text-[#788598]">{products.length} {products.length === 1 ? "produto" : "produtos"}</p>}
        </div>
        <ProductFilters
          search={search}
          sort={sort}
          onSearchChange={setSearch}
          onSearchSubmit={(value) => {
            setSearch(value);
            updateFilters({ search: value });
          }}
          onSortChange={(value) => {
            setSort(value);
            updateFilters({ sort: value });
          }}
        />
        {errorMessage ? (
          <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-2xl border bg-white p-10 text-center"><p className="text-sm font-medium text-slate-900">{errorMessage}</p><Button type="button" variant="outline" onClick={refreshCatalog}><RefreshCwIcon className="size-4" />Tentar novamente</Button></div>
        ) : isPending ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <div key={index} className="flex flex-col gap-4 rounded-2xl border border-[#e7e9ec] bg-white p-3 sm:p-4"><Skeleton className="aspect-[4/3] w-full rounded-xl" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="mt-2 h-9 w-full" /></div>)}</div>
        ) : products.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed bg-white px-6 py-16 text-center"><p className="text-base font-semibold text-[#26364d]">Nenhum produto por aqui</p><p className="max-w-md text-sm text-[#748196]">Tente outra busca ou escolha uma categoria diferente.</p>{(selectedCategory !== "" || search !== "") && <Button type="button" variant="outline" size="sm" onClick={() => { setSelectedCategory(""); setSearch(""); setSort("featured"); updateFilters({ category: "", search: "", sort: "featured" }); }}>Limpar filtros</Button>}</div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        )}
      </section>
    </div>
  );
}
