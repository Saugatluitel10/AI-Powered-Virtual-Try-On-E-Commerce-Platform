"use client";
import { create } from "zustand";
import {
  localApi,
  broadcastCartChange,
  broadcastCatalogueChange,
  LocalApiError,
} from "@/lib/local-api";

export interface LocalCartItem {
  productId: string;
  productName: string;
  productImage: string | null;
  brandName: string | null;
  size: string;
  quantity: number;
  unitPrice: number;
  currency: string;
}
interface CartState {
  items: LocalCartItem[];
  isLoading: boolean;
  error: string;
  addItem: (item: LocalCartItem) => Promise<boolean>;
  removeItem: (productId: string, size: string) => Promise<boolean>;
  updateQuantity: (productId: string, size: string, quantity: number) => Promise<boolean>;
  addToServer: (productId: string, size: string, quantity?: number) => Promise<void>;
  reset: () => void;
  fetchCart: (accountId?: string) => Promise<void>;
  getItems: () => LocalCartItem[];
  getSubtotal: () => number;
  getItemCount: () => number;
}
let epoch = 0;
let refreshPending = false;
export const useCartStore = create<CartState>()((set, get) => {
  async function change(
    action: "add" | "set" | "remove",
    productId: string,
    size: string,
    quantity = 1,
  ) {
    if (get().isLoading) return false;
    const generation = epoch;
    set({ isLoading: true, error: "" });
    try {
      const { items } = await localApi<{ items: LocalCartItem[] }>("cart", "POST", {
        action,
        productId,
        size,
        quantity,
      });
      if (generation !== epoch) return false;
      set({ items });
      broadcastCartChange();
      return true;
    } catch (error) {
      if (generation === epoch) {
        set({ error: (error as Error).message });
        if (error instanceof LocalApiError && error.status === 409) broadcastCatalogueChange();
      }
      return false;
    } finally {
      if (generation === epoch) finish();
    }
  }
  function finish() {
    set({ isLoading: false });
    if (refreshPending) {
      refreshPending = false;
      void get().fetchCart();
    }
  }
  return {
    items: [],
    isLoading: false,
    error: "",
    reset: () => {
      epoch++;
      refreshPending = false;
      set({ items: [], isLoading: false, error: "" });
    },
    addItem: (item) => change("add", item.productId, item.size, item.quantity),
    removeItem: (id, size) => change("remove", id, size),
    updateQuantity: (id, size, quantity) => change("set", id, size, quantity),
    addToServer: async (id, size, quantity = 1) => {
      if (!(await change("add", id, size, quantity)))
        throw new Error(get().error || "Cart unavailable.");
    },
    fetchCart: async (accountId) => {
      if (get().isLoading) {
        refreshPending = true;
        return;
      }
      const generation = epoch;
      set({ isLoading: true, error: "" });
      try {
        const { items } = await localApi<{ items: LocalCartItem[] }>(
          "cart",
          "GET",
          undefined,
          accountId,
        );
        if (generation === epoch) set({ items });
      } catch (error) {
        if (generation === epoch) set({ error: (error as Error).message });
      } finally {
        if (generation === epoch) finish();
      }
    },
    getItems: () => get().items,
    getSubtotal: () => get().items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
    getItemCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
  };
});
