import React from "react";
import { ChevronDown, Flame, Menu } from "lucide-react";

const filters = ["New", "Used", "Gaming", "Business", "Student"];

export default function Nav({ shop, onBrands }) {
  return (
    <nav>
      <section>
        <button onClick={() => shop("All Laptops")}>
          <Menu /> All Laptops
        </button>
        <button onClick={() => shop("Accessories")}>Accessories</button>
        <button onClick={() => shop("Laptop chargers")}>Chargers</button>
        <button onClick={onBrands}>
          Shop by Brand <ChevronDown />
        </button>
        {filters.map((x) => (
          <button key={x} onClick={() => shop(x)}>
            {x} Laptops
          </button>
        ))}
        <button onClick={() => shop("Budget")}>
          <Flame /> Under 150K
        </button>
      </section>
    </nav>
  );
}
