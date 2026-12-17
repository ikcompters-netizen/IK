import { Welcome, More, matches, StoreFooter } from "./Home";
import { demo, variants, Page, Banner } from "./Store";
import { Intro, Viewer, Contact, Reviews } from "./Experience";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Truck,
  Heart,
  ShoppingCart,
  Search,
  ChevronDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  X,
  Flame,
  ShieldCheck,
  PackageCheck,
  Headphones,
  Menu,
} from "lucide-react";
import {
  siApple,
  siHp,
  siDell,
  siLenovo,
  siAsus,
  siAcer,
  siMsi,
} from "simple-icons";
import { createClient } from "@supabase/supabase-js";
import "@fontsource-variable/inter";
import "./style.css";
const db = createClient(
    "https://bwdlqokvpmajdbogdpfn.supabase.co",
    "sb_publishable_-SP5HNgQhkK1QvtIhVVsFw_Eg1RLu1c",
  ),
  brands = ["HP", "Dell", "Lenovo", "Apple", "ASUS", "Acer", "MSI"],
  cats = ["Business", "Gaming", "Student"],
  money = (n) => "Rs. " + n.toLocaleString("en-US");
function App() {
  const [data, D] = state(null),
    [modal, M] = state(location.pathname == "/admin" ? "Admin" : ""),
    [filter, F] = state(""),
    [query, Q] = state(""),
    [route, routeTo] = state(location.hash),
    [cart, C] = state(JSON.parse(localStorage.cart || "{}")),
    [wish, W] = state(JSON.parse(localStorage.wish || "[]")),
    [admin, A] = state(false),
    [orders, O] = state([]),
    [sort, T] = state(0),
    [busy, B] = state(false);
  useEffect(() => {
    const sync = () => {
      routeTo(location.hash);
      M("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  async function load() {
    let { data } = await db.from("ik_products").select().order("id");
    D(data);
    if (admin)
      O(
        (
          await db
            .from("ik_orders")
            .select()
            .order("created", { ascending: false })
        ).data || [],
      );
  }
  useEffect(() => {
    load();
  }, [admin]);
  useEffect(() => {
    localStorage.cart = JSON.stringify(cart);
    localStorage.wish = JSON.stringify(wish);
  }, [cart, wish]);
  const live = data?.length,
    products = live ? data : demo,
    key = (p) => (live ? "p" : "d") + p.id + (p.ram ? "-" + p.ram : ""),
    current = products.find((p) => route === "#/laptop/" + key(p)),
    bag = products.flatMap(variants).filter((p) => cart[key(p)]),
    total = bag.reduce((n, p) => n + p.price * cart[key(p)], 0),
    change = (p, n) => C({ ...cart, [key(p)]: (cart[key(p)] || 0) + n }),
    like = (p) =>
      W(
        wish.includes(key(p))
          ? wish.filter((x) => x != key(p))
          : [...wish, key(p)],
      );
  const [limits, L] = state({}),
    [recent, H] = state(() => JSON.parse(localStorage.ikRecent || "[]"));
  useEffect(() => {
    if (current)
      H((old) =>
        [key(current), ...old.filter((k) => k !== key(current))].slice(0, 4),
      );
  }, [route, live]);
  useEffect(() => {
    localStorage.ikRecent = JSON.stringify(recent);
  }, [recent]);
  const historyItems = recent
    .map((k) => products.find((p) => key(p) === k))
    .filter(Boolean);
  function shop(f = "", q = "") {
    L({});
    Q(q);
    F(f);
    M("");
    if (route) {
      history.pushState(null, "", "/");
      routeTo("");
    }
    requestAnimationFrame(() =>
      document.querySelector("main").scrollIntoView({ behavior: "smooth" }),
    );
  }
  const home = !filter && !query;
  let list = products.filter(
    (p) =>
      (!filter ||
        filter == "All Laptops" ||
        (filter.startsWith("Under Rs.") &&
          p.price <= parseInt(filter.slice(10)) * 1000) ||
        [p.category, p.condition].includes(filter) ||
        p.name.toLowerCase().startsWith(filter.toLowerCase()) ||
        (filter == "Wishlist" && wish.includes(key(p))) ||
        (filter == "Budget" && p.price <= 150000)) &&
      (home ||
        ((!limits.Brand || p.name.split(" ")[0] === limits.Brand) &&
          (!limits.Condition || p.condition === limits.Condition) &&
          (!limits.Use || p.category === limits.Use) &&
          (!limits.max || p.price <= +limits.max) &&
          (!limits.min || p.price >= +limits.min))) &&
      (p.name + " " + p.spec).toLowerCase().includes(query.toLowerCase()),
  );
  if (sort) list.sort((a, b) => sort * (a.price - b.price));
  async function save(request, next) {
    B(true);
    try {
      let { error } = await request;
      if (error) alert(error.message);
      else {
        next();
        load();
      }
    } finally {
      B(false);
    }
  }
  const form = (fields, submit, label, obj = {}) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(Object.fromEntries(new FormData(e.target)));
      }}
    >
      {fields.map((k) => (
        <label key={k}>
          {{
            price: "8/256 price",
            price16: "16/256 price",
            model_url: "3D model URL (.glb)",
          }[k] || k}
          {["category", "condition"].includes(k) ? (
            <select name={k} defaultValue={obj[k]}>
              {(k == "category" ? cats : ["New", "Used"]).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          ) : (
            <input
              required={!["rear", "model_url"].includes(k)}
              name={k}
              minLength={k == "phone" ? 10 : 1}
              maxLength={k == "phone" ? 20 : 500}
              placeholder={
                k == "photo"
                  ? "Image URL"
                  : k == "name"
                    ? "Brand and model"
                    : ""
              }
              defaultValue={obj[k]}
              min="1"
              type={
                {
                  email: "email",
                  password: "password",
                  price16: "number",
                  price: "number",
                }[k] || "text"
              }
            />
          )}
        </label>
      ))}
      <button className="blue" disabled={busy}>
        {label}
      </button>
    </form>
  );
  return (
    <>
      <aside>
        <section>
          <span>
            <Truck /> Nationwide delivery across Pakistan
          </span>
          <button onClick={() => M("Support")}>
            <Headphones /> 0345 9494 129
          </button>
        </section>
      </aside>
      <section className="header">
        <button className="logo" onClick={() => (location.href = "/")}>
          <img src="/ik.svg" alt="" /> IK Laptops
        </button>
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            shop("", query);
          }}
        >
          <input
            value={query}
            onChange={(e) => {
              Q(e.target.value);
              F("");
            }}
            placeholder="Search by brand, model or processor..."
          />
          <button aria-label="Search">
            <Search />
          </button>
        </form>
        <button aria-label="Wishlist" onClick={() => shop("Wishlist")}>
          <Heart />
          {wish.length || ""}
        </button>
        <button onClick={() => M("Cart")}>
          <ShoppingCart />
          <b>{bag.reduce((n, p) => n + cart[key(p)], 0)}</b>
          <strong>Cart</strong>
        </button>
      </section>
      <nav>
        <section>
          <button onClick={() => shop("All Laptops")}>
            <Menu /> All Laptops
          </button>
          <button onClick={() => M("Brands")}>
            Shop by Brand <ChevronDown />
          </button>
          {["New", "Used", "Gaming", "Business", "Student"].map((x) => (
            <button key={x} onClick={() => shop(x)}>
              {x} Laptops
            </button>
          ))}
          <button onClick={() => shop("Budget")}>
            <Flame /> Under 150K
          </button>
        </section>
      </nav>
      {current ? (
        <Page
          key={key(current)}
          live={live}
          p={current}
          money={money}
          shop={shop}
          add={(item) => {
            change(item, 1);
            M("Cart");
          }}
        >
          <Viewer model={current} />
          <Reviews db={db} product={key(current)} />
        </Page>
      ) : (
        <>
          {home && <Welcome products={products} live={live} shop={shop} />}
          <section className="brands">
            {brands.map((x, i) => (
              <button key={x} aria-label={x} onClick={() => shop(x)}>
                <svg
                  viewBox="0 0 24 24"
                  height={[42, 47, 85, 37, 82, 75, 68][i]}
                >
                  <path
                    d={
                      [siHp, siDell, siLenovo, siApple, siAsus, siAcer, siMsi][
                        i
                      ].path
                    }
                  />
                </svg>
              </button>
            ))}
          </section>
          <main>
            <section>
              {!live && (
                <p className="sample">
                  Preview catalogue · Sample prices and product photos
                </p>
              )}
              {!home && (
                <div className="refine">
                  <strong>{list.length} matches</strong>
                  {Object.entries({
                    Brand: [
                      ...new Set(products.map((p) => p.name.split(" ")[0])),
                    ],
                    Condition: ["New", "Used"],
                    Use: cats,
                  }).map(([label, options]) => (
                    <select
                      key={label}
                      aria-label={label}
                      value={limits[label] || ""}
                      onChange={(e) =>
                        L({ ...limits, [label]: e.target.value })
                      }
                    >
                      <option value="">{label}</option>
                      {options.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  ))}
                  {["min", "max"].map((k) => (
                    <input
                      key={k}
                      type="number"
                      min="0"
                      placeholder={k + " Rs."}
                      value={limits[k] || ""}
                      onChange={(e) => L({ ...limits, [k]: e.target.value })}
                    />
                  ))}
                  <button onClick={() => L({})}>Clear filters</button>
                </div>
              )}
              {home && historyItems.length > 0 && (
                <div className="recent">
                  <header>
                    <h2>Recently viewed</h2>
                    <button onClick={() => H([])}>Clear history</button>
                  </header>
                  <div>
                    {historyItems.map((p) => (
                      <a key={p.id} href={"#/laptop/" + key(p)}>
                        <img src={p.photo} />
                        <div>
                          {p.name}
                          <strong>{money(p.price)}</strong>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
              {(home ? ["Latest arrivals", "Used", "New", "Gaming"] : [""]).map(
                (group) => {
                  const items = !home
                    ? list
                    : group === "Latest arrivals"
                      ? [...list].reverse().slice(0, 4)
                      : list.filter((p) => matches(p, group)).slice(0, 4);
                  if (home && !items.length) return null;
                  return (
                    <div key={group} className="collection">
                      <header>
                        <h2>
                          {home
                            ? group +
                              (group === "Latest arrivals" ? "" : " laptops")
                            : query
                              ? "Search results"
                              : filter}
                        </h2>
                        {home ? (
                          <button
                            onClick={() =>
                              shop(
                                group === "Latest arrivals"
                                  ? "All Laptops"
                                  : group,
                              )
                            }
                          >
                            View all <ArrowRight />
                          </button>
                        ) : (
                          <>
                            {" "}
                            <select
                              onChange={(e) => T(+e.target.value)}
                              value={sort}
                            >
                              <option value="0">Featured</option>
                              <option value="1">Lowest price</option>
                              <option value="-1">Highest price</option>
                            </select>
                            <button onClick={() => shop()}>Reset</button>
                          </>
                        )}
                      </header>{" "}
                      <div className="grid">
                        {items.map((p) => (
                          <article key={p.id}>
                            <button className="heart" onClick={() => like(p)}>
                              <Heart
                                fill={wish.includes(key(p)) ? "red" : "none"}
                              />
                            </button>
                            <em className={p.condition}>{p.condition}</em>
                            <button
                              className="product"
                              onClick={() =>
                                (location.hash = "/laptop/" + key(p))
                              }
                            >
                              <img alt={p.name} src={p.photo} />
                              <img className="rear" src={p.rear || p.photo} />
                              <h3>{p.name}</h3>
                              {p.spec}
                              <br />
                              8GB RAM • 256GB SSD
                            </button>
                            <header>
                              <strong>{money(p.price)}</strong>
                              <button
                                onClick={() => {
                                  location.hash = "/laptop/" + key(p);
                                }}
                              >
                                Configure →
                              </button>
                            </header>
                          </article>
                        ))}
                      </div>
                    </div>
                  );
                },
              )}
              {!list.length && (
                <p>
                  No matches.{" "}
                  <a href="https://wa.me/923459494129">Ask us on WhatsApp</a> or{" "}
                  <button onClick={() => shop("All Laptops")}>
                    Browse all
                  </button>
                </p>
              )}
              {home && (
                <More
                  products={products}
                  code={key}
                  money={money}
                  shop={shop}
                  db={db}
                />
              )}
            </section>
          </main>
        </>
      )}
      <StoreFooter shop={shop} support={() => M("Support")} />
      {modal && (
        <div className="overlay" onClick={() => M("")}>
          <div className="panel" onClick={(e) => e.stopPropagation()}>
            <button style={{ float: "right" }} onClick={() => M("")}>
              <X />
            </button>
            <h2>
              {typeof modal == "string"
                ? modal
                : modal.edit
                  ? "Laptop details"
                  : "Laptop"}
            </h2>
            {modal == "Brands" &&
              brands.map((x) => (
                <button key={x} onClick={() => shop(x)}>
                  {x}
                </button>
              ))}
            {modal == "Support" && <Contact />}
            {modal == "Support" && (
              <p>
                We deliver laptops across Pakistan. Select a laptop and check
                out with your delivery address and phone number. Orders are
                confirmed by phone before dispatch. Payment is due on delivery.
              </p>
            )}

            {modal == "Cart" &&
              (bag.length ? (
                <>
                  {bag.map((p) => (
                    <header key={p.id}>
                      {p.name}
                      <button onClick={() => change(p, -1)}>−</button>
                      {cart[key(p)]}
                      <button onClick={() => change(p, 1)}>+</button>
                    </header>
                  ))}
                  <h3>Total: {money(total)}</h3>
                  <button className="blue" onClick={() => M("Checkout")}>
                    Checkout
                  </button>
                </>
              ) : (
                <p>Your cart is empty.</p>
              ))}
            {modal == "Checkout" && (
              <>
                {!live
                  ? "Demo only — no order will be sent."
                  : "Cash on delivery"}{" "}
                · {money(total)}
                {form(
                  ["customer", "phone", "address"],
                  (v) => {
                    if (!live) return M("Demo checkout complete");
                    let id = crypto.randomUUID();
                    save(
                      db.from("ik_orders").insert({
                        ...v,
                        id,
                        items: bag.map((p) => ({ ...p, qty: cart[key(p)] })),
                      }),
                      () => {
                        C({});
                        M("Order received: " + id);
                      },
                    );
                  },
                  live ? "Place order" : "Try checkout",
                )}
              </>
            )}
            {modal == "Admin" &&
              (admin ? (
                <>
                  <button
                    onClick={() => {
                      db.auth.signOut();
                      A(false);
                      M("");
                    }}
                  >
                    Sign out
                  </button>
                  <details>
                    <summary
                      style={{
                        position: "static",
                        cursor: "pointer",
                        margin: "16px 0",
                      }}
                    >
                      Change admin password
                    </summary>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const { password, confirm } = Object.fromEntries(
                          new FormData(form),
                        );
                        if (password !== confirm)
                          return alert("Passwords do not match");
                        const { error } = await db.auth.updateUser({
                          password,
                        });
                        if (error) return alert(error.message);
                        form.reset();
                        alert(
                          "Password updated. Save your new password securely.",
                        );
                      }}
                    >
                      <input
                        type="password"
                        name="password"
                        required
                        minLength={16}
                        maxLength={72}
                        autoComplete="new-password"
                        placeholder="New password (16+ characters)"
                      />
                      <input
                        type="password"
                        name="confirm"
                        required
                        autoComplete="new-password"
                        placeholder="Confirm password"
                      />
                      <button>Update password</button>
                    </form>
                  </details>
                  <button className="blue" onClick={() => M({ edit: {} })}>
                    Add laptop
                  </button>
                  {data?.map((p) => (
                    <header key={p.id}>
                      {p.name}
                      <button onClick={() => M({ edit: p })}>Edit</button>
                      <button
                        onClick={() =>
                          confirm("Delete laptop?") &&
                          save(
                            db.from("ik_products").delete().eq("id", p.id),
                            () => {},
                          )
                        }
                      >
                        Delete
                      </button>
                    </header>
                  ))}
                  <Reviews db={db} />
                  <h3>Orders ({orders.length})</h3>
                  {orders.map((o) => (
                    <article key={o.id}>
                      {o.id}
                      <p>
                        {o.customer} · {o.phone} · {o.address}
                      </p>
                      {o.items.map((i, j) => (
                        <p key={j}>
                          {String(i?.name)} × {String(i?.qty)}
                        </p>
                      ))}
                      <select
                        value={o.status}
                        onChange={(e) =>
                          save(
                            db
                              .from("ik_orders")
                              .update({ status: e.target.value })
                              .eq("id", o.id),
                            () => {},
                          )
                        }
                      >
                        {[
                          "Pending",
                          "Confirmed",
                          "Shipped",
                          "Delivered",
                          "Cancelled",
                        ].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </article>
                  ))}
                </>
              ) : (
                form(
                  ["email", "password"],
                  async (v) => {
                    let { data, error } = await db.auth.signInWithPassword(v);
                    if (data.user?.app_metadata.ik_role == "admin") A(true);
                    else {
                      db.auth.signOut();
                      alert(error?.message || "Admin access required");
                    }
                  },
                  "Sign in",
                )
              ))}
            {modal.edit &&
              form(
                [
                  "name",
                  "spec",
                  "price",
                  "price16",
                  "model_url",
                  "photo",
                  "rear",
                  "category",
                  "condition",
                ],
                (v) =>
                  save(
                    db.from("ik_products").upsert({ ...modal.edit, ...v }),
                    () => M("Admin"),
                  ),
                "Save laptop",
                modal.edit,
              )}
          </div>
        </div>
      )}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
