import React, { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";
import { db } from "./lib/supabase";
import { isGear, accessory, searchScope } from "./lib/catalog";
import { productKey, variants } from "./lib/products";
import { currentRoute, metadata } from "./lib/product";
import { money } from "./lib/money";
import { read, write } from "./lib/localStore";
import { cartCount, cartTotal } from "./lib/cart";
import { chargerMatch } from "./components/Chargers";
import { facetsFor, matchesFacets } from "./lib/specs";
import { searchProducts, suggestProducts } from "./lib/search";
import { useCatalog } from "./lib/useCatalog";
import { useProductStats } from "./lib/useProductStats";
import { Welcome, StoreFooter } from "./pages/Home";
import { Page } from "./pages/Product";
import { Reviews } from "./pages/Experience";
import Questions from "./components/Questions";
import Storefront from "./pages/Storefront";
import CompareTray, { COMPARE_LIMIT } from "./components/CompareTray";
import CompareTable from "./components/CompareTable";
import TopBar from "./components/TopBar";
import Header from "./components/Header";
import Nav from "./components/Nav";
import MobileBar from "./components/MobileBar";
import SiteModal from "./components/SiteModal";
import BrandStrip from "./components/BrandStrip";
import "./styles/storefront-extras.css";

const Checkout = lazy(() => import("./pages/Checkout"));
const Portal = lazy(() =>
  import("./pages/Account").then((module) => ({ default: module.Portal })),
);
const RepairFinder = lazy(() => import("./pages/RepairFinder"));

const brands = ["HP", "Dell", "Lenovo", "Apple", "ASUS", "Acer", "MSI"];
const code = productKey;

const initialTheme = () => {
  try {
    return localStorage.getItem("theme") === "dark";
  } catch {
    return false;
  }
};

/** Placeholder while a lazily loaded page arrives. */
const Loading = ({ label }) => (
  <main className="loadingPage" aria-live="polite">
    {label}
  </main>
);

export default function App() {
  const [dark, setDark] = useState(initialTheme);
  const [news, setNews] = useState("");
  const { products, loaded, failed } = useCatalog();
  const stats = useProductStats();
  const [modal, setModal] = useState("");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [route, routeTo] = useState(currentRoute);
  const [cart, setCart] = useState(() => read("cart", {}));
  const [wish, setWish] = useState(() => read("wish", []));
  const [compare, setCompare] = useState(() => read("compare", []));
  const [sort, setSort] = useState(0);
  const [limits, setLimits] = useState({});
  const [recent, setRecent] = useState(() => read("ikRecent", []));
  const [compareOpen, setCompareOpen] = useState(false);
  const [user, setUser] = useState(null);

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
    write("compare", compare);
  }, [cart, wish, compare]);

  // A signed-in buyer keeps the same cart on every device. The local cart wins
  // when both exist, so nothing in the browser is silently replaced.
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_, session) => {
      const account = session?.user || null;
      setUser(account);
      if (!account) return;
      db.from("ik_carts")
        .select("items")
        .eq("buyer", account.id)
        .maybeSingle()
        .then(({ data: row, error }) => {
          if (error || !row?.items) return;
          const server = row.items;
          if (Object.keys(server).length)
            setCart((local) => (Object.keys(local).length ? local : server));
        });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      db.from("ik_carts")
        .upsert({ buyer: user.id, items: cart })
        .then(({ error }) => {
          if (error) console.warn("Cart not saved:", error.message);
        });
    }, 700);
    return () => clearTimeout(timer);
  }, [cart, user]);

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

  const toggleCompare = (p) =>
    setCompare((old) =>
      old.includes(p.id)
        ? old.filter((id) => id !== p.id)
        : old.length >= COMPARE_LIMIT
          ? old
          : [...old, p.id],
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
  const gear = isGear(filter);
  // The charger finder is used on the chargers page and on the accessories
  // hub, so its filters apply wherever a shopper has set them.
  const chargerFilters = Object.values(limits.charger || {}).some(Boolean);
  // Laptops and accessories are separate shops: the header search only looks
  // at the one you are browsing (see searchScope).
  const scope = useMemo(
    () => searchScope(products, filter),
    [products, filter],
  );
  const home = !filter && !query;
  const facets = useMemo(() => facetsFor(products), [products]);

  const list = useMemo(() => {
    const base = (query.trim() ? scope : products).filter(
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
        (!chargerFilters || chargerMatch(p, limits)) &&
        matchesFacets(p, limits) &&
        (!limits.max || p.price <= +limits.max) &&
        (!limits.min || p.price >= +limits.min),
    );

    const searched = query.trim() ? searchProducts(base, query) : base;
    const ordered = [...searched];

    if (sort === 1) ordered.sort((a, b) => a.price - b.price);
    else if (sort === -1) ordered.sort((a, b) => b.price - a.price);
    else if (sort === 2) ordered.sort((a, b) => b.id - a.id);
    else if (sort === 3)
      ordered.sort(
        (a, b) =>
          (stats[b.id]?.rating || 0) - (stats[a.id]?.rating || 0) ||
          (stats[b.id]?.reviews || 0) - (stats[a.id]?.reviews || 0),
      );
    else if (sort === 4)
      ordered.sort(
        (a, b) =>
          (stats[b.id]?.sold || 0) - (stats[a.id]?.sold || 0) || b.id - a.id,
      );

    return ordered;
    // `wish` and `stats` change the result set and the ordering respectively.
  }, [
    products,
    filter,
    query,
    limits,
    wish,
    sort,
    stats,
    gear,
    scope,
    chargerFilters,
  ]);

  const suggestions = useMemo(
    () => suggestProducts(scope, query, 6),
    [scope, query],
  );

  const historyItems = recent
    .map((k) => products.find((p) => code(p) === k))
    .filter(Boolean);

  const compareProducts = compare
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);

  const openCart = () => setModal("Cart");
  const closeModal = () => setModal("");

  return (
    <>
      {!route && (
        <a className="skipLink" href="#catalog">
          Skip to catalogue
        </a>
      )}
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
        suggestions={suggestions}
        shop={shop}
        wishCount={wish.length}
        cartCount={cartCount(bag, cart, code)}
        onCart={openCart}
        // Searching inside the accessories shop (or the wishlist) stays there.
        onSubmit={() =>
          shop(gear || filter === "Wishlist" ? filter : "", query)
        }
        money={money}
      />
      <Nav shop={shop} onBrands={() => setModal("Brands")} />

      {route === "#/account" || route.startsWith("#/track/") ? (
        <Suspense fallback={<Loading>Loading your account…</Loading>}>
          <Portal key={route} route={route} db={db} />
        </Suspense>
      ) : route === "#/checkout" ? (
        <Suspense fallback={<Loading>Loading checkout…</Loading>}>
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
        </Suspense>
      ) : current ? (
        <Page
          key={code(current)}
          p={current}
          money={money}
          shop={shop}
          stats={stats[current.id]}
          comparing={compare.includes(current.id)}
          onCompare={toggleCompare}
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
          <Questions db={db} product={code(current)} />
        </Page>
      ) : (
        <>
          <Suspense fallback={null}>
            <RepairFinder products={products} />
          </Suspense>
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
            facets={facets}
            stats={stats}
            compare={compare}
            onCompare={toggleCompare}
          />
        </>
      )}

      <CompareTray
        products={compareProducts}
        onRemove={(p) => toggleCompare(p)}
        onOpen={() => setCompareOpen(true)}
        onClear={() => setCompare([])}
      />
      {compareOpen && (
        <CompareTable
          products={compareProducts}
          stats={stats}
          onClose={() => setCompareOpen(false)}
        />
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
