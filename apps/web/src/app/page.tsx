import { Skeleton } from "@app/ui/components/skeleton";
import { Suspense } from "react";

import Storefront from "@/components/storefront";
import { parseProductSort, type ProductSortOption } from "@/lib/catalog-schema";
import { loadCatalog } from "@/lib/catalog-data";

type HomePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const category = typeof params.category === "string" ? params.category : "";
  const search = typeof params.search === "string" ? params.search : "";
  const sort = parseProductSort(params.sort);

  return (
    <Suspense fallback={<CatalogLoading />}>
      <CatalogResults category={category} search={search} sort={sort} />
    </Suspense>
  );
}

async function CatalogResults({
  category,
  search,
  sort,
}: {
  category: string;
  search: string;
  sort: ProductSortOption;
}) {
  const catalog = await loadCatalog({ category, search, sort });

  return (
    <Storefront
      key={`${category}:${search}:${sort}`}
      catalog={catalog}
      category={category}
      search={search}
      sort={sort}
    />
  );
}

function CatalogLoading() {
  return (
    <div className="mx-auto max-w-[1320px] space-y-8" aria-busy="true" aria-label="Carregando catálogo">
      <Skeleton className="h-[420px] rounded-[30px] sm:h-[500px]" />
      <Skeleton className="h-24 rounded-[24px]" />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="aspect-[4/3] rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
