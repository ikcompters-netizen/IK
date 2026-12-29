import React from "react";
import { ChevronDown } from "lucide-react";
import { categoryLabel } from "../lib/catalog";
import { activeFacetCount } from "../lib/specs";

const storageLabel = (gb) =>
  Number(gb) >= 1024 ? `${Number(gb) / 1024}TB SSD` : `${gb}GB SSD`;

export default function RefineBar({ count, limits, setLimits, facets = {} }) {
  const brands = limits.brands || [];

  const toggleBrand = (brand) =>
    setLimits({
      ...limits,
      brands: brands.includes(brand)
        ? brands.filter((b) => b !== brand)
        : [...brands, brand],
    });

  const dropdowns = [
    {
      key: "processor",
      label: "Processor",
      options: (facets.processors || []).map((v) => ({ value: v, label: v })),
    },
    {
      key: "screen",
      label: "Screen",
      options: (facets.screens || []).map((v) => ({ value: v, label: v })),
    },
    {
      key: "graphics",
      label: "Graphics",
      options: (facets.graphics || []).map((v) => ({ value: v, label: v })),
    },
    {
      key: "ram",
      label: "Memory",
      options: (facets.ram || []).map((v) => ({ value: v, label: `${v}GB` })),
    },
    {
      key: "storage",
      label: "Storage",
      options: (facets.storage || []).map((v) => ({
        value: v,
        label: storageLabel(v),
      })),
    },
    {
      key: "Condition",
      label: "Condition",
      options: (facets.conditions || []).map((v) => ({ value: v, label: v })),
    },
  ].filter((group) => group.options.length > 0);

  return (
    <div className="refine">
      <strong>{count} matches</strong>

      <details className="brandPicker">
        <summary>
          Brand{brands.length ? ` (${brands.length})` : ""}{" "}
          <ChevronDown size={14} aria-hidden="true" />
        </summary>
        <fieldset>
          <legend className="visuallyHidden">Filter by brand</legend>
          {(facets.brands || []).map((brand) => (
            <label key={brand}>
              <input
                type="checkbox"
                checked={brands.includes(brand)}
                onChange={() => toggleBrand(brand)}
              />
              {brand}
            </label>
          ))}
        </fieldset>
        {brands.length > 0 && (
          <button
            type="button"
            onClick={() => setLimits({ ...limits, brands: [] })}
          >
            Clear brands
          </button>
        )}
      </details>

      {dropdowns.map((group) => (
        <select
          key={group.key}
          aria-label={group.label}
          value={limits[group.key] || ""}
          onChange={(e) =>
            setLimits({ ...limits, [group.key]: e.target.value })
          }
        >
          <option value="">{group.label}</option>
          {group.options.map((option) => (
            <option value={option.value} key={option.value}>
              {categoryLabel(option.label)}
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
        {activeFacetCount(limits) ? ` (${activeFacetCount(limits)})` : ""}
      </button>
    </div>
  );
}
