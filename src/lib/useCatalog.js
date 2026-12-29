import { useEffect, useState } from "react";
import { db } from "./supabase";
import { productColumns } from "./catalog";
import { normalizePhoto } from "./products";

/**
 * Loads the published catalogue with an explicit column list (never
 * `select()`), so internal columns can not leak into the browser.
 */
export function useCatalog() {
  const [products, setProducts] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    db.from("ik_products")
      .select(productColumns)
      .eq("published", true)
      .order("id")
      .then(({ data, error }) => {
        if (!active) return;
        setFailed(Boolean(error));
        if (error) console.error("Catalogue unavailable:", error.message);
        setProducts((data || []).map(normalizePhoto));
      });
    return () => {
      active = false;
    };
  }, []);

  return { products: products || [], loaded: products !== null, failed };
}
