import React, { useEffect, useState } from "react";
import { money } from "../lib/money";
import { checked } from "./shared";

const blank = {
  code: "",
  description: "",
  kind: "percent",
  value: "",
  min_subtotal: "",
  max_discount: "",
  usage_limit: "",
  expires_at: "",
};

/**
 * Coupon management. The table itself is admin-only in Postgres, so this screen
 * is the only way a code can be created — and the only place its rules live.
 */
export default function Coupons({ db, run, busy }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(blank);

  async function load() {
    const { data, error } = await db
      .from("ik_coupons")
      .select(
        "code,description,kind,value,min_subtotal,max_discount,active,expires_at,usage_limit,used_count",
      )
      .order("created", { ascending: false });
    if (!error) setRows(data || []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = (fn, msg) =>
    run(async () => {
      await fn();
      await load();
    }, msg);

  function update(key, value) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  async function create(e) {
    e.preventDefault();
    const code = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{3,19}$/.test(code)) {
      alert(
        "Use 4–20 letters, digits, dash or underscore, starting with a letter or digit.",
      );
      return;
    }
    if (!/^[1-9][0-9]*$/.test(form.value)) {
      alert("Enter a discount value greater than zero.");
      return;
    }
    await save(
      () =>
        checked(
          db.from("ik_coupons").insert({
            code,
            description: form.description.trim(),
            kind: form.kind,
            value: Number(form.value),
            min_subtotal: Number(form.min_subtotal || 0),
            max_discount: form.max_discount ? Number(form.max_discount) : null,
            usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
            expires_at: form.expires_at || null,
          }),
        ),
      "Coupon created",
      load,
    );
    setForm(blank);
  }

  async function toggle(coupon) {
    await save(
      () =>
        checked(
          db
            .from("ik_coupons")
            .update({ active: !coupon.active })
            .eq("code", coupon.code),
        ),
      coupon.active ? "Coupon paused" : "Coupon active",
    );
  }

  async function remove(coupon) {
    if (!confirm(`Delete coupon ${coupon.code}?`)) return;
    await save(
      () => checked(db.from("ik_coupons").delete().eq("code", coupon.code)),
      "Coupon deleted",
    );
  }

  return (
    <div className="coupons">
      <form className="box" onSubmit={create}>
        <h2>New discount code</h2>
        <label>
          Code
          <input
            required
            value={form.code}
            onChange={(e) => update("code", e.target.value.toUpperCase())}
            placeholder="EID10"
            maxLength={20}
          />
        </label>
        <label>
          Description
          <input
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Eid promotion"
            maxLength={80}
          />
        </label>
        <label>
          Type
          <select
            value={form.kind}
            onChange={(e) => update("kind", e.target.value)}
          >
            <option value="percent">Percentage off</option>
            <option value="fixed">Fixed rupees off</option>
          </select>
        </label>
        <label>
          {form.kind === "percent" ? "Percent (1–100)" : "Rupees off"}
          <input
            required
            type="number"
            min="1"
            value={form.value}
            onChange={(e) => update("value", e.target.value)}
          />
        </label>
        <label>
          Minimum order (Rs.)
          <input
            type="number"
            min="0"
            value={form.min_subtotal}
            onChange={(e) => update("min_subtotal", e.target.value)}
            placeholder="0"
          />
        </label>
        <label>
          Maximum discount (Rs., optional)
          <input
            type="number"
            min="1"
            value={form.max_discount}
            onChange={(e) => update("max_discount", e.target.value)}
            placeholder="No cap"
          />
        </label>
        <label>
          Uses allowed (optional)
          <input
            type="number"
            min="1"
            value={form.usage_limit}
            onChange={(e) => update("usage_limit", e.target.value)}
            placeholder="Unlimited"
          />
        </label>
        <label>
          Expires (optional)
          <input
            type="date"
            value={form.expires_at}
            onChange={(e) => update("expires_at", e.target.value)}
          />
        </label>
        <button className="primary" disabled={busy}>
          Create coupon
        </button>
      </form>

      <div className="box">
        <h2>Codes</h2>
        {rows.length === 0 && <p>No coupons yet.</p>}
        {rows.map((c) => (
          <header key={c.code} className="couponRowAdmin">
            <strong>{c.code}</strong>
            <span>
              {c.kind === "percent" ? `${c.value}%` : money(c.value)} off
              {c.min_subtotal ? ` · min ${money(c.min_subtotal)}` : ""}
              {c.max_discount ? ` · cap ${money(c.max_discount)}` : ""}
              {c.usage_limit
                ? ` · ${c.used_count}/${c.usage_limit} used`
                : ` · ${c.used_count} used`}
              {c.expires_at ? ` · until ${c.expires_at}` : ""}
            </span>
            <em>{c.active ? "Active" : "Paused"}</em>
            <button disabled={busy} onClick={() => toggle(c)}>
              {c.active ? "Pause" : "Activate"}
            </button>
            <button disabled={busy} onClick={() => remove(c)}>
              Delete
            </button>
          </header>
        ))}
      </div>
    </div>
  );
}
