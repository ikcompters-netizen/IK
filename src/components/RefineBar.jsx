import React from "react";
import { accessories, categoryLabel } from "../lib/catalog";

const CATEGORIES = ["Business", "Gaming", "Student"];

export default function RefineBar({ count, products, limits, setLimits }) {
  const groups = {
    Brand: [...new Set(products.map((p) => p.name.split(" ")[0]))],
    Condition: ["New", "Used"],
    Category: [...CATEGORIES, ...accessories],
  };
  return (
    <div className="refine">
      <strong>{count} matches</strong>
      {Object.entries(groups).map(([label, options]) => (
        <select
          key={label}
          aria-label={label}
          value={limits[label] || ""}
          onChange={(e) => setLimits({ ...limits, [label]: e.target.value })}
        >
          <option value="">{label}</option>
          {options.map((x) => (
            <option value={x} key={x}>
              {categoryLabel(x)}
            </option>
          ))}
        </select>
      ))}
      {["min", "max"].map((k) => (
        <input
          key={k}
          type="number"
          min="0"
          aria-label={k === "min" ? "Minimum price" : "Maximum price"}
          placeholder={k + " Rs."}
          value={limits[k] || ""}
          onChange={(e) => setLimits({ ...limits, [k]: e.target.value })}
        />
      ))}
      <button type="button" onClick={() => setLimits({})}>
        Clear filters
      </button>
    </div>
  );
}
