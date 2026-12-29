import React from "react";
import {
  siAcer,
  siApple,
  siAsus,
  siDell,
  siHp,
  siLenovo,
  siMsi,
} from "simple-icons";

const logos = [
  ["HP", siHp, 42],
  ["Dell", siDell, 47],
  ["Lenovo", siLenovo, 85],
  ["Apple", siApple, 37],
  ["ASUS", siAsus, 82],
  ["Acer", siAcer, 75],
  ["MSI", siMsi, 68],
];

export default function BrandStrip({ shop }) {
  return (
    <section className="brands">
      {logos.map(([name, icon, height]) => (
        <button key={name} aria-label={name} onClick={() => shop(name)}>
          <svg viewBox="0 0 24 24" height={height}>
            <path d={icon.path} />
          </svg>
        </button>
      ))}
    </section>
  );
}
