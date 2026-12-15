"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { CartItem, Customer, Product } from "@/types";
import { unitPriceFor } from "@/lib/pricing";

type Overlay = "cart" | "auth" | "track" | "wishlist" | null;

interface ShopState {
  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  addToCart: (product: Product, size?: string, quantity?: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  updateQuantity: (productId: string, size: string, quantity: number) => void;
  clearCart: () => void;

  /** Ids of the saved products — cheap to check from every product card. */
  wishlist: string[];
  /** The saved products themselves, oldest first, for the wishlist drawer. */
  wishlistItems: Product[];
  toggleWishlist: (product: Product) => void;
  isWishlisted: (productId: string) => boolean;

  overlay: Overlay;
  openOverlay: (overlay: Exclude<Overlay, null>) => void;
  closeOverlay: () => void;

  quickView: Product | null;
  setQuickView: (product: Product | null) => void;

  /** Logged-in customer; `null` for guests, `undefined` while still loading. */
  customer: Customer | null | undefined;
  /**
   * Called by the auth modal after a successful login/register. Returns true
   * when it resumed a shopping action that was waiting on login.
   */
  onAuthenticated: (customer: Customer) => boolean;
  logout: () => Promise<void>;
  /** Runs `action` now if logged in, otherwise opens login and runs it after. */
  requireAuth: (action: () => void) => void;
}

const ShopContext = createContext<ShopState | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [quickView, setQuickView] = useState<Product | null>(null);
  const [customer, setCustomer] = useState<Customer | null | undefined>(undefined);
  const pendingAction = useRef<(() => void) | null>(null);

  /* Restore the session on first load. */
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setCustomer(data.customer ?? null);
      })
      .catch(() => {
        if (!cancelled) setCustomer(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const requireAuth = useCallback(
    (action: () => void) => {
      if (customer) {
        action();
        return;
      }
      pendingAction.current = action;
      setQuickView(null);
      setOverlay("auth");
    },
    [customer],
  );

  const onAuthenticated = useCallback((next: Customer) => {
    setCustomer(next);
    const action = pendingAction.current;
    pendingAction.current = null;
    if (!action) return false;
    action();
    return true;
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    pendingAction.current = null;
    setCustomer(null);
    setCart([]);
    setOverlay(null);
  }, []);

  const addItem = useCallback(
    (product: Product, size?: string, quantity = 1) => {
      const chosen = size ?? product.sizes[0] ?? "Free Size";
      setCart((prev) => {
        const match = prev.find(
          (item) => item.product.id === product.id && item.size === chosen,
        );
        if (match) {
          return prev.map((item) =>
            item === match
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          );
        }
        return [...prev, { product, size: chosen, quantity }];
      });
      setOverlay("cart");
    },
    [],
  );

  /* Shopping requires an account: guests are asked to log in first, then the item is added. */
  const addToCart = useCallback(
    (product: Product, size?: string, quantity = 1) =>
      requireAuth(() => addItem(product, size, quantity)),
    [requireAuth, addItem],
  );

  const removeFromCart = useCallback((productId: string, size: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.product.id === productId && item.size === size),
      ),
    );
  }, []);

  const updateQuantity = useCallback(
    (productId: string, size: string, quantity: number) => {
      setCart((prev) =>
        quantity <= 0
          ? prev.filter(
              (item) => !(item.product.id === productId && item.size === size),
            )
          : prev.map((item) =>
              item.product.id === productId && item.size === size
                ? { ...item, quantity }
                : item,
            ),
      );
    },
    [],
  );

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback((product: Product) => {
    setWishlistItems((prev) =>
      prev.some((item) => item.id === product.id)
        ? prev.filter((item) => item.id !== product.id)
        : [...prev, product],
    );
  }, []);

  const wishlist = useMemo(() => wishlistItems.map((item) => item.id), [wishlistItems]);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist],
  );

  const openOverlay = useCallback(
    (next: Exclude<Overlay, null>) => setOverlay(next),
    [],
  );
  const closeOverlay = useCallback(() => {
    pendingAction.current = null;
    setOverlay(null);
  }, []);

  /* Lock body scroll while a drawer or modal is open. */
  useEffect(() => {
    const locked = overlay !== null || quickView !== null;
    document.body.style.overflow = locked ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [overlay, quickView]);

  /* Escape closes whatever is on top. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (quickView) setQuickView(null);
      else {
        pendingAction.current = null;
        setOverlay(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quickView]);

  const cartCount = useMemo(
    () => cart.reduce((total, item) => total + item.quantity, 0),
    [cart],
  );

  const subtotal = useMemo(
    () => cart.reduce((total, item) => total + unitPriceFor(item.product, item.size) * item.quantity, 0),
    [cart],
  );

  const value = useMemo<ShopState>(
    () => ({
      cart,
      cartCount,
      subtotal,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      wishlist,
      wishlistItems,
      toggleWishlist,
      isWishlisted,
      overlay,
      openOverlay,
      closeOverlay,
      quickView,
      setQuickView,
      customer,
      onAuthenticated,
      logout,
      requireAuth,
    }),
    [
      cart,
      cartCount,
      subtotal,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      wishlist,
      wishlistItems,
      toggleWishlist,
      isWishlisted,
      overlay,
      openOverlay,
      closeOverlay,
      quickView,
      customer,
      onAuthenticated,
      logout,
      requireAuth,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopState {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error("useShop must be used inside <ShopProvider>");
  }
  return context;
}
