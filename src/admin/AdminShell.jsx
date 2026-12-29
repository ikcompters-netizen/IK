import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Download,
  ExternalLink,
  Laptop,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  Settings as SettingsIcon,
  ShoppingBag,
  MessageCircleQuestion,
  Star,
  Ticket,
  Users,
} from "lucide-react";
import { categoryLabel } from "../lib/catalog";
import { money } from "../lib/money";
import { db } from "../lib/supabase";
import { Business } from "../pages/Account";
import { checked, exportRows, statuses } from "./shared";
import Overview from "./Overview";
import Inventory from "./Inventory";
import ProductEditor from "./ProductEditor";
import OrderList from "./OrderList";
import Customers from "./Customers";
import Reviews from "./Reviews";
import Settings from "./Settings";
import Coupons from "./Coupons";
import Questions from "./Questions";
import "../styles/admin.css";

const tabs = [
  "Overview",
  "Inventory",
  "Orders",
  "Customers",
  "Reviews",
  "Settings",
  "Operations",
  "Coupons",
  "Questions",
];

const icons = [
  LayoutDashboard,
  Laptop,
  ShoppingBag,
  Users,
  Star,
  SettingsIcon,
  LayoutDashboard,
  Ticket,
  MessageCircleQuestion,
];

export default function Admin() {
  const [user, U] = useState(undefined);
  const [tab, T] = useState(0);
  const [busy, B] = useState(false);
  const [error, E] = useState("");
  const [notice, N] = useState("");
  const [edit, D] = useState(null);
  const [category, selectCategory] = useState("");
  const [query, Q] = useState("");
  const [status, S] = useState("");
  const [[products, orders, reviews], rows] = useState([[], [], []]);

  useEffect(() => {
    const robots = document.querySelector("meta[name=robots]");
    if (robots) robots.content = "noindex,nofollow";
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
  }, []);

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

  const save = (request, msg) =>
    run(async () => {
      await checked(request.select("id").single());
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
  );

  const alertBox =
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

  const pending = orders.filter((o) => o.status === "Pending");
  const unread = reviews.filter((r) => !r.approved);
  const customers = Object.values(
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
          <Overview
            products={products}
            orders={orders}
            pending={pending}
            unread={unread}
            money={money}
            go={go}
            save={save}
            db={db}
            busy={busy}
          />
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
                <select
                  aria-label="Filter by status"
                  value={status}
                  onChange={(e) => S(e.target.value)}
                >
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
          <ProductEditor
            edit={edit}
            setEdit={D}
            products={products}
            busy={busy}
            run={run}
            load={load}
            db={db}
          />
        )}

        {tab === 1 && !edit && (
          <Inventory
            products={products}
            category={category}
            selectCategory={selectCategory}
            match={match}
            save={save}
            busy={busy}
            money={money}
            run={run}
            db={db}
            load={load}
            onEdit={D}
          />
        )}

        {tab === 2 && (
          <div className="box">
            <OrderList
              list={shown}
              money={money}
              save={save}
              db={db}
              busy={busy}
            />
          </div>
        )}

        {tab === 3 && (
          <Customers customers={customers} match={match} go={go} setQuery={Q} />
        )}

        {tab === 4 && (
          <Reviews
            reviews={reviews}
            products={products}
            match={match}
            save={save}
            busy={busy}
            db={db}
          />
        )}

        {tab === 6 && <Business db={db} orders={orders} products={products} />}

        {tab === 7 && <Coupons db={db} run={run} busy={busy} />}

        {tab === 8 && <Questions db={db} run={run} busy={busy} />}

        {tab === 5 && (
          <Settings
            user={user}
            run={run}
            checked={checked}
            db={db}
            busy={busy}
          />
        )}
      </div>
    </div>
  );
}
