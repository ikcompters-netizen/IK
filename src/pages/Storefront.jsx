import React from "react";
import { ArrowRight } from "lucide-react";
import { accessory, categoryLabel } from "../lib/catalog";
import ProductCard from "../components/ProductCard";
import RefineBar from "../components/RefineBar";
import RecentViews from "../components/RecentViews";
import Accessories from "../components/Accessories";
import { More, matches } from "./Home";

// Accessories are not a laptop collection: they get their own band at the top
// of the home page and their own page, so they no longer repeat here as a
// fourth grid of laptop-looking cards.
const groupsFor = (home) =>
  home ? ["Latest arrivals", "Used", "New", "Gaming"] : [""];

/**
 * Catalogue listing: filters, collections and the home-page sections.
 * Filtering itself happens in App so the header search and the nav share it.
 */
export default function Storefront({
  products,
  laptops,
  list,
  loaded,
  failed,
  filter,
  query,
  home,
  gear,
  wish,
  like,
  code,
  sort,
  setSort,
  shop,
  money,
  limits,
  setLimits,
  historyItems,
  clearHistory,
  db,
  facets,
  stats,
  compare,
  onCompare,
}) {
  const itemsFor = (group) =>
    !home
      ? list
      : group === "Latest arrivals"
        ? [...laptops].reverse().slice(0, 4)
        : laptops.filter((p) => matches(p, group)).slice(0, 4);

  const accessoriesOnly = list.filter(accessory).length;

  return (
    <main id="catalog" tabIndex={-1}>
      <section>
        {(home || gear) && (
          <Accessories
            shop={shop}
            filter={filter}
            limits={limits}
            update={setLimits}
            products={products}
          />
        )}

        {!home && !gear && (
          <RefineBar
            count={list.length}
            limits={limits}
            setLimits={setLimits}
            facets={facets}
          />
        )}

        {home && (
          <RecentViews
            items={historyItems}
            clear={clearHistory}
            money={money}
          />
        )}

        {groupsFor(home).map((group) => {
          const items = itemsFor(group);
          if (home && !items.length) return null;
          const showViewAll = group === "Latest arrivals" ? "" : " laptops";
          return (
            <div
              key={group}
              className={"collection" + (gear ? " gearShop" : "")}
            >
              <header>
                <h2>
                  {home
                    ? group + showViewAll
                    : query
                      ? "Search results"
                      : filter === "Accessories"
                        ? "All accessories"
                        : categoryLabel(filter)}
                </h2>
                {gear && (
                  <small className="sample">
                    {accessoriesOnly === 1
                      ? "1 accessory"
                      : `${accessoriesOnly} accessories`}
                  </small>
                )}
                {home ? (
                  <button
                    onClick={() =>
                      shop(group === "Latest arrivals" ? "All Laptops" : group)
                    }
                  >
                    View all <ArrowRight />
                  </button>
                ) : (
                  <>
                    {" "}
                    <select
                      aria-label="Sort products"
                      onChange={(e) => setSort(+e.target.value)}
                      value={sort}
                    >
                      <option value="0">Featured</option>
                      <option value="1">Lowest price</option>
                      <option value="-1">Highest price</option>
                      <option value="2">Newest first</option>
                      <option value="3">Best rated</option>
                      <option value="4">Most popular</option>
                    </select>
                    <button onClick={() => shop()}>Reset</button>
                  </>
                )}
              </header>{" "}
              <div className="grid">
                {items.map((p) => (
                  <ProductCard
                    key={p.id}
                    p={p}
                    liked={wish.includes(code(p))}
                    onLike={like}
                    money={money}
                    stats={stats?.[p.id]}
                    comparing={compare?.includes(p.id)}
                    onCompare={onCompare}
                  />
                ))}
              </div>
            </div>
          );
        })}

        {!list.length && (
          <p>
            {failed
              ? "Catalogue unavailable. Please refresh."
              : !loaded
                ? "Loading laptops…"
                : products.length
                  ? "No matches."
                  : "No products are currently listed."}{" "}
            <a href="https://wa.me/923459494129">Ask us on WhatsApp</a> or{" "}
            <button onClick={() => shop("All Laptops")}>Browse all</button>
          </p>
        )}

        {home && (
          <More
            products={laptops}
            code={code}
            money={money}
            shop={shop}
            db={db}
          />
        )}
      </section>
    </main>
  );
}
