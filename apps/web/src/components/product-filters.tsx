"use client";

import { Input } from "@app/ui/components/input";
import { Select } from "@app/ui/components/select";
import { SearchIcon, XIcon } from "lucide-react";

import { parseProductSort, type ProductSortOption } from "@/lib/catalog-schema";

export type { ProductSortOption } from "@/lib/catalog-schema";

export default function ProductFilters({
  search,
  sort,
  onSearchChange,
  onSearchSubmit,
  onSortChange,
}: {
  search: string;
  sort: ProductSortOption;
  onSearchChange: (search: string) => void;
  onSearchSubmit: (search: string) => void;
  onSortChange: (sort: ProductSortOption) => void;
}) {
  return (
    <section
      aria-label="Filtros do catálogo"
      className="glass flex flex-col gap-4 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between sm:rounded-2xl sm:p-3"
    >
      <div className="flex flex-col gap-3 sm:contents">
        <div className="relative flex-1 sm:max-w-md">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onSearchSubmit(search);
              }
            }}
            placeholder="Buscar fones, teclados, mouses e acessórios..."
            className="h-10 rounded-xl border-white/75 bg-white/45 pl-10 pr-16 shadow-inner shadow-white/60 backdrop-blur-xl"
            aria-label="Buscar produtos"
          />
          <button
            type="button"
            onClick={() => onSearchSubmit(search)}
            className="absolute top-1/2 right-9 -translate-y-1/2 rounded-full p-1 text-slate-500 hover:bg-slate-200/60 hover:text-slate-800"
            aria-label="Buscar produtos"
          >
            <SearchIcon className="size-3.5" />
          </button>
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                onSearchSubmit("");
              }}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer"
              aria-label="Limpar busca"
            >
              <XIcon className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 sm:w-56">
          <label htmlFor="catalog-sort" className="shrink-0 text-xs font-medium text-[#788598]">
            Ordenar
          </label>
          <Select
            id="catalog-sort"
            value={sort}
            onChange={(e) => onSortChange(parseProductSort(e.target.value))}
          >
            <option value="featured">Destaques</option>
            <option value="price_asc">Menor preço</option>
            <option value="price_desc">Maior preço</option>
            <option value="name_asc">Nome (A–Z)</option>
          </Select>
        </div>
      </div>

    </section>
  );
}
