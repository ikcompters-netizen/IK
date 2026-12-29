import React from "react";
import { accessory, categoryLabel, accessories } from "../lib/catalog";
import { ChargerInputs, chargerFields } from "../components/Chargers";
import { specs } from "../pages/Account";
import { checked } from "./shared";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function ProductEditor({
  edit,
  setEdit,
  products,
  busy,
  run,
  load,
  db,
}) {
  async function uploadImage(file, category, currentUrl) {
    const bucket = db.storage.from("ik-catalog");
    const charger = category === "Laptop chargers";
    const filename = charger
      ? Array.from(
          new Uint8Array(
            await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
          ),
          (x) => x.toString(16).padStart(2, "0"),
        ).join("")
      : crypto.randomUUID();
    if (
      charger &&
      products.some(
        (p) =>
          p.id !== edit.id &&
          p.category === category &&
          [p.photo, p.rear].some((url) => url?.includes(filename)),
      )
    )
      throw Error("This charger image is already used. Choose another photo.");
    if (charger && currentUrl?.includes(filename)) return currentUrl;
    const { path } = await checked(
      bucket.upload(filename + "." + file.type.split("/")[1], file),
    );
    return bucket.getPublicUrl(path).data.publicUrl;
  }

  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    run(async () => {
      const obj = Object.fromEntries(form);
      if (accessory(obj)) obj.price16 = null;
      obj.details = {};
      for (const k of [...specs, ...Object.keys(chargerFields)]) {
        if (obj[k]) obj.details[k] = obj[k];
        delete obj[k];
      }
      for (const k of ["photo", "rear"]) {
        const file = obj[k + "File"];
        delete obj[k + "File"];
        if (file.size) {
          if (file.size > MAX_IMAGE_BYTES)
            throw Error("Maximum image size: 5 MB");
          obj[k] = await uploadImage(file, obj.category, edit[k]);
        }
        if (k === "photo" && !obj[k])
          throw Error("Choose a main image or enter an image URL.");
      }
      if (
        obj.category === "Laptop chargers" &&
        obj.rear &&
        obj.rear === obj.photo
      )
        throw Error("Use a different alternate photo or leave it blank.");
      // Structured fields that power the storefront filters. Blank stays null
      // so the filter is hidden rather than showing an invented value.
      for (const k of ["screen_inches", "storage_gb"]) {
        const raw = String(obj[k] ?? "").trim();
        obj[k] = raw ? Number(raw) : null;
        if (raw && !Number.isFinite(obj[k]))
          throw Error("Screen size and SSD size must be numbers.");
      }
      for (const k of ["processor", "graphics"]) {
        obj[k] = String(obj[k] ?? "").trim() || null;
      }
      obj.published = obj.published === "true";
      const table = db.from("ik_products");
      await checked(
        (edit.id
          ? table
              .update(obj)
              .eq("id", edit.id)
              .filter(
                "stock",
                edit.stock == null ? "is" : "eq",
                edit.stock ?? "null",
              )
          : table.insert(obj)
        )
          .select("id")
          .single(),
      );
      setEdit(null);
      await load();
    }, "Product saved");
  }

  return (
    <form className="box editGrid" onSubmit={submit}>
      {[
        ["category", ["Business", "Gaming", "Student", ...accessories]],
        ["condition", ["New", "Used"]],
      ].map(([k, options]) => (
        <label key={k}>
          {k}
          <select
            onChange={
              k === "category"
                ? (e) => setEdit({ ...edit, category: e.target.value })
                : undefined
            }
            defaultValue={edit[k]}
            name={k}
          >
            {options.map((x) => (
              <option value={x} key={x}>
                {categoryLabel(x)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <label>
        Shared stock (all shops)
        <input
          required
          name="stock"
          type="number"
          min="0"
          defaultValue={edit.stock}
        />
      </label>
      {edit.category === "Laptop chargers" && (
        <ChargerInputs details={edit.details} />
      )}
      {(accessory(edit) ? ["Warranty", "Video URL"] : specs).map((k) => (
        <label key={k}>
          {k}
          <input
            name={k}
            defaultValue={edit.details?.[k]}
            type={k === "Video URL" ? "url" : "text"}
          />
        </label>
      ))}
      {[
        ["name", "Brand and model"],
        [
          "spec",
          accessory(edit)
            ? "Type, compatibility and specifications"
            : "Processor, display and other specs",
        ],
        ["price", accessory(edit) ? "Price · PKR" : "8 GB RAM · PKR"],
        ["price16", "16 GB RAM · PKR"],
      ]
        .filter(([k]) => k !== "price16" || !accessory(edit))
        .map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              required
              defaultValue={k === "price" && !edit.price ? "" : edit[k]}
              type={k.startsWith("price") ? "number" : "text"}
              min="1"
              name={k}
            />
          </label>
        ))}
      {!accessory(edit) && (
        <fieldset>
          <legend>Storefront filters (optional)</legend>
          {[
            [
              "processor",
              "Processor family, e.g. Intel Core i5 or AMD Ryzen 5",
            ],
            ["screen_inches", "Screen size in inches, e.g. 14.0"],
            ["graphics", "Graphics, e.g. RTX 3050 or Integrated"],
            ["storage_gb", "SSD size in GB, e.g. 512"],
          ].map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                name={k}
                defaultValue={edit[k] ?? ""}
                inputMode={
                  k === "graphics" || k === "processor" ? "text" : "numeric"
                }
                maxLength={k === "graphics" || k === "processor" ? 60 : 6}
              />
            </label>
          ))}
        </fieldset>
      )}
      {["photo", "rear"].map((k) => (
        <label key={k}>
          {k === "photo" ? "Main photo" : "Alternate photo (optional)"}
          {edit[k] && <img src={edit[k]} alt="" />}
          <input name={k} placeholder="Image URL" defaultValue={edit[k]} />
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            name={k + "File"}
          />
          <small>Upload replaces URL · 5 MB max</small>
        </label>
      ))}
      <label>
        Store visibility
        <select name="published" defaultValue={String(edit.published ?? true)}>
          <option value="true">Published</option>
          <option value="false">Hidden</option>
        </select>
      </label>
      <div className="bar">
        <button className="primary" disabled={busy}>
          Save product
        </button>
        <button type="button" onClick={() => setEdit(null)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
