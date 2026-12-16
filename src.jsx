import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Truck,
  Heart,
  ShoppingCart,
  Search,
  UserRound,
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
const demo = [
  "HP EliteBook 840 G8",
  "Dell G15 5530",
  "Apple MacBook Air M3",
  "Lenovo ThinkPad T14",
  "ASUS TUF F15",
  "Acer Aspire 5",
  "MSI Katana 15",
].map((name, id) => ({
  name,
  id,
  price: [94500, 259000, 315000, 110000, 242000, 149000, 320000][id],
  condition: id % 3 ? "New" : "Used",
  spec:
    [
      "Core i5 11th Gen",
      "Core i7 • RTX 4050",
      "M3 • 13.6 inch",
      "Ryzen 5 Pro",
      "Core i7 • RTX 3050",
      "Core i5 13th Gen",
      "Core i7 • RTX 4060",
    ][id] + " • 16GB RAM • 512GB SSD",
  photo:
    ["business", "game", "mac", "business", "game", "business", "game"][id] +
    ".jpg",
  category: cats[[0, 1, 2, 0, 1, 2, 1][id]],
}));
function App() {
  const [data, D] = state(null),
    [modal, M] = state(location.pathname == "/admin" ? "Admin" : ""),
    [filter, F] = state(""),
    [query, Q] = state(""),
    [slide, S] = state(0),
    [cart, C] = state(JSON.parse(localStorage.cart || "{}")),
    [wish, W] = state(JSON.parse(localStorage.wish || "[]")),
    [admin, A] = state(false),
    [orders, O] = state([]),
    [sort, T] = state(0),
    [busy, B] = state(false);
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
    key = (p) => (live ? "p" : "d") + p.id,
    bag = products.filter((p) => cart[key(p)]),
    total = bag.reduce((n, p) => n + p.price * cart[key(p)], 0),
    change = (p, n) => C({ ...cart, [key(p)]: (cart[key(p)] || 0) + n }),
    like = (p) =>
      W(
        wish.includes(key(p))
          ? wish.filter((x) => x != key(p))
          : [...wish, key(p)],
      );
  function shop(f = "", q = "") {
    Q(q);
    F(f);
    M("");
    document.querySelector("main").scrollIntoView({ behavior: "smooth" });
  }
  let list = products.filter(
    (p) =>
      (!filter ||
        filter == "All Laptops" ||
        [p.category, p.condition].includes(filter) ||
        p.name.toLowerCase().startsWith(filter.toLowerCase()) ||
        (filter == "Wishlist" && wish.includes(key(p))) ||
        (filter == "Budget" && p.price <= 150000)) &&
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
          {k}
          {["category", "condition"].includes(k) ? (
            <select name={k} defaultValue={obj[k]}>
              {(k == "category" ? cats : ["New", "Used"]).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          ) : (
            <input
              required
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
                { email: "email", password: "password", price: "number" }[k] ||
                "text"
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
  const detail = (p) => (
    <>
      <img src={p.photo} />
      <h2>{p.name}</h2>
      {p.condition} · {p.spec}
      <h3>{money(p.price)}</h3>
      <button
        className="blue"
        onClick={() => {
          change(p, 1);
          M("Cart");
        }}
      >
        Add to cart <ShoppingCart />
      </button>
    </>
  );
  return (
    <>
      <aside>
        <section>
          <span>
            <Truck /> Nationwide delivery across Pakistan
          </span>
          <button onClick={() => M("Support")}>
            <Headphones /> Help & Support
          </button>
        </section>
      </aside>
      <section className="header">
        <button className="logo" onClick={() => (location.href = "/")}>
          <img src="/ik.svg" alt="IK" /> Laptops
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
        <button title="Admin login" onClick={() => M("Admin")}>
          <UserRound />
        </button>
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
          <button onClick={() => shop()}>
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
      <section className="hero" style={{ "--h": slide * 70 + "deg" }}>
        <div>
          <small>
            ●　
            {
              ["APPLE MACBOOK SERIES", "BUSINESS SERIES", "STUDENT SERIES"][
                slide
              ]
            }
          </small>
          <h1>{["MacBook Air", "Work smarter", "Study anywhere"][slide]}</h1>
          <p>
            {
              [
                "Supercharged by M3. Built for more.",
                "Power through your workday.",
                "Lightweight laptops for learning.",
              ][slide]
            }
          </p>
          <button
            className="blue"
            onClick={() => shop(["Apple", "Business", "Student"][slide])}
          >
            Shop Now <ArrowRight />
          </button>
        </div>
        <footer>
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              aria-label={"Slide " + (i + 1)}
              className={i == slide ? "on" : ""}
              onClick={() => S(i)}
            />
          ))}
        </footer>
        <summary>
          <button aria-label="Previous" onClick={() => S((slide + 2) % 3)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next" onClick={() => S((slide + 1) % 3)}>
            <ChevronRight />
          </button>
        </summary>
      </section>
      <section className="brands">
        {brands.map((x, i) => (
          <button key={x} aria-label={x} onClick={() => shop(x)}>
            <svg viewBox="0 0 24 24" height={[42, 47, 85, 37, 82, 75, 68][i]}>
              <path
                d={
                  [siHp, siDell, siLenovo, siApple, siAsus, siAcer, siMsi][i]
                    .path
                }
              />
            </svg>
          </button>
        ))}
      </section>
      <main>
        <section>
          <header>
            <h2>{query ? "Search results" : filter || "Featured Laptops"}</h2>
            {filter || query ? (
              <>
                <select onChange={(e) => T(+e.target.value)} value={sort}>
                  <option value="0">Featured</option>
                  <option value="1">Lowest price</option>
                  <option value="-1">Highest price</option>
                </select>
                <button onClick={() => shop()}>Reset</button>
              </>
            ) : (
              <button onClick={() => shop("All Laptops")}>
                View All <ArrowRight />
              </button>
            )}
          </header>
          <div className="grid">
            {list.map((p) => (
              <article key={p.id}>
                <button className="heart" onClick={() => like(p)}>
                  <Heart fill={wish.includes(key(p)) ? "red" : "none"} />
                </button>
                <em className={p.condition}>{p.condition}</em>
                <button className="product" onClick={() => M(p)}>
                  <img
                    style={{ filter: p.id === 3 ? "hue-rotate(100deg)" : "" }}
                    src={p.photo}
                  />
                  <h3>{p.name}</h3>
                  {p.spec}
                </button>
                <header>
                  <strong>{money(p.price)}</strong>
                  <button
                    onClick={() => {
                      change(p, 1);
                      M("Cart");
                    }}
                  >
                    <ShoppingCart />
                  </button>
                </header>
              </article>
            ))}
          </div>
          {!list.length && (
            <p>
              No matching laptops.{" "}
              <button onClick={() => shop()}>Browse all</button>
            </p>
          )}
          {!live && <p>Preview catalogue · Sample pricing and images</p>}
          <header>
            © IK Laptops<button onClick={() => M("Admin")}>Admin panel</button>
          </header>
        </section>
      </main>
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
            {modal == "Support" && (
              <p>
                We deliver laptops across Pakistan. Select a laptop and check
                out with your delivery address and phone number. Orders are
                confirmed by phone before dispatch. Payment is due on delivery.
              </p>
            )}
            {modal.name && detail(modal)}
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
                      db
                        .from("ik_orders")
                        .insert({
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
                ["name", "spec", "price", "photo", "category", "condition"],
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
