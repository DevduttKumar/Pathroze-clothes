import React, { useState } from "react";
import { subscribeNewsletter } from "../api";

export default function CraftSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus({ type: "", message: "" });
    try {
      const res = await subscribeNewsletter(email);
      setStatus({ type: "success", message: res.message });
      setEmail("");
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="craft" className="section-pad craft-section">
      <div className="container craft-grid">
        <div>
          <span className="eyebrow" style={{ color: "var(--accent)" }}>
            The Pathroze India Philosophy
          </span>
          <h2 className="section-title">Why We Make Only Shirts</h2>
          <p style={{ color: "var(--ink-muted)", marginTop: 14 }}>
            Most apparel houses divide focus across dozens of categories. Pathroze Clothes devotes
            every mill partnership—from Surat extra-long-staple cotton to Ahmedabad shuttle looms—exclusively
            to crafting shirts tailored for Indian weather, workdays, and celebrations.
          </p>

          <div className="newsletter-box">
            <div className="manifesto-label">Private Atelier Dispatch</div>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--ink-muted)" }}>
              Join our release list for early access to numbered small-batch Indian shirt runs.
            </p>
            <form className="newsletter-form" onSubmit={handleSubmit}>
              <input
                type="email"
                required
                className="input-field"
                placeholder="aarav@domain.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Email address for Pathroze dispatch"
              />
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? "Saving..." : "Join List"}
              </button>
            </form>
            {status.message && (
              <div
                className={status.type === "error" ? "alert-error" : "alert-success"}
                style={{ marginTop: 12 }}
              >
                {status.message}
              </div>
            )}
          </div>
        </div>

        <div className="craft-pillars">
          <div className="pillar-card">
            <div className="pillar-num">01</div>
            <h3 className="pillar-title">Floating Collar Architecture</h3>
            <p className="pillar-copy">
              Unfused two-piece collars with breathable cotton interlining mold naturally to your
              neckline without stiffness.
            </p>
          </div>
          <div className="pillar-card">
            <div className="pillar-num">02</div>
            <h3 className="pillar-title">22-SPI Single-Needle Seams</h3>
            <p className="pillar-copy">
              Ultra-fine stitch density keeps side seams flat and puckering-free even after years
              of laundering.
            </p>
          </div>
          <div className="pillar-card">
            <div className="pillar-num">03</div>
            <h3 className="pillar-title">Mother-of-Pearl &amp; Corozo</h3>
            <p className="pillar-copy">
              3mm Australian shell and natural Ecuadorian corozo nut buttons, shank-wrapped for
              effortless one-handed fastening.
            </p>
          </div>
          <div className="pillar-card">
            <div className="pillar-num">04</div>
            <h3 className="pillar-title">Split-Yoke Shoulder Balance</h3>
            <p className="pillar-copy">
              Bias-cut two-piece back yokes follow the natural slope of your shoulders so the hem
              never pulls when reaching.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
