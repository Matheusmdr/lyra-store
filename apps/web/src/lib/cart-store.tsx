"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import z from "zod";

import { ApiError, apiFetch } from "./api-client";
import { cartDtoSchema, productDtoSchema } from "@app/contracts";
import { authClient } from "./auth-client";
import type { CartDto, CartItemDto, ProductDto } from "./types";

const GUEST_CART_STORAGE_KEY = "lyra_store_guest_cart_v1";

type StoredGuestItem = {
  productId: string;
  quantity: number;
  product: ProductDto;
};

const storedGuestItemSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().positive(),
  product: productDtoSchema,
});

function readGuestItems(): StoredGuestItem[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const rawItems: unknown[] = parsed;
    const physicalItems = rawItems.flatMap((item) => {
      const parsedItem = storedGuestItemSchema.safeParse(item);
      return parsedItem.success && parsedItem.data.product.requiresShipping
        ? [parsedItem.data]
        : [];
    });
    if (physicalItems.length !== parsed.length) writeGuestItems(physicalItems);
    return physicalItems;
  } catch {
    return [];
  }
}

function writeGuestItems(items: StoredGuestItem[]) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Guest cart persistence is best effort when browser storage is unavailable.
  }
}

function buildCartFromItems(items: StoredGuestItem[]): CartDto {
  const mapped: CartItemDto[] = items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    lineTotalCents: item.product.priceCents * item.quantity,
    product: item.product,
  }));
  return {
    items: mapped,
    subtotalCents: mapped.reduce((sum, item) => sum + item.lineTotalCents, 0),
    totalQuantity: mapped.reduce((sum, item) => sum + item.quantity, 0),
  };
}

type CartContextValue = {
  cart: CartDto;
  isLoading: boolean;
  isMutating: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  setDrawerOpen: (open: boolean) => void;
  addItem: (product: ProductDto, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
};

const EMPTY_CART: CartDto = {
  items: [],
  subtotalCents: 0,
  totalQuantity: 0,
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const userId = session?.user?.id ?? null;

  const [cart, setCart] = useState<CartDto>(EMPTY_CART);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const lastMergedUserIdRef = useRef<string | null>(null);

  const loadCart = useCallback(async () => {
    if (isSessionPending) {
      return;
    }

    setIsLoading(true);
    try {
      if (!userId) {
        lastMergedUserIdRef.current = null;
        setCart(buildCartFromItems(readGuestItems()));
        return;
      }

      const guestItems = readGuestItems();
      if (guestItems.length > 0 && lastMergedUserIdRef.current !== userId) {
        const merged = await apiFetch("/api/cart/merge", cartDtoSchema, {
          method: "POST",
          body: JSON.stringify({
            items: guestItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
          }),
        });
        writeGuestItems([]);
        lastMergedUserIdRef.current = userId;
        setCart(merged);
        return;
      }

      lastMergedUserIdRef.current = userId;
      const serverCart = await apiFetch("/api/cart", cartDtoSchema);
      setCart(serverCart);
    } catch {
      if (!userId) {
        setCart(buildCartFromItems(readGuestItems()));
      }
    } finally {
      setIsLoading(false);
    }
  }, [isSessionPending, userId]);

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  const addItem = useCallback(
    async (product: ProductDto, quantity = 1) => {
      if (!product.active || !product.requiresShipping || product.stock < 1) {
        toast.error("Produto indisponível no momento.");
        return;
      }

      setIsMutating(true);
      try {
        if (!userId) {
          const existing = readGuestItems();
          const currentItem = existing.find((item) => item.productId === product.id);
          const requestedQuantity = (currentItem?.quantity ?? 0) + quantity;
          const nextQuantity = Math.min(product.stock, requestedQuantity);
          const updated = currentItem
            ? existing.map((item) =>
                item.productId === product.id
                  ? { ...item, quantity: nextQuantity, product }
                  : item,
              )
            : [...existing, { productId: product.id, quantity: nextQuantity, product }];
          writeGuestItems(updated);
          setCart(buildCartFromItems(updated));
          setDrawerOpen(true);
          toast.success(`${product.name} adicionado ao carrinho`);
          return;
        }

        const updatedCart = await apiFetch("/api/cart/items", cartDtoSchema, {
          method: "POST",
          body: JSON.stringify({ productId: product.id, quantity }),
        });
        setCart(updatedCart);
        setDrawerOpen(true);
        toast.success(`${product.name} adicionado ao carrinho`);
      } catch (error) {
        const message =
          error instanceof ApiError ? error.message : "Não foi possível adicionar ao carrinho.";
        toast.error(message);
      } finally {
        setIsMutating(false);
      }
    },
    [userId],
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      setIsMutating(true);
      try {
        if (!userId) {
          const existing = readGuestItems();
          const updated =
            quantity <= 0
              ? existing.filter((item) => item.productId !== productId)
              : existing.map((item) =>
                  item.productId === productId
                  ? {
                      ...item,
                      quantity: Math.min(item.product.stock, quantity),
                    }
                    : item,
                );
          writeGuestItems(updated);
          setCart(buildCartFromItems(updated));
          return;
        }

        const updatedCart = await apiFetch(`/api/cart/items/${productId}`, cartDtoSchema, {
          method: "PATCH",
          body: JSON.stringify({ quantity }),
        });
        setCart(updatedCart);
      } catch (error) {
        const message =
          error instanceof ApiError ? error.message : "Erro ao atualizar quantidade.";
        toast.error(message);
      } finally {
        setIsMutating(false);
      }
    },
    [userId],
  );

  const removeItem = useCallback(
    async (productId: string) => {
      setIsMutating(true);
      try {
        if (!userId) {
          const updated = readGuestItems().filter((item) => item.productId !== productId);
          writeGuestItems(updated);
          setCart(buildCartFromItems(updated));
          return;
        }

        const updatedCart = await apiFetch(`/api/cart/items/${productId}`, cartDtoSchema, {
          method: "DELETE",
        });
        setCart(updatedCart);
      } catch (error) {
        const message =
          error instanceof ApiError ? error.message : "Erro ao remover item do carrinho.";
        toast.error(message);
      } finally {
        setIsMutating(false);
      }
    },
    [userId],
  );

  const clearCart = useCallback(async () => {
    setIsMutating(true);
    try {
      writeGuestItems([]);
      if (!userId) {
        setCart(EMPTY_CART);
        return;
      }

      const cleared = await apiFetch("/api/cart", cartDtoSchema, {
        method: "DELETE",
      });
      setCart(cleared);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setIsMutating(false);
    }
  }, [userId]);

  return (
    <CartContext.Provider
      value={{
        cart,
        isLoading,
        isMutating,
        isDrawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
        setDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart: loadCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart deve ser utilizado dentro de CartProvider.");
  }
  return context;
}
