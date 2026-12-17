import RepairFinder from "./RepairFinder";
import { categoryLabel } from "./catalog.mjs";
import { chargerMatch } from "./Chargers";
import Accessories from "./Accessories";
import { accessories, accessory } from "./catalog.mjs";
import { productPath, currentRoute, metadata } from "./product";
import { Portal } from "./Business";
import { MessageCircle } from "lucide-react";
import { Welcome, More, matches, StoreFooter } from "./Home";
import { variants, Page } from "./Store";
import Checkout from "./Checkout";
import { Contact, Reviews } from "./Experience";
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
import { catalogURL, publishableKey } from "./catalog.mjs";
const db = createClient(catalogURL, publishableKey),
  brands = ["HP", "Dell", "Lenovo", "Apple", "ASUS", "Acer", "MSI"],
  cats = ["Business", "Gaming", "Student"],
  money = (n) => "Rs. " + n.toLocaleString("en-US");
function App() {
  const [dark, theme] = state(localStorage.theme === "dark"),
    [news, setNews] = state("");
  useEffect(() => {
    document.body.classList.toggle("night", dark);
    localStorage.theme = dark ? "dark" : "light";
    return () => document.body.classList.remove("night");
  }, [dark]);
  useEffect(() => {
    db.from("ik_management")
      .select("info")
      .eq("kind", "Announcement")
      .order("created", { ascending: false })
      .limit(1)
      .then(({ data }) => setNews(data?.[0]?.info?.name));
  }, []);
  const [data, D] = state(null),
    [modal, M] = state(""),
    [filter, F] = state(""),
    [query, Q] = state(""),
    [route, routeTo] = state(currentRoute()),
    [cart, C] = state(JSON.parse(localStorage.cart || "{}")),
    [wish, W] = state(JSON.parse(localStorage.wish || "[]")),
    [sort, T] = state(0),
    [failed, fail] = state(false);
  useEffect(() => {
    const sync = () => {
      routeTo(currentRoute());
      M("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  async function load() {
    const { data, error } = await db
      .from("ik_products")
      .select()
      .eq("published", true)
      .order("id");
    fail(!!error);
    D(
      (data || []).map((p) =>
        ((p.category === "Video cables" &&
          ((p.id >= 155 && p.id <= 170 && p.id !== 159) ||
            [194, 195, 196].includes(p.id))) ||
          (p.category === "Keyboards" &&
            ((p.id >= 181 && p.id <= 190) || [199, 200].includes(p.id))) ||
          (p.category === "Mice" &&
            ((p.id >= 171 && p.id <= 180) || [197, 198].includes(p.id)))) &&
        /^\/(gear\/|cable\.jpg$|keyboard\.jpg$|mouse\.jpg$)/.test(p.photo)
          ? { ...p, photo: `/gear/${p.id}.jpg` }
          : p,
      ),
    );
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    localStorage.cart = JSON.stringify(cart);
    localStorage.wish = JSON.stringify(wish);
  }, [cart, wish]);
  const products = data || [],
    key = (p) => "p" + p.id + (p.ram ? "-" + p.ram : ""),
    current = products.find((p) => route === "#/laptop/" + key(p)),
    bag = products.flatMap(variants).filter((p) => p.price > 0 && cart[key(p)]),
    total = bag.reduce((n, p) => n + p.price * cart[key(p)], 0),
    change = (p, n) => C({ ...cart, [key(p)]: (cart[key(p)] || 0) + n }),
    like = (p) =>
      W(
        wish.includes(key(p))
          ? wish.filter((x) => x != key(p))
          : [...wish, key(p)],
      );
  useEffect(() => metadata(current), [current]);
  const [limits, L] = state({}),
    [recent, H] = state(() => JSON.parse(localStorage.ikRecent || "[]"));
  useEffect(() => {
    if (current)
      H((old) =>
        [key(current), ...old.filter((k) => k !== key(current))].slice(0, 4),
      );
  }, [route, data]);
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
  const laptops = products.filter((p) => !accessory(p)),
    gear = accessories.includes(filter) || filter === "Accessories";
  const home = !filter && !query;
  let list = products.filter(
    (p) =>
      (!accessory(p) || gear || !filter || filter === "Wishlist") &&
      (!filter ||
        (filter === "Accessories" && accessory(p)) ||
        filter == "All Laptops" ||
        (filter.startsWith("Under Rs.") &&
          p.price <= parseInt(filter.slice(10)) * 1000) ||
        [p.category, p.condition].includes(filter) ||
        p.name.toLowerCase().startsWith(filter.toLowerCase()) ||
        (filter == "Wishlist" && wish.includes(key(p))) ||
        (filter == "Budget" && p.price <= 150000)) &&
      (filter !== "Laptop chargers" || chargerMatch(p, limits)) &&
      (home ||
        ((!limits.Brand || p.name.split(" ")[0] === limits.Brand) &&
          (!limits.Condition || p.condition === limits.Condition) &&
          (!limits.Category || p.category === limits.Category) &&
          (!limits.max || p.price <= +limits.max) &&
          (!limits.min || p.price >= +limits.min))) &&
      (
        p.name +
        " " +
        p.spec +
        " " +
        p.category +
        " " +
        Object.values(p.details || {}).join(" ") +
        (p.category === "Mice" ? " mouse" : "")
      )
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  if (sort) list.sort((a, b) => sort * (a.price - b.price));
  return (
    <>
      {news && <div className="news">{news}</div>}
      <aside>
        <section>
          <span>
            <Truck /> Nationwide delivery across Pakistan
          </span>
          <button onClick={() => (location.hash = "/account")}>
            Account & tracking
          </button>
          <button aria-label="Toggle theme" onClick={() => theme(!dark)}>
            {dark ? "Light" : "Dark"}
          </button>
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
            placeholder="Search laptops, chargers, cables, mice and keyboards…"
          />
          {query && (
            <div className="suggest">
              {list.slice(0, 5).map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => {
                    Q("");
                    location.href = productPath(p);
                  }}
                >
                  <img src={p.photo} />
                  {p.name} · {p.price ? money(p.price) : "Ask for price"}
                </button>
              ))}
            </div>
          )}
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
          <button onClick={() => shop("Accessories")}>Accessories</button>
          <button onClick={() => shop("Laptop chargers")}>Chargers</button>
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
      {route === "#/account" || route.startsWith("#/track/") ? (
        <Portal key={route} route={route} db={db} />
      ) : route === "#/checkout" ? (
        <Checkout
          db={db}
          bag={bag}
          code={key}
          cart={cart}
          clear={() => C({})}
          change={change}
          total={total}
          money={money}
          loading={!data}
          failed={failed}
        />
      ) : current ? (
        <Page
          key={key(current)}
          p={current}
          money={money}
          shop={shop}
          related={products
            .filter(
              (p) =>
                p.id !== current.id &&
                p.stock !== 0 &&
                (accessory(current)
                  ? p.category === current.category
                  : !accessory(p)),
            )
            .sort(
              (a, b) =>
                Math.abs(a.price - current.price) -
                Math.abs(b.price - current.price),
            )
            .slice(0, 3)}
          add={(item, buy) => {
            change(item, 1);
            if (buy) {
              location.hash = "/checkout";
              return;
            }
            M("Cart");
          }}
        >
          <Reviews db={db} product={key(current)} />
        </Page>
      ) : (
        <>
          <RepairFinder products={products} />
          {home && <Welcome products={laptops} shop={shop} />}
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
              {(home || gear) && (
                <Accessories
                  shop={shop}
                  filter={filter}
                  limits={limits}
                  update={L}
                />
              )}
              {!home && (
                <div className="refine">
                  <strong>{list.length} matches</strong>
                  {Object.entries({
                    Brand: [
                      ...new Set(products.map((p) => p.name.split(" ")[0])),
                    ],
                    Condition: ["New", "Used"],
                    Category: [...cats, ...accessories],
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
                        <option value={x} key={x}>
                          {categoryLabel(x)}
                        </option>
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
                      <a key={p.id} href={productPath(p)}>
                        <img src={p.photo} />
                        <div>
                          {p.name}
                          <strong>
                            {p.price ? money(p.price) : "Ask for price"}
                          </strong>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
              {(home
                ? ["Latest arrivals", "Accessories", "Used", "New", "Gaming"]
                : [""]
              ).map((group) => {
                const items = !home
                  ? list
                  : group === "Accessories"
                    ? products.filter(accessory).slice(0, 4)
                    : group === "Latest arrivals"
                      ? [...laptops].reverse().slice(0, 4)
                      : laptops.filter((p) => matches(p, group)).slice(0, 4);
                if (home && !items.length) return null;
                return (
                  <div key={group} className="collection">
                    <header>
                      <h2>
                        {home
                          ? group +
                            (["Latest arrivals", "Accessories"].includes(group)
                              ? ""
                              : " laptops")
                          : query
                            ? "Search results"
                            : categoryLabel(filter)}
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
                          <a
                            className="product"
                            href={productPath(p)}
                            style={{ textDecoration: "none" }}
                          >
                            <img alt={p.name} src={p.photo} />
                            {p.rear && p.rear !== p.photo && (
                              <img className="rear" alt="" src={p.rear} />
                            )}
                            <h3>{p.name}</h3>
                            {!p.price
                              ? "Availability on request"
                              : p.stock === 0
                                ? "Sold out"
                                : p.stock > 0
                                  ? `${p.stock} in stock`
                                  : "Check stock"}
                            <br />
                            {p.spec}
                            <br />
                            {accessory(p)
                              ? categoryLabel(p.category)
                              : "8GB RAM • 256GB SSD"}
                          </a>
                          <header>
                            <strong>
                              {p.price ? money(p.price) : "Ask for price"}
                            </strong>
                            <button
                              onClick={() => {
                                location.href = productPath(p);
                              }}
                            >
                              {accessory(p) ? "View details" : "Configure"} →
                            </button>
                          </header>
                        </article>
                      ))}
                    </div>
                  </div>
                );
              })}
              {!list.length && (
                <p>
                  {failed
                    ? "Catalogue unavailable. Please refresh."
                    : !data
                      ? "Loading laptops…"
                      : products.length
                        ? "No matches."
                        : "No products are currently listed."}{" "}
                  <a href="https://wa.me/923459494129">Ask us on WhatsApp</a> or{" "}
                  <button onClick={() => shop("All Laptops")}>
                    Browse all
                  </button>
                </p>
              )}
              {home && (
                <More
                  products={laptops}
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
      <a
        className="waFloat"
        aria-label="WhatsApp IK"
        href="https://wa.me/923459494129"
      >
        <MessageCircle />
      </a>
      <div className="mobileBar">
        <a href="/">Home</a>
        <button onClick={() => shop("All Laptops")}>Shop</button>
        <button onClick={() => shop("Wishlist")}>Saved</button>
        <button onClick={() => M("Cart")}>Cart</button>
        <a href="#/account">Account</a>
      </div>
      <StoreFooter shop={shop} support={() => M("Support")} />
      {modal && (
        <div className="overlay" onClick={() => M("")}>
          <div className="panel" onClick={(e) => e.stopPropagation()}>
            <button style={{ float: "right" }} onClick={() => M("")}>
              <X />
            </button>
            <h2>{modal}</h2>
            {modal == "Brands" &&
              brands.map((x) => (
                <button key={x} onClick={() => shop(x)}>
                  {x}
                </button>
              ))}
            {modal == "Support" && <Contact />}
            {modal == "Support" && (
              <p>
                We deliver across Pakistan. Select a product and check out with
                your delivery address and phone number. Orders are confirmed by
                phone before dispatch. Confirm payment details with the shop
                before sending funds.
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
                  <button
                    className="blue"
                    onClick={() => (location.hash = "/checkout")}
                  >
                    Checkout
                  </button>
                </>
              ) : (
                <p>Your cart is empty.</p>
              ))}
          </div>
        </div>
      )}
    </>
  );
}
import Admin from "./Admin";
function Root() {
  const path = () =>
    location.pathname.replace(/\/$/, "") === "/admin" ||
    location.hash === "#/admin";
  const [admin, set] = state(path);
  useEffect(() => {
    const sync = () => set(path());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return admin ? <Admin db={db} money={money} /> : <App />;
}
createRoot(document.querySelector("#root")).render(<Root />);
import "./brand.css";
