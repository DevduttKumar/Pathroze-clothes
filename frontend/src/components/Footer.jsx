import React, { useState } from "react";
import { X } from "lucide-react";

const SIZE_CHART = [
  { size: "XS (36)", chest: '37.5"', shoulder: '16.8"', sleeve: '24.5"', length: '28.0"' },
  { size: "S (38)", chest: '39.5"', shoulder: '17.4"', sleeve: '25.0"', length: '28.5"' },
  { size: "M (40)", chest: '41.5"', shoulder: '18.0"', sleeve: '25.5"', length: '29.3"' },
  { size: "L (42)", chest: '44.0"', shoulder: '18.8"', sleeve: '26.1"', length: '30.0"' },
  { size: "XL (44)", chest: '46.5"', shoulder: '19.5"', sleeve: '26.6"', length: '30.8"' },
  { size: "XXL (46)", chest: '49.0"', shoulder: '20.2"', sleeve: '27.0"', length: '31.3"' },
];

export default function Footer({
  authUser,
  onOpenOrderLookup,
  onOpenAccount,
  onNotify,
}) {
  const [infoModal, setInfoModal] = useState(null); // "size" | "exchange" | "care" | null

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText("PATHROZE10");
      onNotify?.("Copied code PATHROZE10");
    } catch {
      onNotify?.("Use code PATHROZE10 on your first shirt order");
    }
  };

  return (
    <>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand-col">
              <div className="footer-wordmark">PATHROZE</div>
              <div className="footer-submark">SHIRT ATELIER</div>
              <p className="footer-brand-copy">
                Dedicated exclusively to the art of shirtmaking. Small-batch runs in Surat Supima
                cotton, Kutch flax linen, and Ahmedabad selvedge—tailored for longevity.
              </p>
            </div>

            <div>
              <div className="footer-col-heading">CLIENT SERVICES</div>
              <div className="footer-links-stack">
                <button
                  type="button"
                  className="footer-service-link"
                  onClick={() => setInfoModal("size")}
                >
                  Fit &amp; Size Guide
                </button>
                <button
                  type="button"
                  className="footer-service-link"
                  onClick={onOpenOrderLookup}
                >
                  Track Your Order
                </button>
                <button
                  type="button"
                  className="footer-service-link"
                  onClick={() => setInfoModal("exchange")}
                >
                  14-Day Complimentary Size Exchange
                </button>
                <button
                  type="button"
                  className="footer-service-link"
                  onClick={() => setInfoModal("care")}
                >
                  Fabric Care &amp; Pressing Guide
                </button>
              </div>
            </div>

            <div>
              <div className="footer-col-heading">ATELIER PRIVILEGES</div>
              <p className="footer-privilege-copy">
                Enjoy 10% off your first shirt order with code{" "}
                <button
                  type="button"
                  className="footer-promo-pill"
                  onClick={handleCopyCode}
                  title="Click to copy code PATHROZE10"
                >
                  PATHROZE10
                </button>
              </p>
              <p className="footer-privilege-note">
                Free Express Delivery across India on orders above ₹4,000.
              </p>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} Pathroze Clothes. All rights reserved. Crafted
              exclusively in shirts.
            </span>
            <button
              type="button"
              className="footer-seller-link"
              onClick={onOpenAccount}
            >
              {authUser
                ? authUser.role === "seller"
                  ? "Seller Studio"
                  : "My Account"
                : "Account Sign In"}
            </button>
          </div>
        </div>
      </footer>

      {infoModal && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Client Service Information"
          onClick={() => setInfoModal(null)}
        >
          <div className="modal-card modal-compact" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <div>
                <span className="shirt-category">Client Services</span>
                <h2 className="section-title" style={{ fontSize: 28 }}>
                  {infoModal === "size"
                    ? "Fit & Size Guide"
                    : infoModal === "exchange"
                      ? "14-Day Complimentary Size Exchange"
                      : "Fabric Care & Pressing Guide"}
                </h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setInfoModal(null)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            {infoModal === "size" && (
              <>
                <p style={{ fontSize: 13, color: "var(--ink-muted)", marginTop: 0 }}>
                  Measurements are taken flat across finished Pathroze shirts. Between sizes? Take
                  the larger size for a relaxed drape, or your true size for a tailored collar fit.
                </p>
                <div className="table-scroll">
                  <table className="size-guide-table" aria-label="Pathroze Shirt Size Chart">
                    <thead>
                      <tr>
                        <th>Size</th>
                        <th>Chest</th>
                        <th>Shoulder</th>
                        <th>Sleeve</th>
                        <th>Back Length</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SIZE_CHART.map((row) => (
                        <tr key={row.size}>
                          <td>
                            <strong>{row.size}</strong>
                          </td>
                          <td>{row.chest}</td>
                          <td>{row.shoulder}</td>
                          <td>{row.sleeve}</td>
                          <td>{row.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {infoModal === "exchange" && (
              <div style={{ fontSize: 14, color: "var(--ink-muted)", lineHeight: 1.75 }}>
                <p style={{ marginTop: 0 }}>
                  Every Pathroze shirt includes a <strong>14-day complimentary size exchange</strong>{" "}
                  across all serviceable Indian PIN codes.
                </p>
                <ul style={{ paddingLeft: 18, margin: 0 }}>
                  <li>Keep tags intact and the shirt unworn and unwashed.</li>
                  <li>Doorstep pickup is arranged within 48 hours of your request.</li>
                  <li>Replacement size dispatches immediately upon pickup scan.</li>
                </ul>
              </div>
            )}

            {infoModal === "care" && (
              <div style={{ fontSize: 14, color: "var(--ink-muted)", lineHeight: 1.75 }}>
                <ul style={{ paddingLeft: 18, margin: 0 }}>
                  <li>
                    <strong>Supima Poplin &amp; Oxford:</strong> Machine wash cold (30°C) on a
                    gentle cycle, line dry in shade, and steam or medium-iron while slightly damp.
                  </li>
                  <li>
                    <strong>Kutch Flax Linen:</strong> Cold hand wash or delicate cycle; avoid
                    tumble drying to preserve natural flax slub character.
                  </li>
                  <li>
                    <strong>Brushed Twill &amp; Indigo Chambray:</strong> Wash inside-out with
                    similar tones using mild liquid detergent.
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
