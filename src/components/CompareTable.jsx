import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { comparisonRows } from "../lib/specs";
import { productPath } from "../lib/catalog";
import Rating from "./Rating";

export default function CompareTable({ products, stats = {}, onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!products.length) return null;
  const rows = comparisonRows(products);

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="panel comparePanel"
        role="dialog"
        aria-modal="true"
        aria-label="Laptop comparison"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          style={{ float: "right" }}
          aria-label="Close comparison"
          onClick={onClose}
        >
          <X />
        </button>
        <h2>Compare laptops</h2>
        <div className="compareScroll">
          <table className="compareTable">
            <caption className="visuallyHidden">
              Side-by-side specification comparison of the selected laptops
            </caption>
            <thead>
              <tr>
                <th scope="col">Specification</th>
                {products.map((p) => (
                  <th scope="col" key={p.id}>
                    <a href={productPath(p)}>{p.name}</a>
                    <Rating
                      rating={stats[p.id]?.rating}
                      reviews={stats[p.id]?.reviews}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {row.values.map((value, i) => (
                    <td key={products[i].id}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Specifications are supplied by the shop. Confirm configuration and
          warranty with us before ordering.
        </p>
      </div>
    </div>
  );
}
