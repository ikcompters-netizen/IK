import React, { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { createPortal } from "react-dom";
import Turnstile from "../components/Turnstile";
import { verifyTurnstile } from "../lib/turnstile";
import { formatDate } from "../lib/money";
import "../styles/business.css";
const cash = (n) => "Rs. " + Number(n).toLocaleString("en-PK"),
  sum = (o) => o.items.reduce((s, i) => s + i.price * i.qty, 0),
  values = (e) => Object.fromEntries(new FormData(e.target));
export const specs = [
  "Display",
  "Graphics",
  "Battery health",
  "Condition grade",
  "Warranty",
  "Charger",
  "Keyboard",
  "Ports",
  "Video URL",
];
export function Invoice({ o }) {
  const [open, O] = useState(false);
  return (
    <>
      <button type="button" onClick={() => O(true)}>
        View invoice / PDF
      </button>
      {open &&
        createPortal(
          <div className="paper">
            <div>
              <header>
                <h2>IK Laptops</h2>
                <button onClick={() => print()}>Print / Save PDF</button>
                <button onClick={() => O(false)}>Close</button>
              </header>
              <p>IK Computers · Lahore · 0345 9494 129</p>
              <h3>Invoice · {new Date(o.created).toLocaleDateString()}</h3>
              {o.id}
              <p>
                {o.customer} · {o.phone}
              </p>
              {o.items.map((i, j) => (
                <header key={j}>
                  {i.name} × {i.qty}
                  <strong>{cash(i.price * i.qty)}</strong>
                </header>
              ))}
              <header>
                <span>
                  Delivery
                  {Number(o.distance_km)
                    ? ` (${Number(o.distance_km)} km)`
                    : ""}
                </span>
                <strong>{cash(Number(o.delivery_fee) || 0)}</strong>
              </header>
              <h3>
                Merchandise total: {cash(sum(o))} · Delivery:{" "}
                {cash(Number(o.delivery_fee) || 0)} · Total:{" "}
                {cash(sum(o) + (Number(o.delivery_fee) || 0))}
              </h3>
              {o.eta && <p>Estimated delivery: {formatDate(o.eta)}</p>}
              <p>
                {o.payment} · {o.paid ? "Paid" : "Unpaid"} · {o.status}
              </p>
              <p>
                Serial numbers: {o.serials || "Not recorded"}
                <br />
                Warranty until: {o.warranty_until || "Not recorded"}
              </p>
              <QRCodeSVG
                size={105}
                value={location.origin + "/#/track/" + o.id}
              />
              <p>Scan to verify order status and warranty</p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
export function Fulfil({ o, db, save }) {
  return (
    <>
      <Invoice o={o} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const v = values(e);
          save(
            db
              .from("ik_orders")
              .update({
                ...v,
                paid: v.paid === "yes",
                warranty_until: v.warranty_until || null,
              })
              .eq("id", o.id),
            "Fulfilment updated",
          );
        }}
      >
        <label>
          {o.payment}
          <select name="paid" defaultValue={o.paid ? "yes" : "no"}>
            <option value="no">Unpaid</option>
            <option value="yes">Paid</option>
          </select>
        </label>
        {["serials", "tracking", "warranty_until"].map((k) => (
          <label key={k}>
            {k.replace("_", " ")}
            <input
              type={k === "warranty_until" ? "date" : "text"}
              name={k}
              defaultValue={o[k] || ""}
            />
          </label>
        ))}
        <button>Save fulfilment</button>
      </form>
    </>
  );
}
export function Business({ db, orders, products }) {
  const [kind, K] = useState("Expenses"),
    [rows, R] = useState([]),
    [msg, M] = useState(""),
    [month, D] = useState(new Date().toISOString().slice(0, 7));
  const requests = kind === "Requests";
  async function load() {
    const { data, error } = await db
      .from(requests ? "ik_requests" : "ik_management")
      .select()
      .order("created", { ascending: false });
    if (error) M(error.message);
    R(data || []);
  }
  useEffect(() => {
    R([]);
    load();
  }, [requests]);
  async function write(q) {
    const { error } = await q;
    if (error) return M(error.message);
    M("Saved");
    load();
  }
  const sales = orders.filter(
      (o) => o.status === "Delivered" && o.created.startsWith(month),
    ),
    expenses = rows
      .filter((r) => r.kind === "Expenses" && r.created.startsWith(month))
      .reduce((s, r) => s + Number(r.info.amount), 0);
  let missing = 0,
    cost = 0;
  for (const o of sales)
    for (const i of o.items) {
      const record = rows.find(
        (r) =>
          r.kind === "Purchase cost" &&
          r.info.name === String(i.id) &&
          r.info.ram === String(i.ram),
      );
      if (record) cost += record.info.amount * i.qty;
      else missing++;
    }
  const revenue = sales.reduce((s, o) => s + sum(o), 0);
  return (
    <div className="box">
      <div className="bar">
        {[
          "Expenses",
          "Purchase cost",
          "Suppliers",
          "Wholesale",
          "Announcement",
          "Requests",
          "Activity",
        ].map((x) => (
          <button
            key={x}
            className={kind === x ? "primary" : ""}
            onClick={() => {
              K(x);
              M("");
            }}
          >
            {x}
          </button>
        ))}
      </div>
      {msg && <p>{msg}</p>}
      {!requests && (
        <>
          <input
            type="month"
            value={month}
            onChange={(e) => D(e.target.value)}
          />
          <p>
            Delivered orders placed this month: {sales.length} · {cash(revenue)}{" "}
            · Expenses: {cash(expenses)}
          </p>
          <h3>
            Estimated profit:{" "}
            {missing
              ? "Add missing purchase costs"
              : cash(revenue - cost - expenses)}
          </h3>
          <small>
            Based on latest unit costs, not historical costs. Dates in UTC.
          </small>
          <p>
            Low stock:{" "}
            {products
              .filter((p) => p.stock != null && p.stock <= 3)
              .map((p) => p.name + " (" + p.stock + ")")
              .join(", ") || "None"}
          </p>
        </>
      )}
      {!requests && kind !== "Activity" && (
        <form
          key={kind}
          onSubmit={(e) => {
            e.preventDefault();
            write(db.from("ik_management").insert({ kind, info: values(e) }));
          }}
        >
          <h3>Add {kind}</h3>
          {kind === "Purchase cost" ? (
            <>
              <select name="name" required>
                {products.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select name="ram">
                <option value="0">Accessory</option>
                <option value="8">8 GB</option>
                <option value="16">16 GB</option>
              </select>
            </>
          ) : (
            <input
              required
              name="name"
              placeholder={
                kind === "Wholesale"
                  ? "Model, configuration & minimum units"
                  : "Description / contact details"
              }
            />
          )}{" "}
          {!["Announcement", "Suppliers"].includes(kind) && (
            <input
              required
              type="number"
              min="0"
              name="amount"
              placeholder="Amount in PKR"
            />
          )}
          <button>Save {kind}</button>
        </form>
      )}
      {rows.map((r) =>
        requests
          ? r.kind &&
            r.message && (
              <form
                key={r.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  write(
                    db.from("ik_requests").update(values(e)).eq("id", r.id),
                  );
                }}
              >
                <h3>{r.kind}</h3>
                <p>{r.message}</p>
                <input
                  name="reply"
                  defaultValue={r.reply}
                  placeholder="Reply to customer"
                />
                <select name="status" defaultValue={r.status}>
                  {["Pending", "Approved", "Declined", "Resolved"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button>Send update</button>
              </form>
            )
          : r.kind === kind &&
            r.info && (
              <div key={r.id} className="line">
                <div>
                  {kind === "Purchase cost"
                    ? products.find((p) => String(p.id) === r.info.name)?.name +
                      " " +
                      (r.info.ram === "0" ? "Accessory" : r.info.ram + "GB")
                    : r.info.name}{" "}
                  {r.info.amount && cash(r.info.amount)}
                  <small>
                    {r.created} {r.info.reference}{" "}
                    {kind === "Activity" && r.actor}
                  </small>
                </div>
                {kind !== "Activity" && (
                  <button
                    onClick={() =>
                      confirm("Remove entry?") &&
                      write(db.from("ik_management").delete().eq("id", r.id))
                    }
                  >
                    Remove
                  </button>
                )}
              </div>
            ),
      )}
    </div>
  );
}
export function Portal({ db, route }) {
  const [user, U] = useState(null),
    [message, M] = useState(""),
    [orders, O] = useState([]),
    [addresses, setAddresses] = useState([]),
    [requests, R] = useState([]),
    [offers, F] = useState([]),
    [result, S] = useState(null),
    [token, setToken] = useState(""),
    [attempt, retry] = useState(0),
    [busy, B] = useState(false);
  async function cancel(order) {
    if (
      !confirm(
        `Cancel order ${order.id.slice(0, 8)}? Stock is released immediately.`,
      )
    )
      return;
    const { error } = await db.rpc("ik_cancel_order", { p_ref: order.id });
    M(error ? error.message : "Order cancelled");
    load(user);
  }

  async function track(id) {
    const { data } = await db.rpc("ik_track", { ref: id });
    S(data || { status: "Reference not found" });
  }
  async function load(u) {
    if (!u) return;
    db.from("ik_addresses")
      .select("id,label,city,address,latitude,longitude")
      .order("created", { ascending: false })
      .then(({ data }) => setAddresses(data || []));
    const [o, r, f] = await Promise.all([
      db.from("ik_orders").select().eq("buyer", u.id),
      db.from("ik_requests").select().eq("buyer", u.id),
      db.from("ik_management").select("info").eq("kind", "Wholesale"),
    ]);
    O(o.data || []);
    R(r.data || []);
    F(f.data || []);
  }
  useEffect(() => {
    db.auth.getUser().then(({ data }) => {
      U(data.user);
      load(data.user);
    });
    if (route.startsWith("#/track/")) track(route.slice(8));
  }, [route]);
  return (
    <main>
      <section className="portal">
        <article>
          <h2>Track order & warranty</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              track(values(e).ref);
            }}
          >
            <input
              name="ref"
              required
              placeholder="Order reference"
              defaultValue={route.slice(8)}
            />
            <button className="blue">Check status</button>
          </form>
          {result && (
            <p>
              {result.status}{" "}
              {result.created && (
                <>
                  {result.paid ? " · Paid" : " · Unpaid"} · Tracking:{" "}
                  {result.tracking || "Not assigned"} · Warranty until:{" "}
                  {result.warranty_until || "Not recorded"}
                </>
              )}
            </p>
          )}
        </article>
        <article>
          <h2>My account</h2>
          <p role="status">{message}</p>
          {!user ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const signup = e.nativeEvent.submitter.value === "signup";
                const { data, error } = await db.auth[
                  signup ? "signUp" : "signInWithPassword"
                ](values(e));
                if (data.session) {
                  U(data.user);
                  load(data.user);
                }
                M(
                  error?.message ||
                    (!data.session
                      ? "Check your email to confirm your account."
                      : ""),
                );
              }}
            >
              <p>
                Sign in before ordering for order history, invoices and service
                requests.
              </p>
              <input required type="email" placeholder="Email" name="email" />
              <input
                required
                type="password"
                minLength={8}
                name="password"
                placeholder="Password"
              />
              <button className="blue">Sign in</button>
              <button value="signup">Create account</button>
            </form>
          ) : (
            <>
              <p>{user.email}</p>
              <button
                onClick={async () => {
                  await db.auth.signOut();
                  location.href = "/";
                }}
              >
                Sign out
              </button>
              <h3>Orders</h3>
              {orders.map((o) => (
                <div key={o.id}>
                  {o.id} · {o.status} · {cash(sum(o))}
                  {o.eta && <> · delivery by {formatDate(o.eta)}</>}
                  <Invoice o={o} />
                  {["Pending", "Confirmed", "Inspected"].includes(o.status) && (
                    <button type="button" onClick={() => cancel(o)}>
                      Cancel order
                    </button>
                  )}
                </div>
              ))}
              <h3>Saved addresses</h3>
              {addresses.length === 0 && (
                <p>
                  No saved addresses. Tick “Remember delivery details” at
                  checkout while signed in and it appears here.
                </p>
              )}
              {addresses.map((a) => (
                <div key={a.id}>
                  <strong>{a.label}</strong> · {a.address}, {a.city}
                  <button
                    type="button"
                    onClick={async () => {
                      const { error } = await db
                        .from("ik_addresses")
                        .delete()
                        .eq("id", a.id);
                      if (!error)
                        setAddresses((old) => old.filter((x) => x.id !== a.id));
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}

              <h3>Service requests</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (busy) return;
                  const form = e.target;
                  const input = values(e);
                  B(true);
                  try {
                    const check = await verifyTurnstile(token);
                    if (!check.ok) {
                      M(check.error);
                      retry(attempt + 1);
                      return;
                    }
                    // Status and reply are set by the database, not the form.
                    const { error } = await db
                      .from("ik_requests")
                      .insert({ kind: input.kind, message: input.message });
                    M(error?.message || "Request sent");
                    if (!error) {
                      form.reset();
                      retry(attempt + 1);
                    }
                    load(user);
                  } finally {
                    B(false);
                  }
                }}
              >
                <select name="kind">
                  {[
                    "Dealer application",
                    "Bulk quote",
                    "Trade-in enquiry",
                    "Cancellation request",
                    "Warranty support",
                    "Stock enquiry",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <textarea
                  required
                  minLength={2}
                  maxLength={1500}
                  name="message"
                  placeholder="Model, requirements, phone and order reference if applicable"
                />
                <Turnstile onToken={setToken} resetKey={attempt} />
                <button className="blue" disabled={busy}>
                  Send request
                </button>
              </form>
              {requests.map((r) => (
                <p key={r.id}>
                  {r.kind} · {r.status} · {r.reply || r.message}
                </p>
              ))}
              {offers.length > 0 && <h3>Dealer prices</h3>}
              {offers.map((r, i) => (
                <p key={i}>
                  {r.info.name}: {cash(r.info.amount)}
                </p>
              ))}
            </>
          )}
        </article>
      </section>
    </main>
  );
}
