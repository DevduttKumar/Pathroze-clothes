import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Edit3,
  ImagePlus,
  LogOut,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
} from "lucide-react";
import {
  adminCreateShirt,
  adminDeleteShirt,
  adminUpdateOrderStatus,
  adminUpdateShirt,
  fetchAdminOverview,
  fetchShirts,
  formatPrice,
  uploadShirtImage,
} from "../api";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const CATEGORY_SUGGESTIONS = ["Dress", "Oxford", "Linen", "Overshirt", "Chambray", "Resort", "Festive"];
const FIT_SUGGESTIONS = ["Tailored", "Relaxed", "Boxy", "Slim"];
const COLLAR_SUGGESTIONS = [
  "Architectural Spread",
  "Soft-Roll Button-Down",
  "Open Camp Collar",
  "Mandarin Collar",
  "Classic Point Collar",
  "Cuban Collar",
];
const BADGE_OPTIONS = ["", "New Arrival", "Bestseller", "Summer Essential", "Craft Edition", "Festive", "Limited"];

function emptyForm() {
  return {
    name: "",
    subtitle: "",
    description: "",
    price_rupees: "3499",
    fabric: "100% Pure Cotton",
    fit: "Tailored",
    collar_style: "Architectural Spread",
    color_name: "Ivory White",
    color_hex: "#F3EFE6",
    category: "Dress",
    image_url: "",
    is_featured: true,
    badge: "New Arrival",
    stock: { XS: 5, S: 10, M: 12, L: 10, XL: 6, XXL: 4 },
  };
}

export default function AdminDashboard({
  isOpen,
  seller,
  onClose,
  onCatalogUpdated,
  onLogout,
  onAuthExpired,
}) {
  const [activeTab, setActiveTab] = useState("form"); // "form" | "catalog" | "orders"
  const [shirts, setShirts] = useState([]);
  const [overview, setOverview] = useState({
    total_shirts: 0,
    total_stock_units: 0,
    low_stock_variants: 0,
    total_orders: 0,
    total_revenue_cents: 0,
    subscriber_count: 0,
    recent_orders: [],
  });
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const [shirtsData, overviewData] = await Promise.all([
        fetchShirts({ sort: "newest" }),
        fetchAdminOverview(),
      ]);
      setShirts(shirtsData);
      setOverview(overviewData);
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [onAuthExpired]);

  useEffect(() => {
    if (!isOpen || !seller) return;
    setFeedback({ type: "", text: "" });
    refreshData();
  }, [isOpen, seller, refreshData]);

  if (!isOpen || !seller) return null;

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await uploadShirtImage(file);
      setForm((prev) => ({ ...prev, image_url: res.image_url }));
      setFeedback({ type: "success", text: "Shirt photo uploaded! Fill details below and publish." });
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setFeedback({ type: "error", text: err.message });
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleStartNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFeedback({ type: "", text: "" });
    setActiveTab("form");
  };

  const handleEditShirt = (shirt) => {
    const stockMap = { XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0 };
    shirt.variants.forEach((v) => {
      stockMap[v.size] = v.stock_qty;
    });
    setEditingId(shirt.id);
    setForm({
      name: shirt.name,
      subtitle: shirt.subtitle,
      description: shirt.description,
      price_rupees: String(Math.round(shirt.price_cents / 100)),
      fabric: shirt.fabric,
      fit: shirt.fit,
      collar_style: shirt.collar_style,
      color_name: shirt.color_name,
      color_hex: shirt.color_hex,
      category: shirt.category,
      image_url: shirt.image_url,
      is_featured: Boolean(shirt.is_featured),
      badge: shirt.badge || "",
      stock: stockMap,
    });
    setFeedback({ type: "", text: "" });
    setActiveTab("form");
  };

  const handleFillAllSizes = (qty) => {
    setForm((prev) => ({
      ...prev,
      stock: { XS: qty, S: qty, M: qty, L: qty, XL: qty, XXL: qty },
    }));
  };

  const handleSaveShirt = async (e) => {
    e.preventDefault();
    if (!form.image_url.trim()) {
      setFeedback({ type: "error", text: "Please upload a shirt photo first." });
      return;
    }

    const rupees = Number(form.price_rupees);
    if (!Number.isFinite(rupees) || rupees < 100) {
      setFeedback({ type: "error", text: "Please enter a valid price in Rupees (₹100 or more)." });
      return;
    }

    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const payload = {
        ...form,
        price_rupees: Math.round(rupees),
        badge: form.badge || null,
      };
      if (editingId) {
        await adminUpdateShirt(editingId, payload);
        setFeedback({ type: "success", text: `Updated "${form.name}" in your store.` });
      } else {
        await adminCreateShirt(payload);
        setFeedback({
          type: "success",
          text: `"${form.name}" is now live on Pathroze Clothes!`,
        });
        setForm(emptyForm());
      }
      setEditingId(null);
      await refreshData();
      onCatalogUpdated();
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteShirt = async (shirtId) => {
    setFeedback({ type: "", text: "" });
    try {
      await adminDeleteShirt(shirtId);
      setConfirmDeleteId(null);
      setFeedback({ type: "success", text: "Shirt removed from catalog." });
      await refreshData();
      onCatalogUpdated();
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setFeedback({ type: "error", text: err.message });
      setConfirmDeleteId(null);
    }
  };

  const handleOrderStatusChange = async (orderNumber, status) => {
    try {
      await adminUpdateOrderStatus(orderNumber, status);
      setFeedback({ type: "success", text: `Order ${orderNumber} marked as ${status}.` });
      await refreshData();
    } catch (err) {
      if (err.status === 401) {
        onAuthExpired();
        return;
      }
      setFeedback({ type: "error", text: err.message });
    }
  };

  const previewPricePaise = Math.max(0, Number(form.price_rupees || 0)) * 100;

  return (
    <div className="admin-fullscreen" role="dialog" aria-modal="true" aria-label="Seller Studio">
      <header className="product-page-header">
        <button type="button" className="product-back-btn" onClick={onClose}>
          <ArrowLeft size={16} />
          <span>View Live Store</span>
        </button>

        <div className="product-page-crumb">
          <span>PATHROZE</span>
          <span aria-hidden="true">·</span>
          <span>Seller Studio · {seller.display_name}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" className="btn-primary" style={{ minHeight: 38, padding: "0 14px" }} onClick={handleStartNew}>
            <Plus size={15} />
            <span>New Shirt</span>
          </button>
          <button
            type="button"
            className="btn-outline"
            style={{ minHeight: 38, padding: "0 12px" }}
            onClick={onLogout}
            title="Sign out of Seller Studio"
          >
            <LogOut size={14} />
            <span className="bag-label">Sign Out</span>
          </button>
        </div>
      </header>

      <div className="admin-container">
        {/* Top Overview KPIs */}
        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <span className="spec-label">Shirts Live</span>
            <strong className="admin-kpi-value">{overview.total_shirts}</strong>
            <span className="admin-kpi-sub">Active in store</span>
          </div>
          <div className="admin-kpi-card">
            <span className="spec-label">Total Inventory</span>
            <strong className="admin-kpi-value">{overview.total_stock_units}</strong>
            <span className="admin-kpi-sub">
              {overview.low_stock_variants > 0
                ? `${overview.low_stock_variants} size(s) running low`
                : "All sizes healthy"}
            </span>
          </div>
          <div className="admin-kpi-card">
            <span className="spec-label">Customer Orders</span>
            <strong className="admin-kpi-value">{overview.total_orders}</strong>
            <span className="admin-kpi-sub">{overview.subscriber_count} list subscribers</span>
          </div>
          <div className="admin-kpi-card">
            <span className="spec-label">Total Sales</span>
            <strong className="admin-kpi-value">{formatPrice(overview.total_revenue_cents)}</strong>
            <span className="admin-kpi-sub">INR incl. GST</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="admin-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "form"}
            className={`admin-tab-btn ${activeTab === "form" ? "active" : ""}`}
            onClick={() => setActiveTab("form")}
          >
            <Upload size={15} />
            <span>{editingId ? "Edit Shirt" : "Upload New Shirt"}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "catalog"}
            className={`admin-tab-btn ${activeTab === "catalog" ? "active" : ""}`}
            onClick={() => setActiveTab("catalog")}
          >
            <ShoppingBag size={15} />
            <span>Manage Shirts ({shirts.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "orders"}
            className={`admin-tab-btn ${activeTab === "orders" ? "active" : ""}`}
            onClick={() => setActiveTab("orders")}
          >
            <Package size={15} />
            <span>Customer Orders ({overview.total_orders})</span>
          </button>
        </div>

        {feedback.text && (
          <div
            className={feedback.type === "error" ? "alert-error" : "alert-success"}
            style={{ marginBottom: 18 }}
          >
            {feedback.text}
          </div>
        )}

        {/* TAB 1: UPLOAD / EDIT SHIRT */}
        {activeTab === "form" && (
          <div className="admin-builder-grid">
            <form className="admin-form-card" onSubmit={handleSaveShirt}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
                <div>
                  <h2 className="section-title" style={{ fontSize: 28 }}>
                    {editingId ? "Edit Shirt Details" : "Add a New Shirt"}
                  </h2>
                  <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--ink-muted)" }}>
                    Upload a photo from your phone or computer, set your price in ₹, and publish.
                  </p>
                </div>
                {editingId && (
                  <button type="button" className="btn-outline" onClick={handleStartNew}>
                    Cancel Edit
                  </button>
                )}
              </div>

              {/* Step 1: Photo Upload */}
              <div className="admin-step-box">
                <div className="form-label" style={{ marginBottom: 8 }}>
                  1. Shirt Photo
                </div>
                <label className="upload-dropzone">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageSelect}
                    hidden
                  />
                  <ImagePlus size={26} color="var(--accent)" />
                  <div>
                    <strong>
                      {uploadingImage
                        ? "Uploading photo..."
                        : form.image_url
                          ? "Tap to replace shirt photo"
                          : "Tap to upload shirt photo from device"}
                    </strong>
                    <div style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 2 }}>
                      Supports JPG, PNG, or WEBP (max 8 MB)
                    </div>
                  </div>
                </label>
              </div>

              {/* Step 2: Basic Details & INR Price */}
              <div className="form-grid" style={{ marginTop: 18 }}>
                <div className="form-group full">
                  <label className="form-label" htmlFor="adm-name">
                    2. Shirt Name
                  </label>
                  <input
                    id="adm-name"
                    required
                    className="input-field"
                    placeholder="e.g. No. 06 Lucknow Chikankari Poplin"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>

                <div className="form-group full">
                  <label className="form-label" htmlFor="adm-sub">
                    Short Tagline
                  </label>
                  <input
                    id="adm-sub"
                    required
                    className="input-field"
                    placeholder="e.g. Hand-finished breathable summer cotton"
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="adm-price">
                    Price in Rupees (₹)
                  </label>
                  <input
                    id="adm-price"
                    type="number"
                    min={100}
                    max={500000}
                    required
                    className="input-field"
                    value={form.price_rupees}
                    onChange={(e) => setForm({ ...form, price_rupees: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="adm-cat">
                    Category
                  </label>
                  <select
                    id="adm-cat"
                    className="select-field"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {CATEGORY_SUGGESTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="adm-fit">
                    Fit
                  </label>
                  <select
                    id="adm-fit"
                    className="select-field"
                    value={form.fit}
                    onChange={(e) => setForm({ ...form, fit: e.target.value })}
                  >
                    {FIT_SUGGESTIONS.map((fit) => (
                      <option key={fit} value={fit}>
                        {fit}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="adm-collar">
                    Collar Style
                  </label>
                  <select
                    id="adm-collar"
                    className="select-field"
                    value={form.collar_style}
                    onChange={(e) => setForm({ ...form, collar_style: e.target.value })}
                  >
                    {COLLAR_SUGGESTIONS.map((collar) => (
                      <option key={collar} value={collar}>
                        {collar}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="adm-fabric">
                    Fabric
                  </label>
                  <input
                    id="adm-fabric"
                    required
                    className="input-field"
                    placeholder="e.g. 100% Pure Cotton"
                    value={form.fabric}
                    onChange={(e) => setForm({ ...form, fabric: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="adm-color-name">
                    Color Name &amp; Swatch
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="color"
                      aria-label="Pick shirt color"
                      value={form.color_hex}
                      onChange={(e) => setForm({ ...form, color_hex: e.target.value })}
                      className="color-picker-input"
                    />
                    <input
                      id="adm-color-name"
                      required
                      className="input-field"
                      placeholder="e.g. Ivory White"
                      value={form.color_name}
                      onChange={(e) => setForm({ ...form, color_name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="adm-badge">
                    Highlight Label (Optional)
                  </label>
                  <select
                    id="adm-badge"
                    className="select-field"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  >
                    {BADGE_OPTIONS.map((b) => (
                      <option key={b || "none"} value={b}>
                        {b || "No Badge"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ justifyContent: "flex-end" }}>
                  <label className="admin-checkbox-row">
                    <input
                      type="checkbox"
                      checked={form.is_featured}
                      onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                    />
                    <span>Feature near top of store</span>
                  </label>
                </div>

                <div className="form-group full">
                  <label className="form-label" htmlFor="adm-desc">
                    Shirt Description
                  </label>
                  <textarea
                    id="adm-desc"
                    required
                    rows={3}
                    className="textarea-field"
                    placeholder="Describe the weave, feel, stitching, and best occasions to wear this shirt..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>

              {/* Step 3: Per-Size Stock */}
              <div style={{ marginTop: 20 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <span className="form-label">3. Available Stock by Size</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="pill-btn"
                      onClick={() => handleFillAllSizes(10)}
                    >
                      Set All to 10
                    </button>
                    <button
                      type="button"
                      className="pill-btn"
                      onClick={() => handleFillAllSizes(0)}
                    >
                      Set All to 0
                    </button>
                  </div>
                </div>

                <div className="admin-size-stock-grid">
                  {SIZES.map((size) => (
                    <div key={size} className="admin-size-box">
                      <label htmlFor={`stock-${size}`}>{size}</label>
                      <input
                        id={`stock-${size}`}
                        type="number"
                        min={0}
                        max={9999}
                        value={form.stock[size] ?? 0}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            stock: {
                              ...prev.stock,
                              [size]: Math.max(0, parseInt(e.target.value || "0", 10) || 0),
                            },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ width: "100%", marginTop: 22 }}
                disabled={saving || uploadingImage}
              >
                <Check size={16} />
                {saving
                  ? "Saving to Store..."
                  : editingId
                    ? "Save Shirt Changes"
                    : "Publish Shirt to Store"}
              </button>
            </form>

            {/* Live Store Card Preview */}
            <aside className="admin-preview-col">
              <div className="spec-label" style={{ marginBottom: 10 }}>
                Live Customer Card Preview
              </div>
              <div className="shirt-card">
                <div className="shirt-media" style={{ cursor: "default" }}>
                  {form.image_url ? (
                    <img src={form.image_url} alt={form.name || "Shirt preview"} />
                  ) : (
                    <div className="admin-preview-empty">
                      <ImagePlus size={28} opacity={0.45} />
                      <span>Upload a photo to preview</span>
                    </div>
                  )}
                  {form.badge && <span className="shirt-badge">{form.badge}</span>}
                </div>
                <div className="shirt-body">
                  <div className="shirt-top-row">
                    <span className="shirt-category">
                      {form.category} · {form.fit} Fit
                    </span>
                    <span className="shirt-price">{formatPrice(previewPricePaise)}</span>
                  </div>
                  <h3 className="shirt-name" style={{ cursor: "default" }}>
                    {form.name || "Your Shirt Name"}
                  </h3>
                  <p className="shirt-subtitle">
                    {form.subtitle || "Short shirt subtitle appears here"}
                  </p>
                  <div className="shirt-specs-row">
                    <span className="color-dot" style={{ backgroundColor: form.color_hex }} />
                    <span>{form.color_name || "Color"}</span>
                    <span>·</span>
                    <span>{form.fabric || "Fabric"}</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: MANAGE SHIRTS */}
        {activeTab === "catalog" && (
          <div className="admin-list-stack">
            {loading ? (
              <p style={{ color: "var(--ink-muted)" }}>Loading shirts...</p>
            ) : (
              shirts.map((shirt) => {
                const totalUnits = shirt.variants.reduce((sum, v) => sum + v.stock_qty, 0);
                return (
                  <div key={shirt.id} className="admin-shirt-row">
                    <img src={shirt.image_url} alt={shirt.name} className="admin-row-thumb" />

                    <div className="admin-row-info">
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <strong>{shirt.name}</strong>
                        {shirt.badge && <span className="admin-mini-badge">{shirt.badge}</span>}
                      </div>
                      <div style={{ fontSize: 13, color: "var(--ink-muted)", marginTop: 2 }}>
                        {formatPrice(shirt.price_cents)} · {shirt.category} · {shirt.fit} Fit ·{" "}
                        {totalUnits} units total
                      </div>

                      <div className="admin-row-stock-pills">
                        {shirt.variants.map((v) => (
                          <span
                            key={v.id}
                            className={`admin-stock-pill ${
                              v.stock_qty === 0 ? "out" : v.stock_qty <= 4 ? "low" : ""
                            }`}
                          >
                            {v.size}: {v.stock_qty}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => handleEditShirt(shirt)}
                      >
                        <Edit3 size={14} />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteId === shirt.id ? (
                        <button
                          type="button"
                          className="btn-danger-solid"
                          onClick={() => handleDeleteShirt(shirt.id)}
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() => setConfirmDeleteId(shirt.id)}
                          aria-label={`Delete ${shirt.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: CUSTOMER ORDERS */}
        {activeTab === "orders" && (
          <div className="admin-list-stack">
            {overview.recent_orders.length === 0 ? (
              <div className="admin-form-card" style={{ textAlign: "center", padding: 40 }}>
                <p style={{ margin: 0, color: "var(--ink-muted)" }}>
                  No customer orders placed yet. Orders from checkout will appear here automatically.
                </p>
              </div>
            ) : (
              overview.recent_orders.map((order) => (
                <div key={order.id} className="admin-order-card">
                  <div className="admin-order-top">
                    <div>
                      <strong>{order.order_number}</strong>
                      <div style={{ fontSize: 13, color: "var(--ink-muted)" }}>
                        {order.customer_name} · {order.customer_email}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                        {order.shipping_address}, {order.city} — {order.postal_code} ({order.country})
                      </div>
                    </div>

                    <div className="admin-order-controls">
                      <strong style={{ fontSize: 16 }}>{formatPrice(order.total_cents)}</strong>
                      <select
                        className="select-field"
                        style={{ width: "auto", minWidth: 140 }}
                        value={order.status}
                        onChange={(e) => handleOrderStatusChange(order.order_number, e.target.value)}
                        aria-label={`Update status for ${order.order_number}`}
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="packed">Packed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>

                  <div className="admin-order-items">
                    {order.items.map((item) => (
                      <div key={item.id} className="summary-row" style={{ fontSize: 13, marginBottom: 4 }}>
                        <span>
                          {item.shirt_name} · Size {item.size} × {item.quantity}
                        </span>
                        <span>{formatPrice(item.unit_price_cents * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
