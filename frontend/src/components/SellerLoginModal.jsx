import React, { useState } from "react";
import { Eye, EyeOff, Lock, X } from "lucide-react";
import { sellerLogin } from "../api";

export default function SellerLoginModal({ isOpen, onClose, onSuccess }) {
  const [sellerId, setSellerId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const profile = await sellerLogin(sellerId, password);
      setPassword("");
      onSuccess(profile);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Seller Sign In"
      onClick={onClose}
    >
      <div className="modal-card modal-compact" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
          }}
        >
          <div>
            <span className="shirt-category">Private Access</span>
            <h2 className="section-title" style={{ fontSize: 28 }}>
              Seller Sign In
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: "0 0 18px", fontSize: 13, color: "var(--ink-muted)" }}>
          Sign in with your Seller ID to unlock Seller Studio, upload shirts, and manage orders.
        </p>

        {error && (
          <div className="alert-error" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="seller-login-id">
              Seller ID
            </label>
            <input
              id="seller-login-id"
              required
              autoComplete="username"
              className="input-field"
              placeholder="pathroze-seller"
              value={sellerId}
              onChange={(e) => setSellerId(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="seller-login-pw">
              Password
            </label>
            <div style={{ position: "relative" }}>
              <input
                id="seller-login-pw"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                className="input-field"
                style={{ paddingRight: 42 }}
                placeholder="Enter seller password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  padding: 6,
                  color: "var(--ink-muted)",
                  display: "inline-flex",
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: 6 }} disabled={submitting}>
            <Lock size={14} />
            {submitting ? "Signing in..." : "Sign In to Seller Studio"}
          </button>
        </form>
      </div>
    </div>
  );
}
