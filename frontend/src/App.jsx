import React, { useCallback, useEffect, useState } from "react";
import {
  authLogout,
  fetchAuthMe,
  fetchFilters,
  fetchShirts,
  formatPrice,
  getAuthToken,
  setAuthToken,
} from "./api";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CatalogSection from "./components/CatalogSection";
import CraftSection from "./components/CraftSection";
import ShirtModal from "./components/ShirtModal";
import CartDrawer from "./components/CartDrawer";
import CheckoutModal from "./components/CheckoutModal";
import OrderLookupModal from "./components/OrderLookupModal";
import WishlistModal from "./components/WishlistModal";
import AuthModal from "./components/AuthModal";
import CustomerAccountModal from "./components/CustomerAccountModal";
import AdminDashboard from "./components/AdminDashboard";
import Footer from "./components/Footer";

const INITIAL_FILTERS = {
  category: "All",
  fit: "All",
  size: "All",
  search: "",
  sort: "featured",
};

function isAccountHash(hash) {
  return hash === "#admin" || hash === "#seller" || hash === "#login" || hash === "#account";
}

export default function App() {
  const [shirts, setShirts] = useState([]);
  const [filtersMeta, setFiltersMeta] = useState({ categories: [], fits: [], sizes: [] });
  const [activeFilters, setActiveFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [inspectedShirt, setInspectedShirt] = useState(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);

  const [authUser, setAuthUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(() => !getAuthToken());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [customerAccountOpen, setCustomerAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const [lastOrderNumber, setLastOrderNumber] = useState("");
  const [toast, setToast] = useState("");

  const [bag, setBag] = useState(() => {
    try {
      const saved = localStorage.getItem("pathroze_bag");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      const saved = localStorage.getItem("pathroze_wishlist");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("pathroze_bag", JSON.stringify(bag));
    } catch {
      // Ignore storage failures
    }
  }, [bag]);

  useEffect(() => {
    try {
      localStorage.setItem("pathroze_wishlist", JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage failures
    }
  }, [wishlistIds]);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(window.__pathrozeToastTimer);
    window.__pathrozeToastTimer = window.setTimeout(() => setToast(""), 3200);
  }, []);

  const loadShirts = useCallback(async (filters) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchShirts(filters);
      setShirts(data);
    } catch (err) {
      setError(err.message || "Unable to load shirts from backend.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCatalogAndFilters = useCallback(() => {
    fetchFilters()
      .then((meta) => setFiltersMeta(meta))
      .catch(() => {});
    loadShirts(activeFilters);
  }, [activeFilters, loadShirts]);

  useEffect(() => {
    fetchFilters()
      .then((meta) => setFiltersMeta(meta))
      .catch(() => {});
  }, []);

  // Restore signed-in seller or customer session on startup
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setAuthChecked(true);
      if (isAccountHash(window.location.hash)) {
        setAuthModalOpen(true);
      }
      return;
    }

    fetchAuthMe()
      .then((account) => {
        setAuthUser(account);
        if (window.location.hash === "#admin" || window.location.hash === "#seller") {
          if (account.role === "seller") {
            setAdminOpen(true);
          } else {
            setCustomerAccountOpen(true);
          }
        } else if (window.location.hash === "#account") {
          if (account.role === "customer") setCustomerAccountOpen(true);
          else setAdminOpen(true);
        }
      })
      .catch(() => {
        setAuthToken("");
        setAuthUser(null);
        if (isAccountHash(window.location.hash)) {
          setAuthModalOpen(true);
        }
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadShirts(activeFilters);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [activeFilters, loadShirts]);

  const handleChangeFilter = (key, value) => {
    if (key === "RESET") {
      setActiveFilters(INITIAL_FILTERS);
      return;
    }
    setActiveFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddToBag = (shirt, size, quantity) => {
    const variant = shirt.variants.find((v) => v.size === size);
    if (!variant || variant.stock_qty <= 0) return;

    setBag((prev) => {
      const existing = prev.find((item) => item.shirtId === shirt.id && item.size === size);
      if (existing) {
        const nextQty = Math.min(variant.stock_qty, existing.quantity + quantity);
        return prev.map((item) =>
          item.shirtId === shirt.id && item.size === size
            ? { ...item, quantity: nextQty, maxStock: variant.stock_qty }
            : item
        );
      }
      return [
        ...prev,
        {
          shirtId: shirt.id,
          slug: shirt.slug,
          name: shirt.name,
          size,
          quantity: Math.min(variant.stock_qty, quantity),
          maxStock: variant.stock_qty,
          priceCents: shirt.price_cents,
          imageUrl: shirt.image_url,
          colorName: shirt.color_name,
        },
      ];
    });
    showToast(`Added ${shirt.name} (${size}) to your bag`);
    setBagOpen(true);
  };

  const handleUpdateQty = (shirtId, size, nextQty) => {
    if (nextQty <= 0) {
      handleRemoveItem(shirtId, size);
      return;
    }
    setBag((prev) =>
      prev.map((item) =>
        item.shirtId === shirtId && item.size === size
          ? { ...item, quantity: Math.min(item.maxStock, nextQty) }
          : item
      )
    );
  };

  const handleRemoveItem = (shirtId, size) => {
    setBag((prev) => prev.filter((item) => !(item.shirtId === shirtId && item.size === size)));
  };

  const handleToggleWishlist = useCallback(
    (shirtId) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(shirtId);
        showToast(exists ? "Removed from saved shirts" : "Saved shirt to your wishlist");
        return exists ? prev.filter((id) => id !== shirtId) : [...prev, shirtId];
      });
    },
    [showToast]
  );

  const handleOrderComplete = (order) => {
    setBag([]);
    setLastOrderNumber(order.order_number);
    loadShirts(activeFilters);
  };

  const handleOpenShirt = useCallback((shirt) => {
    setInspectedShirt(shirt);
    if (window.location.hash !== `#shirt/${shirt.slug}`) {
      window.history.pushState({ shirtSlug: shirt.slug }, "", `#shirt/${shirt.slug}`);
    }
  }, []);

  const handleCloseShirt = useCallback(() => {
    setInspectedShirt(null);
    if (window.location.hash.startsWith("#shirt/")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  const handleOpenAccount = useCallback(() => {
    if (!authUser) {
      setAuthModalOpen(true);
      return;
    }
    if (authUser.role === "seller") {
      setAdminOpen(true);
      if (window.location.hash !== "#admin") {
        window.history.pushState({ admin: true }, "", "#admin");
      }
    } else {
      setCustomerAccountOpen(true);
    }
  }, [authUser]);

  const handleCloseAdmin = useCallback(() => {
    setAdminOpen(false);
    if (isAccountHash(window.location.hash)) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  const handleAuthSuccess = useCallback(
    (account) => {
      setAuthUser({
        role: account.role,
        account_id: account.account_id,
        display_name: account.display_name,
        email: account.email || null,
      });
      setAuthModalOpen(false);

      if (account.role === "seller") {
        setAdminOpen(true);
        if (window.location.hash !== "#admin") {
          window.history.pushState({ admin: true }, "", "#admin");
        }
        showToast(`Welcome back, ${account.display_name}`);
      } else {
        setAdminOpen(false);
        if (isAccountHash(window.location.hash)) {
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        }
        showToast(`Signed in as ${account.display_name}`);
      }
    },
    [showToast]
  );

  const handleLogout = useCallback(async () => {
    await authLogout();
    setAuthUser(null);
    setAdminOpen(false);
    setCustomerAccountOpen(false);
    if (isAccountHash(window.location.hash)) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    showToast("Signed out");
  }, [showToast]);

  const handleAuthExpired = useCallback(() => {
    setAuthToken("");
    setAuthUser(null);
    setAdminOpen(false);
    setCustomerAccountOpen(false);
    setAuthModalOpen(true);
    showToast("Session expired — please sign in again");
  }, [showToast]);

  useEffect(() => {
    const onPopState = () => {
      if (!window.location.hash.startsWith("#shirt/")) {
        setInspectedShirt(null);
      }
      if (isAccountHash(window.location.hash)) {
        if (authUser?.role === "seller") {
          setAdminOpen(true);
        } else if (authUser?.role === "customer") {
          setCustomerAccountOpen(true);
        } else if (authChecked) {
          setAuthModalOpen(true);
        }
      } else {
        setAdminOpen(false);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [authUser, authChecked]);

  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);
  const bagSubtotalCents = bag.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const wishlistShirts = shirts.filter((s) => wishlistIds.includes(s.id));
  const anyModalOpen = Boolean(
    inspectedShirt ||
      bagOpen ||
      wishlistOpen ||
      checkoutOpen ||
      lookupOpen ||
      adminOpen ||
      authModalOpen ||
      customerAccountOpen
  );

  return (
    <div className="app-shell">
      <Navbar
        bagCount={bagCount}
        wishlistCount={wishlistIds.length}
        authUser={authUser}
        searchQuery={activeFilters.search}
        onSelectCategory={(category) => handleChangeFilter("category", category)}
        onSearchChange={(value) => handleChangeFilter("search", value)}
        onOpenBag={() => setBagOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenAccount={handleOpenAccount}
      />

      <main>
        <Hero
          shirtCount={shirts.length || 5}
          onOpenOrderLookup={() => setLookupOpen(true)}
        />

        <CatalogSection
          shirts={shirts}
          filtersMeta={filtersMeta}
          activeFilters={activeFilters}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onChangeFilter={handleChangeFilter}
          loading={loading}
          error={error}
          onInspectShirt={handleOpenShirt}
          onAddToBag={handleAddToBag}
        />

        <CraftSection />
      </main>

      <Footer
        authUser={authUser}
        onOpenOrderLookup={() => setLookupOpen(true)}
        onOpenAccount={handleOpenAccount}
        onNotify={showToast}
      />

      {bagCount > 0 && !anyModalOpen && (
        <div className="mobile-sticky-bag">
          <button
            type="button"
            className="mobile-sticky-bag-btn"
            onClick={() => setBagOpen(true)}
          >
            <span>
              View Shirt Bag · <strong>{bagCount}</strong> {bagCount === 1 ? "item" : "items"}
            </span>
            <span>{formatPrice(bagSubtotalCents)} →</span>
          </button>
        </div>
      )}

      <ShirtModal
        shirt={inspectedShirt}
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
        onClose={handleCloseShirt}
        onAddToBag={handleAddToBag}
      />

      <CartDrawer
        isOpen={bagOpen}
        items={bag}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          setBagOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <WishlistModal
        isOpen={wishlistOpen}
        shirts={wishlistShirts}
        onClose={() => setWishlistOpen(false)}
        onInspectShirt={handleOpenShirt}
        onToggleWishlist={handleToggleWishlist}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        items={bag}
        currentUser={authUser}
        onClose={() => setCheckoutOpen(false)}
        onOrderComplete={handleOrderComplete}
      />

      <OrderLookupModal
        isOpen={lookupOpen}
        onClose={() => setLookupOpen(false)}
        lastOrderNumber={lastOrderNumber}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          if (isAccountHash(window.location.hash)) {
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
          }
        }}
        onSuccess={handleAuthSuccess}
      />

      <CustomerAccountModal
        isOpen={customerAccountOpen}
        customer={authUser}
        onClose={() => setCustomerAccountOpen(false)}
        onLogout={handleLogout}
      />

      <AdminDashboard
        isOpen={adminOpen}
        seller={authUser?.role === "seller" ? authUser : null}
        onClose={handleCloseAdmin}
        onCatalogUpdated={refreshCatalogAndFilters}
        onLogout={handleLogout}
        onAuthExpired={handleAuthExpired}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
