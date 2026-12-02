"use client";

import { Button } from "@app/ui/components/button";
import { cn } from "@app/ui/lib/utils";
import { MenuIcon, ShoppingBagIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";
import { useCart } from "@/lib/cart-store";
import UserMenu from "./user-menu";

export default function Header() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const { cart, openDrawer } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navLinks = [
    { href: "/" as const, label: "Vitrine" },
    { href: "/orders" as const, label: "Meus Pedidos", requiresAuth: true },
  ];
  const visibleLinks = navLinks.filter((item) => !item.requiresAuth || session);

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/60 shadow-[0_6px_24px_rgba(33,53,82,0.05)] backdrop-blur-2xl">
      <div className="flex h-8 items-center justify-center border-b border-white/10 bg-[#20334e] px-4 text-center text-[10px] font-medium tracking-wide text-white sm:text-[11px]">
        Um bom setup começa pelos detalhes <span className="mx-2 text-white/40">·</span> Descubra a seleção Lyra
      </div>
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-8">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#223653] text-sm font-bold tracking-tight text-white transition-colors group-hover:bg-[#31558e]">L</span>
            <span className="flex flex-col leading-none"><span className="text-[15px] font-semibold tracking-[-0.04em] text-[#1e2d42]">lyra</span><span className="mt-1 text-[9px] font-medium tracking-[0.16em] text-[#8290a1] uppercase">tech & objects</span></span>
          </Link>
          <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
            {visibleLinks.map((item) => {
              const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return <Link key={item.href} href={item.href} className={cn("rounded-full px-4 py-2 text-[13px] font-medium transition-colors", isActive ? "bg-[#eef1f4] text-[#1e2d42]" : "text-[#68768a] hover:bg-[#f6f7f8] hover:text-[#1e2d42]")}>{item.label}</Link>;
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={openDrawer} className="relative h-10 gap-2 rounded-full border-[#e2e5e9] px-4 text-xs font-semibold text-[#26364d] shadow-none hover:bg-[#f5f6f7]" aria-label={`Abrir carrinho com ${cart.totalQuantity} itens`}>
            <ShoppingBagIcon className="size-4" /><span className="hidden sm:inline">Sacola</span>
            <span className={cn("inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums", cart.totalQuantity > 0 ? "bg-[#315fbd] text-white" : "bg-[#eef1f4] text-[#5a687a]")}>{cart.totalQuantity}</span>
          </Button>
          <div className="hidden md:block"><UserMenu /></div>
          <Button type="button" variant="ghost" size="icon" onClick={() => setMobileMenuOpen((open) => !open)} className="md:hidden" aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}>
            {mobileMenuOpen ? <XIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </Button>
        </div>
      </div>
      {mobileMenuOpen && <div className="border-t border-white/60 bg-white/80 backdrop-blur-2xl md:hidden"><div className="px-4 py-3"><nav aria-label="Navegação móvel" className="flex flex-col gap-1">{visibleLinks.map((item) => {
        const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)} className={cn("rounded-lg px-3 py-2.5 text-sm font-medium", isActive ? "bg-[#eef1f4] text-[#1e2d42]" : "text-[#68768a] hover:bg-[#f6f7f8]")}>{item.label}</Link>;
      })}</nav><div className="mt-3 border-t border-[#eef0f2] pt-3"><UserMenu /></div></div></div>}
    </header>
  );
}
