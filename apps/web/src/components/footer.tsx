import { ArrowUpRightIcon, LockIcon } from "lucide-react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-white/70 bg-white/48 backdrop-blur-2xl">
      <div className="mx-auto max-w-[1440px] px-4 py-9 sm:px-6 lg:px-10 lg:py-11">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="flex w-fit items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#223653] text-sm font-bold text-white">L</span>
            <span><span className="block text-sm font-semibold tracking-tight text-[#1e2d42]">lyra</span><span className="mt-0.5 block text-[9px] font-medium tracking-[0.14em] text-[#8290a1] uppercase">tech & objects</span></span>
          </Link>
          <nav aria-label="Links do rodapé" className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-[#68768a]">
            <Link href="/" className="transition-colors hover:text-[#1e2d42]">Vitrine</Link>
            <Link href="/orders" className="transition-colors hover:text-[#1e2d42]">Meus pedidos</Link>
            <Link href="/login" className="transition-colors hover:text-[#1e2d42]">Minha conta</Link>
            <Link href="/checkout" className="inline-flex items-center gap-1 transition-colors hover:text-[#1e2d42]">Sacola <ArrowUpRightIcon className="size-3" /></Link>
          </nav>
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t border-[#eef0f2] pt-5 text-[10px] font-medium text-[#8994a2] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Lyra Store</span>
          <span className="inline-flex items-center gap-1.5"><LockIcon className="size-3" />Pagamento protegido pelo Stripe</span>
        </div>
      </div>
    </footer>
  );
}
