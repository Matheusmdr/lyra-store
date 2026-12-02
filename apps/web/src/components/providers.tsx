"use client";

import { Toaster } from "@app/ui/components/sonner";
import type { ReactNode } from "react";

import CartDrawer from "@/components/cart-drawer";
import { CartProvider } from "@/lib/cart-store";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      {children}
      <CartDrawer />
      <Toaster richColors position="bottom-right" />
    </CartProvider>
  );
}
