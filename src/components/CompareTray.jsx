import React from "react";
import { X } from "lucide-react";

export const COMPARE_LIMIT = 3;

/** Sticky tray listing the laptops chosen for comparison. */
export default function CompareTray({ products, onRemove, onOpen, onClear }) {
  if (!products.length) return null;
  return (
    <div className="compareTray" role="region" aria-label="Comparison tray">
      <span className="compareTrayLabel">
        Compare {products.length}/{COMPARE_LIMIT}
      </span>
      <ul>
        {products.map((p) => (
          <li key={p.id}>
            <img src={p.photo} alt="" width="28" height="28" />
            <span>{p.name}</span>
            <button
              type="button"
              aria-label={`Remove ${p.name} from comparison`}
              onClick={() => onRemove(p)}
            >
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onClear}>
        Clear
      </button>
      <button
        type="button"
        className="blue"
        disabled={products.length < 2}
        onClick={onOpen}
      >
        {products.length < 2 ? "Add one more" : "Compare side by side"}
      </button>
    </div>
  );
}
