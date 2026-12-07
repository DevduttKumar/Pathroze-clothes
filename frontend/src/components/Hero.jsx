import React from "react";
import { ArrowRight } from "lucide-react";

export default function Hero({ shirtCount, onOpenOrderLookup }) {
  return (
    <>
      <section id="top" className="hero-section">
        <img
          src="/images/hero-atelier.jpg"
          alt="Pathroze Clothes Indian tailored shirts hanging on a minimalist brushed-steel rack"
          className="hero-bg"
        />
        <div className="hero-scrim" />
        <div className="container">
          <div className="hero-content">
            <span className="eyebrow">Pathroze Clothes · Crafted in India</span>
            <h1 className="hero-title">
              Indian Craft. <em>Perfected in a Shirt.</em>
            </h1>
            <p className="hero-copy">
              Pathroze Clothes creates nothing but shirts. Loomed in Surat, Ahmedabad, and Jaipur
              with breathable natural fibres, 22-stitches-per-inch tailoring, and GST-inclusive
              pricing built for the Indian climate.
            </p>
            <div className="hero-actions">
              <a href="#collection" className="btn-primary btn-light">
                Explore the Shirts
                <ArrowRight size={15} />
              </a>
              <button
                type="button"
                className="btn-outline btn-outline-light"
                onClick={onOpenOrderLookup}
              >
                Track Order
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="indian-motif-strip" aria-hidden="true" />

      <section className="manifesto-strip" aria-label="Pathroze India Standards">
        <div className="container manifesto-grid">
          <div className="manifesto-item">
            <div className="manifesto-label">Singular Focus</div>
            <div className="manifesto-value">100% Shirts Only — Zero Filler</div>
          </div>
          <div className="manifesto-item">
            <div className="manifesto-label">Indian Textile Mills</div>
            <div className="manifesto-value">{shirtCount} Signature Editions · Surat &amp; Kutch</div>
          </div>
          <div className="manifesto-item">
            <div className="manifesto-label">Transparent INR</div>
            <div className="manifesto-value">Inclusive of GST · Free Over ₹4,000</div>
          </div>
          <div className="manifesto-item">
            <div className="manifesto-label">Pan-India Dispatch</div>
            <div className="manifesto-value">Live SQL Stock &amp; Express Delivery</div>
          </div>
        </div>
      </section>
    </>
  );
}
