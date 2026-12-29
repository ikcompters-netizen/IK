import React from "react";
import { Headphones, Truck } from "lucide-react";

export default function TopBar({ dark, toggleTheme, onSupport }) {
  return (
    <aside>
      <section>
        <span>
          <Truck /> Nationwide delivery across Pakistan
        </span>
        <button onClick={() => (location.hash = "/account")}>
          Account &amp; tracking
        </button>
        <button aria-label="Toggle theme" onClick={toggleTheme}>
          {dark ? "Light" : "Dark"}
        </button>
        <button onClick={onSupport}>
          <Headphones /> 0345 9494 129
        </button>
      </section>
    </aside>
  );
}
