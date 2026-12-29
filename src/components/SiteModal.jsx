import React from "react";
import { X } from "lucide-react";
import { Contact } from "../pages/Experience";

export default function SiteModal({
  name,
  close,
  brands,
  shop,
  bag,
  cart,
  code,
  change,
  total,
  money,
}) {
  if (!name) return null;
  return (
    <div className="overlay" onClick={close}>
      <div
        className="panel"
        role="dialog"
        aria-modal="true"
        aria-label={name}
        onClick={(e) => e.stopPropagation()}
      >
        <button style={{ float: "right" }} aria-label="Close" onClick={close}>
          <X />
        </button>
        <h2>{name}</h2>

        {name === "Brands" &&
          brands.map((x) => (
            <button key={x} onClick={() => shop(x)}>
              {x}
            </button>
          ))}

        {name === "Support" && (
          <>
            <Contact />
            <p>
              We deliver across Pakistan. Select a product and check out with
              your delivery address and phone number. Orders are confirmed by
              phone before dispatch. Confirm payment details with the shop
              before sending funds.
            </p>
          </>
        )}

        {name === "Cart" &&
          (bag.length ? (
            <>
              {bag.map((p) => (
                <header key={code(p)}>
                  {p.name}
                  <button
                    onClick={() => change(p, -1)}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  {cart[code(p)]}
                  <button
                    onClick={() => change(p, 1)}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </header>
              ))}
              <h3>Total: {money(total)}</h3>
              <button
                className="blue"
                onClick={() => (location.hash = "/checkout")}
              >
                Checkout
              </button>
            </>
          ) : (
            <p>Your cart is empty.</p>
          ))}
      </div>
    </div>
  );
}
