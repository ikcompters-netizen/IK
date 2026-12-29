import React from "react";
import { orderTotal } from "../lib/money";
import OrderList from "./OrderList";

export default function Overview({
  products,
  orders,
  pending,
  unread,
  money,
  go,
  save,
  db,
  busy,
}) {
  const stats = [
    ["Published products", products.filter((p) => p.published).length, 1],
    ["Pending orders", pending.length, 2],
    [
      "Delivered order value",
      money(
        orders
          .filter((o) => o.status === "Delivered")
          .reduce((n, o) => n + orderTotal(o), 0),
      ),
      2,
    ],
    ["Reviews to approve", unread.length, 4],
  ];

  return (
    <>
      <div className="stats">
        {stats.map(([label, value, i]) => (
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
        <OrderList
          list={orders.slice(0, 5)}
          money={money}
          save={save}
          db={db}
          busy={busy}
        />
      </div>
    </>
  );
}
