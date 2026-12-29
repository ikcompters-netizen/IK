import React from "react";
import { accessories, accessory, categoryLabel } from "../lib/catalog";
import { checked } from "./shared";

export default function Inventory({
  products,
  category,
  selectCategory,
  match,
  save,
  busy,
  money,
  run,
  db,
  load,
  onEdit,
}) {
  function importCsv(file) {
    if (!file) return;
    run(async () => {
      const { default: csv } = await import("papaparse");
      const { data, errors } = csv.parse(await file.text(), {
        header: true,
        skipEmptyLines: "greedy",
      });
      if (errors.length || !data.length || data.length > 500)
        throw Error("Check CSV format (1–500 rows).");

      const batch = data.map(
        (
          { name, spec, price, price16, stock, condition, category, photo },
          i,
        ) => {
          if (
            !name ||
            !spec ||
            !photo?.startsWith("https://") ||
            !["Used", "New"].includes(condition) ||
            !["Gaming", "Business", "Student", ...accessories].includes(
              category,
            ) ||
            ![
              price,
              accessories.includes(category) ? "1" : price16,
              stock,
            ].every((n) => /^\d+$/.test(n)) ||
            !+price ||
            (!accessories.includes(category) && !+price16)
          )
            throw Error(`Check CSV row ${i + 2}`);
          return {
            name,
            spec,
            price,
            price16: accessories.includes(category) ? null : price16,
            stock,
            condition,
            category,
            photo,
            published: false,
          };
        },
      );

      if (confirm(`Import ${batch.length} hidden products?`)) {
        await checked(db.from("ik_products").insert(batch));
        await load();
      }
    }, "Products imported");
  }

  return (
    <div className="box">
      <h2>Inventory ({products.length})</h2>
      <details>
        <summary>Import products from CSV</summary>
        <p>
          Required columns:
          name,spec,price,price16,stock,condition,category,photo. Imports are
          hidden until published.
        </p>
        <input
          type="file"
          accept=".csv"
          onChange={(e) => importCsv(e.target.files[0])}
        />
      </details>
      <div className="bar">
        <select
          aria-label="Inventory category"
          value={category}
          onChange={(e) => selectCategory(e.target.value)}
        >
          <option value="">All categories</option>
          {[...new Set(products.map((p) => p.category))].map((x) => (
            <option key={x} value={x}>
              {categoryLabel(x)}
            </option>
          ))}
        </select>
        <small>
          Drafts use illustrative images. Verify the photo, compatibility, price
          and stock before publishing.
        </small>
      </div>
      {products
        .filter((p) => (!category || p.category === category) && match(p))
        .map((p) => (
          <div className="line" key={p.id}>
            <img src={p.photo} loading="lazy" alt={p.name} />
            <div>
              {p.name} · Stock: {p.stock ?? "Not set"}
              <small>
                {p.condition} · {p.price ? money(p.price) : "Price required"} ·{" "}
                {p.published ? "Published" : "Hidden"}
              </small>
            </div>
            <button onClick={() => onEdit(p)}>Edit</button>
            <button
              disabled={busy || (!p.price && !accessory(p))}
              onClick={() =>
                save(
                  db
                    .from("ik_products")
                    .update({ published: !p.published })
                    .eq("id", p.id),
                  "Visibility updated",
                )
              }
            >
              {p.published ? "Hide" : "Publish"}
            </button>
            <button
              className="danger"
              disabled={busy}
              onClick={() =>
                confirm("Delete " + p.name + "?") &&
                save(
                  db.from("ik_products").delete().eq("id", p.id),
                  "Product removed",
                )
              }
            >
              Delete
            </button>
          </div>
        ))}
    </div>
  );
}
