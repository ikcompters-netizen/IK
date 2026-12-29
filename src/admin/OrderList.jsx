import React from "react";
import { Fulfil } from "../pages/Account";
import { orderTotal } from "../lib/money";
import { statuses } from "./shared";

export default function OrderList({ list, money, save, db, busy }) {
  if (!list.length) return <p>No matching orders.</p>;
  return list.map((o) => (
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
        {money(orderTotal(o))} ▾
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
          {String(i?.name)} × {String(i?.qty)} · {money(Number(i?.price) || 0)}{" "}
          each
        </p>
      ))}
      <Fulfil db={db} o={o} save={save} />
      <small>Confirming reserves shared stock. Cancelling releases it.</small>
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
  ));
}
