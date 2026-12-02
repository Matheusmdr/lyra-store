"use client";

import { Button, buttonVariants } from "@app/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@app/ui/components/dropdown-menu";
import { Skeleton } from "@app/ui/components/skeleton";
import { cn } from "@app/ui/lib/utils";
import { ChevronDownIcon, LogOutIcon, PackageIcon, ShieldCheckIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { useCart } from "@/lib/cart-store";

export default function UserMenu() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const { refreshCart } = useCart();

  if (isPending) {
    return <Skeleton className="h-9 w-28 rounded-full bg-white/60" />;
  }

  if (!session) {
    return (
      <Link
        href="/login"
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "h-9 rounded-full px-4 text-xs font-semibold",
        )}
      >
        Entrar
      </Link>
    );
  }

  const isAdmin = session.user.role === "ADMIN";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-2 rounded-full px-3.5 text-xs font-medium"
          />
        }
      >
        <span className="flex size-5 items-center justify-center rounded-full bg-primary/12 text-primary">
          <UserIcon className="size-3.5" />
        </span>
        <span className="max-w-28 truncate">{session.user.name}</span>
        {isAdmin && (
          <span className="hidden rounded-full bg-slate-900/8 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-700 uppercase sm:inline-block">
            Admin
          </span>
        )}
        <ChevronDownIcon className="size-3.5 text-slate-400" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="space-y-0.5 px-2.5 py-2">
            <p className="truncate text-xs font-semibold text-slate-900">{session.user.name}</p>
            <p className="truncate text-[11px] font-normal text-slate-500">{session.user.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => router.push("/orders")}>
            <PackageIcon className="size-4 text-slate-500" />
            Meus Pedidos
          </DropdownMenuItem>
          {isAdmin && (
            <DropdownMenuItem onClick={() => router.push("/admin")}>
              <ShieldCheckIcon className="size-4 text-slate-700" />
              Painel Administrativo
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              authClient.signOut({
                fetchOptions: {
                  onSuccess: () => {
                    void refreshCart();
                    router.push("/");
                  },
                },
              });
            }}
          >
            <LogOutIcon className="size-4" />
            Sair da conta
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
