import React, { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { db } from "./lib/supabase";
import { accessories, accessory } from "./lib/catalog";
import { productKey, variants } from "./lib/products";
import { currentRoute, metadata } from "./lib/product";
import { money } from "./lib/money";
import { read, write } from "./lib/localStore";
import { cartCount, cartTotal } from "./lib/cart";
import { chargerMatch } from "./components/Chargers";
import { useCatalog } from "./lib/useCatalog";
import { Welcome, StoreFooter } from "./pages/Home";
import { Page } from "./pages/Product";
import Checkout from "./pages/Checkout";
import { Portal } from "./pages/Account";
import { Reviews } from "./pages/Experience";
import RepairFinder from "./pages/RepairFinder";
import Storefront from "./pages/Storefront";
import TopBar from "./components/TopBar";
import Header from "./components/Header";
import Nav from "./components/Nav";
import MobileBar from "./components/MobileBar";
import SiteModal from "./components/SiteModal";
import BrandStrip from "./components/BrandStrip";

const brands = ["HP", "Dell", "Lenovo", "Apple", "ASUS", "Acer", "MSI"];

const initialTheme = () => {
  try {
    return localStorage.getItem("theme") === "dark";
  } catch {
    return false;
  }
};

export default function App() {
  const [dark, setDark] = useState(initialTheme);
  const [news, setNews] = useState("");
  const { products, loaded, failed } = useCatalog();
  const [modal, setModal] = useState("");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [route, routeTo] = useState(currentRoute);
  const [cart, setCart] = useState(() => read("cart", {}));
  const [wish, setWish] = useState(() => read("wish", []));
  const [sort, setSort] = useState(0);
  const [limits, setLimits] = useState({});
  const [recent, setRecent] = useState(() => read("ikRecent", []));

  useEffect(() => {
    document.body.classList.toggle("night", dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      /* storage blocked */
    }
    return () => document.body.classList.remove("night");
  }, [dark]);

  useEffect(() => {
    db.from("ik_management")
      .select("kind,info")
      .eq("kind", "Announcement")
      .order("created", { ascending: false })
      .limit(1)
      .then(({ data, error }) => {
        if (!error) setNews(data?.[0]?.info?.name || "");
      });
  }, []);

  useEffect(() => {
    const sync = () => {
      routeTo(currentRoute());
      setModal("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    write("cart", cart);
    write("wish", wish);
  }, [cart, wish]);

  const code = productKey;
  const current = products.find((p) => route === "#/laptop/" + code(p));

  useEffect(() => metadata(current), [current]);

  useEffect(() => {
    if (!current) return;
    setRecent((old) =>
      [code(current), ...old.filter((k) => k !== code(current))].slice(0, 4),
    );
  }, [route, products.length]);

  useEffect(() => {
    write("ikRecent", recent);
  }, [recent]);

  const bag = products
    .flatMap(variants)
    .filter((p) => p.price > 0 && cart[code(p)]);
  const total = cartTotal(bag, cart, code);
  // Quantities never go below zero and empty lines leave the cart.
  const change = (p, n) => {
    const item = code(p);
    const qty = Math.max(0, (cart[item] || 0) + n);
    const next = { ...cart };
    if (qty) next[item] = qty;
    else delete next[item];
    setCart(next);
  };
  const like = (p) =>
    setWish(
      wish.includes(code(p))
        ? wish.filter((x) => x !== code(p))
        : [...wish, code(p)],
    );

  function shop(nextFilter = "", nextQuery = "") {
    setLimits({});
    setQuery(nextQuery);
    setFilter(nextFilter);
    setModal("");
    if (route) {
      history.pushState(null, "", "/");
      routeTo("");
    }
    requestAnimationFrame(() =>
      document.querySelector("main")?.scrollIntoView({ behavior: "smooth" }),
    );
  }

  const laptops = products.filter((p) => !accessory(p));
  const gear = accessories.includes(filter) || filter === "Accessories";
  const home = !filter && !query;

  const list = products.filter(
    (p) =>
      (!accessory(p) || gear || !filter || filter === "Wishlist") &&
      (!filter ||
        (filter === "Accessories" && accessory(p)) ||
        filter === "All Laptops" ||
        (filter.startsWith("Under Rs.") &&
          p.price <= parseInt(filter.slice(10)) * 1000) ||
        [p.category, p.condition].includes(filter) ||
        p.name.toLowerCase().startsWith(filter.toLowerCase()) ||
        (filter === "Wishlist" && wish.includes(code(p))) ||
        (filter === "Budget" && p.price <= 150000)) &&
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

  const historyItems = recent
    .map((k) => products.find((p) => code(p) === k))
    .filter(Boolean);

  const openCart = () => setModal("Cart");
  const closeModal = () => setModal("");

  return (
    <>
      {news && <div className="news">{news}</div>}
      <TopBar
        dark={dark}
        toggleTheme={() => setDark(!dark)}
        onSupport={() => setModal("Support")}
      />
      <Header
        query={query}
        onQuery={(value) => {
          setQuery(value);
          setFilter("");
        }}
        suggestions={list}
        shop={shop}
        wishCount={wish.length}
        cartCount={cartCount(bag, cart, code)}
        onCart={openCart}
        onSubmit={() => shop("", query)}
        money={money}
      />
      <Nav shop={shop} onBrands={() => setModal("Brands")} />

      {route === "#/account" || route.startsWith("#/track/") ? (
        <Portal key={route} route={route} db={db} />
      ) : route === "#/checkout" ? (
        <Checkout
          db={db}
          bag={bag}
          code={code}
          cart={cart}
          clear={() => setCart({})}
          change={change}
          total={total}
          money={money}
          loading={!loaded}
          failed={failed}
        />
      ) : current ? (
        <Page
          key={code(current)}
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
            setModal("Cart");
          }}
        >
          <Reviews db={db} product={code(current)} productName={current.name} />
        </Page>
      ) : (
        <>
          <RepairFinder products={products} />
          {home && <Welcome products={laptops} shop={shop} />}
          <BrandStrip shop={shop} />
          <Storefront
            products={products}
            laptops={laptops}
            list={list}
            loaded={loaded}
            failed={failed}
            filter={filter}
            query={query}
            home={home}
            gear={gear}
            wish={wish}
            like={like}
            code={code}
            sort={sort}
            setSort={setSort}
            shop={shop}
            money={money}
            limits={limits}
            setLimits={setLimits}
            historyItems={historyItems}
            clearHistory={() => setRecent([])}
            db={db}
          />
        </>
      )}

      <a
        className="waFloat"
        aria-label="WhatsApp IK"
        href="https://wa.me/923459494129"
      >
        <MessageCircle />
      </a>
      <MobileBar shop={shop} onCart={openCart} />
      <StoreFooter shop={shop} support={() => setModal("Support")} />
      <SiteModal
        name={modal}
        close={closeModal}
        brands={brands}
        shop={shop}
        bag={bag}
        cart={cart}
        code={code}
        change={change}
        total={total}
        money={money}
      />
    </>
  );
}
