"use client";

import { cn } from "@app/ui/lib/utils";
import { ArrowUpRightIcon, LayoutDashboardIcon, PackageIcon, ShoppingCartIcon, TagsIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const adminNav = [
  { href: "/admin/products" as const, label: "Produtos", icon: PackageIcon },
  { href: "/admin/categories" as const, label: "Categorias", icon: TagsIcon },
  { href: "/admin/orders" as const, label: "Pedidos", icon: ShoppingCartIcon },
];

const routeTitles: Record<string, string> = {
  "/admin/products": "Produtos",
  "/admin/categories": "Categorias",
  "/admin/orders": "Pedidos",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const currentTitle = routeTitles[pathname] ?? "Painel";

  return (
    <div className="admin-shell min-h-svh bg-background text-foreground md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden border-r bg-card md:sticky md:top-0 md:flex md:h-svh md:flex-col">
        <Link href="/admin/products" className="flex h-16 items-center gap-3 border-b px-6">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">L</span>
          <span className="leading-tight"><span className="block text-sm font-semibold tracking-tight">Lyra</span><span className="block text-xs text-muted-foreground">Administração</span></span>
        </Link>

        <div className="px-4 pt-6">
          <p className="px-2 pb-2 text-xs font-medium text-muted-foreground">Loja</p>
          <nav aria-label="Navegação administrativa" className="grid gap-1">
            {adminNav.map((item) => {
              const isActive = pathname.startsWith(item.href);
              const Icon = item.icon;
              return <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined} className={cn("flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors", isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}><Icon className="size-4" />{item.label}</Link>;
            })}
          </nav>
        </div>

        <div className="mt-auto border-t p-4">
          <div className="mb-3 flex items-center gap-2 px-2 text-xs text-muted-foreground"><span className="size-2 rounded-full bg-emerald-500" />Loja conectada</div>
          <Link href="/" className="flex h-9 items-center justify-between rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">Voltar à loja<ArrowUpRightIcon className="size-4" /></Link>
        </div>
      </aside>

      <div className="flex min-h-svh min-w-0 flex-col">
        <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <div className="flex h-14 items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground md:hidden">L</span>
              <div><p className="text-sm font-semibold">{currentTitle}</p><p className="hidden text-xs text-muted-foreground sm:block">Gerencie o catálogo e as vendas da sua loja.</p></div>
            </div>
            <Link href="/" className="inline-flex h-8 items-center gap-2 rounded-md border bg-background px-3 text-xs font-medium transition-colors hover:bg-accent">Ver loja <ArrowUpRightIcon className="size-3.5" /></Link>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t px-4 py-2 md:hidden" aria-label="Seções">
            {adminNav.map((item) => {
              const isActive = pathname.startsWith(item.href);
              const Icon = item.icon;
              return <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined} className={cn("inline-flex h-8 shrink-0 items-center gap-2 rounded-md px-3 text-xs font-medium", isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted")}><Icon className="size-3.5" />{item.label}</Link>;
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-6 hidden items-center gap-2 text-xs text-muted-foreground md:flex"><LayoutDashboardIcon className="size-3.5" /><span>Administração</span><span aria-hidden="true">/</span><span className="text-foreground">{currentTitle}</span></div>
          {children}
        </main>
      </div>
    </div>
  );
}
