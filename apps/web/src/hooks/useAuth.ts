"use client";
import { useCallback } from "react";
import type { LocalUser } from "@/lib/local-auth";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { localApi, broadcastAuthChange } from "@/lib/local-api";

export function useAuth() {
  const { user, loading, setAuth } = useAuthStore();
  const authenticate = useCallback(
    async (path: string, details: object) => {
      try {
        const { user } = await localApi<{ user: LocalUser }>("auth/" + path, "POST", details);
        useCartStore.getState().reset();
        await useCartStore.getState().fetchCart(user.id);
        setAuth(user);
        broadcastAuthChange();
        return { error: null };
      } catch (error) {
        return { error: error instanceof Error ? error : new Error("Authentication failed.") };
      }
    },
    [setAuth],
  );
  const signIn = useCallback(
    (email: string, password: string) => authenticate("login", { email, password }),
    [authenticate],
  );
  const signUp = useCallback(
    async (email: string, password: string, name: string) => ({
      ...(await authenticate("register", { email, password, name })),
      confirmationRequired: false,
    }),
    [authenticate],
  );
  const signOut = useCallback(async () => {
    await localApi("auth/logout", "POST", {});
    useCartStore.getState().reset();
    setAuth(null);
    broadcastAuthChange();
  }, [setAuth]);
  return { user, session: user, loading, signIn, signUp, signOut };
}
