import { useEffect, useState } from "react";
import { db } from "./supabase";

/**
 * Aggregate ratings and popularity for every product, from the database.
 * ik_product_stats() is aggregate-only: no customer data leaves the server.
 */
export function useProductStats() {
  const [stats, setStats] = useState({});

  useEffect(() => {
    let active = true;
    db.rpc("ik_product_stats").then(({ data, error }) => {
      if (!active) return;
      if (error) {
        console.error("Product stats unavailable:", error.message);
        return;
      }
      const map = {};
      for (const row of data || []) {
        map[row.product_id] = {
          rating: Number(row.avg_rating) || 0,
          reviews: Number(row.review_count) || 0,
          sold: Number(row.sold_count) || 0,
        };
      }
      setStats(map);
    });
    return () => {
      active = false;
    };
  }, []);

  return stats;
}
