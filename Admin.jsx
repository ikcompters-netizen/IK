import { categoryLabel } from "./catalog.mjs";
import { ChargerInputs, chargerFields } from "./Chargers";
import { accessories, accessory } from "./catalog.mjs";
import { Business, Fulfil, specs } from "./Business";
import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Laptop,
  ShoppingBag,
  Star,
  Settings,
  LogOut,
  ExternalLink,
  Plus,
  RefreshCw,
  ArrowRight,
  Download,
  Users,
} from "lucide-react";
import "./admin.css";
const tabs = [
    "Overview",
    "Inventory",
    "Orders",
    "Customers",
    "Reviews",
    "Settings",
    "Operations",
  ],
  icons = [
    LayoutDashboard,
    Laptop,
    ShoppingBag,
    Users,
    Star,
    Settings,
    LayoutDashboard,
  ],
  statuses = [
    "Pending",
    "Confirmed",
    "Inspected",
    "Packed",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];
const total = (o) =>
  o.items.reduce((sum, i) => sum + (Number(i?.qty) * Number(i?.price) || 0), 0);
async function checked(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}
function exportRows(rows) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
  );
  link.download = "ik-orders.json";
  link.click();
  URL.revokeObjectURL(link.href);
}
export default function Admin({ db, money }) {
  const [user, U] = useState(undefined),
    [tab, T] = useState(0),
    [busy, B] = useState(false),
    [error, E] = useState(""),
    [notice, N] = useState(""),
    [edit, D] = useState(null),
    [category, selectCategory] = useState(""),
    [query, Q] = useState(""),
    [status, S] = useState(""),
    [[products, orders, reviews], rows] = useState([[], [], []]);
  useEffect(() => {
    document.querySelector("meta[name=robots]").content = "noindex,nofollow";
    const { data } = db.auth.onAuthStateChange((_, session) => {
      const u = session?.user;
      U(u?.app_metadata?.ik_role === "admin" ? u : null);
      if (!u) {
        rows([[], [], []]);
        D(null);
        T(0);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [db]);
  async function run(fn, msg = "") {
    B(true);
    E("");
    N("");
    try {
      await fn();
      N(msg);
    } catch (e) {
      E(
        e.code === "23505" && e.message.includes("ik_charger")
          ? "Duplicate charger: check the name, image, brand, wattage and connector before saving."
          : e.message,
      );
    } finally {
      B(false);
    }
  }
  async function load() {
    const all = await Promise.all(
      ["products", "orders", "reviews"].map((table, i) =>
        checked(
          db
            .from("ik_" + table)
            .select()
            .order(i === 1 ? "created" : "id", { ascending: false }),
        ),
      ),
    );
    rows(all);
  }
  useEffect(() => {
    if (user) run(load);
  }, [user?.id]);
  const save = (req, msg) =>
    run(async () => {
      await checked(req.select("id").single());
      D(null);
      await load();
    }, msg);
  function go(i) {
    selectCategory("");
    T(i);
    Q("");
    S("");
    D(null);
    E("");
    N("");
    window.scrollTo(0, 0);
  }
  const brand = (
      <div className="brandMark">
        <img src="/ik.svg" alt="" />
        IK Laptops
      </div>
    ),
    alertBox =
      error || notice ? (
        <p role="status" className={error ? "bad" : "good"}>
          {error || notice}
        </p>
      ) : null;
  if (!user)
    return (
      <div className="ops authBox">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const credentials = Object.fromEntries(new FormData(e.target));
            run(async () => {
              const { user } = await checked(
                db.auth.signInWithPassword(credentials),
              );
              if (user.app_metadata.ik_role !== "admin") {
                await db.auth.signOut();
                throw Error("Administrator access required");
              }
            });
          }}
        >
          {brand}
          <h1>Admin sign in</h1>
          {alertBox}
          <label>
            Email
            <input name="email" autoComplete="username" type="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              autoComplete="current-password"
              type="password"
              required
            />
          </label>
          <button className="primary" disabled={busy || user === undefined}>
            Sign in <ArrowRight />
          </button>
          <a href="/">Return to store</a>
        </form>
      </div>
    );
  const pending = orders.filter((o) => o.status === "Pending"),
    unread = reviews.filter((r) => !r.approved),
    customers = Object.values(
      orders.reduce((a, o) => {
        const k = String(o.phone).replace(/\D/g, "");
        a[k] ??= { customer: o.customer, phone: o.phone, count: 0 };
        a[k].count++;
        return a;
      }, {}),
    );
  const match = (row) =>
    (categoryLabel(row.category) + " " + JSON.stringify(row))
      .toLowerCase()
      .includes(query.toLowerCase().trim());
  const shown = orders.filter(
    (o) => match(o) && (!status || o.status === status),
  );
  function editor(e) {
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
          if (file.size > 5242880) throw Error("Maximum image size: 5 MB");
          const bucket = db.storage.from("ik-catalog");
          const charger = obj.category === "Laptop chargers";
          const filename = charger
            ? "chargers/" +
              Array.from(
                new Uint8Array(
                  await crypto.subtle.digest(
                    "SHA-256",
                    await file.arrayBuffer(),
                  ),
                ),
                (x) => x.toString(16).padStart(2, "0"),
              ).join("")
            : crypto.randomUUID();
          if (
            charger &&
            products.some(
              (p) =>
                p.id !== edit.id &&
                p.category === obj.category &&
                [p.photo, p.rear].some((url) => url?.includes(filename)),
            )
          )
            throw Error(
              "This charger image is already used. Choose another photo.",
            );
          if (charger && edit[k]?.includes(filename)) {
            obj[k] = edit[k];
            continue;
          }
          const { path } = await checked(
            bucket.upload(filename + "." + file.type.split("/")[1], file),
          );
          obj[k] = bucket.getPublicUrl(path).data.publicUrl;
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
      D(null);
      await load();
    }, "Product saved");
  }
  const orderList = (list) =>
    list.length ? (
      list.map((o) => (
        <details key={o.id}>
          <summary>
            <div>
              <strong>{o.customer}</strong>
              <small>
                #{o.id.slice(0, 8)} ·{" "}
                {new Date(o.created).toLocaleDateString("en-GB")}
              </small>
            </div>
            <span>{o.status}</span>
            {money(total(o))} ▾
          </summary>
          <p>
            {o.phone} · {o.address}
            {o.latitude != null && o.longitude != null && (
              <a
                href={`https://www.google.com/maps?q=${o.latitude},${o.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                Open delivery pin ↗
              </a>
            )}
          </p>
          {o.items.map((i, j) => (
            <p key={j}>
              {String(i?.name)} × {String(i?.qty)} ·{" "}
              {money(Number(i?.price) || 0)} each
            </p>
          ))}
          <Fulfil db={db} o={o} save={save} />
          <small>
            Confirming reserves shared stock. Cancelling releases it.
          </small>
          <label>
            Order status
            <select
              disabled={busy}
              value={o.status}
              onChange={(e) =>
                save(
                  db
                    .from("ik_orders")
                    .update({ status: e.target.value })
                    .eq("id", o.id),
                  "Order updated",
                )
              }
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </details>
      ))
    ) : (
      <p>No matching orders.</p>
    );
  return (
    <div className="ops">
      <div className="side">
        {brand}
        <small>STORE MANAGEMENT</small>
        {tabs.map((label, i) => {
          const Icon = icons[i];
          return (
            <button
              className={i === tab ? "active" : ""}
              key={label}
              onClick={() => go(i)}
            >
              <Icon />
              {label}
            </button>
          );
        })}
        <a href="/" target="_blank" rel="noreferrer">
          <ExternalLink />
          View store
        </a>
        <button onClick={() => run(() => checked(db.auth.signOut()))}>
          <LogOut />
          Sign out
        </button>
      </div>
      <div className="desk">
        <header>
          <div>
            <small>IK COMPUTERS / ADMIN</small>
            <h1>
              {edit ? (edit.id ? "Edit product" : "Add product") : tabs[tab]}
            </h1>
          </div>
          <button disabled={busy} onClick={() => run(load, "Data refreshed")}>
            <RefreshCw />
            Refresh
          </button>
          {!edit && (
            <button
              className="primary"
              onClick={() => {
                go(1);
                D({});
              }}
            >
              <Plus />
              Add product
            </button>
          )}
        </header>
        {alertBox}
        {busy && <p>Working…</p>}
        {tab === 0 && (
          <>
            <div className="stats">
              {[
                [
                  "Published products",
                  products.filter((p) => p.published).length,
                  1,
                ],
                ["Pending orders", pending.length, 2],
                [
                  "Delivered order value",
                  money(
                    orders
                      .filter((o) => o.status === "Delivered")
                      .reduce((n, o) => n + total(o), 0),
                  ),
                  2,
                ],
                ["Reviews to approve", unread.length, 4],
              ].map(([label, value, i]) => (
                <button key={label} onClick={() => go(i)}>
                  {label}
                  <strong>{value}</strong>
                </button>
              ))}
            </div>
            {!products.length && !busy && (
              <div className="box">
                <h2>Set up your catalogue</h2>
                <p>Add and publish a product to start receiving orders.</p>
                <button onClick={() => go(1)}>Manage inventory →</button>
              </div>
            )}
            <div className="box">
              <h2>Recent orders</h2>
              {orderList(orders.slice(0, 5))}
            </div>
          </>
        )}
        {tab > 0 && tab < 5 && !edit && (
          <div className="bar">
            <input
              type="search"
              placeholder={"Search " + tabs[tab].toLowerCase()}
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
            {tab === 2 && (
              <>
                <select value={status} onChange={(e) => S(e.target.value)}>
                  <option value="">All statuses</option>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button onClick={() => exportRows(shown)}>
                  <Download />
                  Export JSON
                </button>
              </>
            )}
          </div>
        )}
        {edit && (
          <form className="box editGrid" onSubmit={editor}>
            {[
              ["category", ["Business", "Gaming", "Student", ...accessories]],
              ["condition", ["New", "Used"]],
            ].map(([k, options]) => (
              <label key={k}>
                {k}
                <select
                  onChange={
                    k === "category"
                      ? (e) => D({ ...edit, category: e.target.value })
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
              [
                "price",
                accessory(edit) ? "Price · PKR" : "8 GB / 256 GB · PKR",
              ],
              ["price16", "16 GB / 256 GB · PKR"],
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
            {["photo", "rear"].map((k) => (
              <label key={k}>
                {k === "photo" ? "Main photo" : "Alternate photo (optional)"}
                {edit[k] && <img src={edit[k]} />}
                <input
                  name={k}
                  placeholder="Image URL"
                  defaultValue={edit[k]}
                />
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
              <select
                name="published"
                defaultValue={String(edit.published ?? true)}
              >
                <option value="true">Published</option>
                <option value="false">Hidden</option>
              </select>
            </label>
            <div className="bar">
              <button className="primary" disabled={busy}>
                Save product
              </button>
              <button type="button" onClick={() => D(null)}>
                Cancel
              </button>
            </div>
          </form>
        )}
        {tab === 1 && !edit && (
          <div className="box">
            <h2>Inventory ({products.length})</h2>
            <details>
              <summary>Import products from CSV</summary>
              <p>
                Required columns:
                name,spec,price,price16,stock,condition,category,photo. Imports
                are hidden until published.
              </p>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => {
                  const file = e.target.files[0];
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
                        {
                          name,
                          spec,
                          price,
                          price16,
                          stock,
                          condition,
                          category,
                          photo,
                        },
                        i,
                      ) => {
                        if (
                          !name ||
                          !spec ||
                          !photo?.startsWith("https://") ||
                          !["Used", "New"].includes(condition) ||
                          ![
                            "Gaming",
                            "Business",
                            "Student",
                            ...accessories,
                          ].includes(category) ||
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
                          price16: accessories.includes(category)
                            ? null
                            : price16,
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
                  });
                }}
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
                Drafts use illustrative images. Verify the photo, compatibility,
                price and stock before publishing.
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
                      {p.condition} ·{" "}
                      {p.price ? money(p.price) : "Price required"} ·{" "}
                      {p.published ? "Published" : "Hidden"}
                    </small>
                  </div>
                  <button onClick={() => D(p)}>Edit</button>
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
        )}
        {tab === 2 && <div className="box">{orderList(shown)}</div>}
        {tab === 3 && (
          <div className="box">
            <h2>Customers ({customers.length})</h2>
            {customers.filter(match).map((c) => (
              <div key={c.phone} className="line">
                <div>
                  {c.customer}
                  <small>{c.phone}</small>
                </div>
                {c.count} orders
                <button
                  onClick={() => {
                    go(2);
                    Q(c.phone);
                  }}
                >
                  View orders
                </button>
              </div>
            ))}
          </div>
        )}
        {tab === 4 && (
          <div className="box">
            <h2>Reviews ({reviews.length})</h2>
            {reviews.filter(match).map((r) => (
              <div key={r.id} className="line">
                <div>
                  {r.reviewer} · {"★".repeat(r.rating)}
                  <small>
                    {products.find((p) => "p" + p.id === r.product)?.name ||
                      r.product}{" "}
                    · {r.approved ? "Published" : "Pending"}
                  </small>
                  <p>{r.body}</p>
                </div>
                <button
                  disabled={busy}
                  onClick={() =>
                    save(
                      db
                        .from("ik_reviews")
                        .update({ approved: !r.approved })
                        .eq("id", r.id),
                      "Review updated",
                    )
                  }
                >
                  {r.approved ? "Unpublish" : "Approve"}
                </button>
                <button
                  className="danger"
                  disabled={busy}
                  onClick={() =>
                    confirm("Delete this review?") &&
                    save(
                      db.from("ik_reviews").delete().eq("id", r.id),
                      "Review deleted",
                    )
                  }
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
        {tab === 6 && <Business db={db} orders={orders} products={products} />}
        {tab === 5 && (
          <form
            className="box"
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.target;
              run(async () => {
                const { password, repeat } = Object.fromEntries(
                  new FormData(f),
                );
                if (password !== repeat) throw Error("Passwords must match");
                await checked(db.auth.updateUser({ password }));
                f.reset();
              }, "Password updated");
            }}
          >
            <h2>Account security</h2>
            <p>{user.email}</p>
            {["password", "repeat"].map((k) => (
              <label key={k}>
                {k === "password"
                  ? "New password (16+ characters)"
                  : "Repeat password"}
                <input
                  required
                  minLength={16}
                  maxLength={72}
                  type="password"
                  name={k}
                  autoComplete="new-password"
                />
              </label>
            ))}
            <button disabled={busy} className="primary">
              Change password
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
