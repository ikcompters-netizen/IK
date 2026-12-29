import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, CheckCircle, Truck } from "lucide-react";
import Turnstile from "../components/Turnstile";
import { mapTiles } from "../lib/maps";
import { verifyTurnstile } from "../lib/turnstile";
import { orderLines } from "../lib/cart";
import { formatDate } from "../lib/money";
import "../styles/checkout.css";
function Pin({ pin, set }) {
  const node = useRef(),
    map = useRef(),
    [note, N] = useState("");
  useEffect(() => {
    const m = L.map(node.current, { scrollWheelZoom: false }).setView(
      [31.52, 74.35],
      12,
    );
    map.current = m;
    L.tileLayer(mapTiles.url, {
      maxZoom: mapTiles.maxZoom,
      attribution: mapTiles.attribution,
    })
      .on("tileerror", () =>
        N("Map tiles unavailable? Use GPS or enter coordinates below."),
      )
      .addTo(m);
    m.on("click", (e) => set(e.latlng.wrap()));
    return () => m.remove();
  }, []);
  useEffect(() => {
    if (!pin) return;
    if (!map.current.getBounds().contains(pin)) map.current.setView(pin, 17);
    const marker = L.marker(pin, {
      draggable: true,
      icon: L.divIcon({
        className: "deliveryDot",
        iconSize: [24, 24],
        iconAnchor: [12, 24],
      }),
    }).addTo(map.current);
    marker.on("dragend", () => set(marker.getLatLng().wrap()));
    return () => marker.remove();
  }, [pin]);
  function place(lat, lng) {
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    )
      return N("Invalid coordinates");
    map.current.setView([lat, lng], 17);
    set({ lat, lng });
    N("");
  }
  function locate() {
    if (!navigator.geolocation)
      return N("Location unavailable. Tap the map instead.");
    N("Finding location…");
    navigator.geolocation.getCurrentPosition(
      (p) => place(p.coords.latitude, p.coords.longitude),
      () => N("GPS unavailable. Tap your delivery point on the map."),
      { timeout: 10000, enableHighAccuracy: true },
    );
  }
  return (
    <>
      <header>
        <h3>Delivery pin</h3>
        <button type="button" onClick={locate}>
          <LocateFixed />
          Use my location
        </button>
      </header>
      <p>
        Tap the map or use GPS. Your pin is sent to OpenStreetMap to find the
        address.
      </p>
      <div className="deliveryMap" ref={node} />
      <p aria-live="polite">
        {note}{" "}
        {pin
          ? `Pinned: ${pin.lat.toFixed(6)}, ${pin.lng.toFixed(6)}`
          : "Location required"}
      </p>
      <button
        type="button"
        onClick={() => {
          const v = prompt("Enter latitude, longitude from your maps app");
          if (v) {
            const parts = v.split(",").map((s) => (s.trim() ? Number(s) : NaN));
            if (parts.length === 2) place(...parts);
            else N("Enter latitude and longitude separated by a comma.");
          }
        }}
      >
        Enter coordinates manually
      </button>
    </>
  );
}
export default function Checkout({
  db,
  bag,
  cart,
  code,
  change,
  clear,
  total,
  money,
  loading,
  failed,
}) {
  const [saved, saveAddress] = useState(() =>
    JSON.parse(localStorage.ikAddress || "null"),
  );
  const [pin, set] = useState(null),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [receipt, R] = useState(""),
    [phone, P] = useState(""),
    [token, setToken] = useState(""),
    [attempt, retry] = useState(0),
    [quote, setQuote] = useState(null),
    [placed, setPlaced] = useState(null),
    [coupon, setCoupon] = useState(null),
    [couponText, setCouponText] = useState(""),
    [couponNote, setCouponNote] = useState(""),
    [addresses, setAddresses] = useState([]),
    [user, setUser] = useState(null);
  const [lookup, status] = useState("");
  const city = useRef(null),
    street = useRef(null);
  const previous = useRef({ city: "", street: "" });
  useEffect(() => {
    if (!pin || !city.current || !street.current) return;
    const controller = new AbortController();
    status("Finding your address…");
    const timer = setTimeout(async () => {
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const params = new URLSearchParams({
          format: "jsonv2",
          lat: pin.lat,
          lon: pin.lng,
          addressdetails: 1,
          "accept-language": "en",
        });
        const response = await fetch(
          "https://nominatim.openstreetmap.org/reverse?" + params,
          { signal: controller.signal },
        );
        if (!response.ok) throw Error();
        const { address: a } = await response.json();
        if (!a || controller.signal.aborted) throw Error();
        const town =
          a.city || a.town || a.village || a.municipality || a.county;
        const line = [
          ...new Set(
            [
              a.house_number,
              a.building,
              a.road || a.pedestrian || a.footway,
              a.neighbourhood,
              a.suburb,
              a.city_district,
            ].filter((x) => x && x !== town),
          ),
        ].join(", ");
        for (const [key, input, value] of [
          ["city", city.current, town],
          ["street", street.current, line],
        ]) {
          if (
            input &&
            (!input.value || input.value === previous.current[key])
          ) {
            input.value = value || "";
            previous.current[key] = input.value;
          }
        }
        status(
          town && line
            ? "Check the city and street above. Add your house or flat number if missing."
            : "Only a partial address was found. Complete the fields above.",
        );
      } catch {
        if (active)
          status(
            "Address lookup unavailable. Check or enter your city and street manually.",
          );
      } finally {
        clearTimeout(timeout);
      }
    }, 600);
    let active = true;
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [pin]);
  useEffect(() => {
    let active = true;
    db.auth.getUser().then(({ data }) => {
      const account = data?.user || null;
      if (!active || !account) return;
      setUser(account);
      db.from("ik_addresses")
        .select("id,label,city,address,latitude,longitude")
        .order("created", { ascending: false })
        .limit(10)
        .then(({ data: rows, error }) => {
          if (active && !error) setAddresses(rows || []);
        });
    });
    return () => {
      active = false;
    };
  }, [db]);

  // The fee and the delivery date come from the database, not the browser, so
  // the quote the customer sees is the quote the order is created with.
  useEffect(() => {
    if (!pin) {
      setQuote(null);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      db.rpc("ik_delivery_quote", {
        p_latitude: pin.lat,
        p_longitude: pin.lng,
      }).then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setQuote(null);
          return;
        }
        setQuote({ ...data, fee: Number(data.fee) });
      });
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [pin, db]);

  const deliveryFee = quote?.fee ?? null;
  const discount = coupon?.discount || 0;
  const orderTotal =
    deliveryFee == null ? null : Math.max(0, total - discount) + deliveryFee;

  async function applyCoupon() {
    const code = couponText.trim().toUpperCase();
    if (!code) {
      setCoupon(null);
      setCouponNote("");
      return;
    }
    const { data, error } = await db.rpc("ik_coupon_preview", {
      p_code: code,
      p_subtotal: total,
    });
    if (error) {
      setCoupon(null);
      setCouponNote(error.message);
      return;
    }
    setCoupon(data);
    setCouponNote(
      `${data.code}: ${money(data.discount)} off${data.description ? ` · ${data.description}` : ""}`,
    );
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(e.target));
    if (!/^03[0-9]{9}$/.test(phone))
      return E("Enter exactly 11 digits starting with 03.");
    if (!pin) return E("Select a delivery pin before placing your order.");
    B(true);
    E("");
    try {
      const check = await verifyTurnstile(token);
      if (!check.ok) {
        E(check.error);
        retry(attempt + 1);
        return;
      }
      // Only ids, memory options and quantities are sent. The database reads
      // prices from ik_products inside ik_place_order().
      const { data: orderId, error } = await db.rpc("ik_place_order", {
        p_customer: values.customer,
        p_phone: phone,
        p_city: values.city,
        p_address: values.address,
        p_latitude: pin.lat,
        p_longitude: pin.lng,
        p_payment: values.payment,
        p_items: orderLines(bag, cart, code),
        p_coupon: coupon?.code || null,
      });
      if (error) throw error;
      if (document.querySelector("#rememberDelivery")?.checked) {
        localStorage.ikAddress = JSON.stringify({ ...values, pin });
        if (user) {
          // Best effort: a failed address save must not affect the order.
          db.from("ik_addresses")
            .insert({
              label: values.city || "Home",
              city: values.city,
              address: values.address,
              latitude: pin.lat,
              longitude: pin.lng,
            })
            .then(({ error: addressError }) => {
              if (addressError)
                console.warn("Address not saved:", addressError.message);
            });
        }
      }
      setPlaced(orderId);
      R(orderId.id);
      clear();
    } catch (err) {
      E(
        err.code === "23505"
          ? "This order may already be recorded. Contact the shop before ordering again."
          : err.message || "Could not place your order. Please try again.",
      );
      retry(attempt + 1);
    } finally {
      B(false);
    }
  }
  return (
    <main className="checkout">
      <section>
        <a href="/">← Continue shopping</a>
        <h1>{receipt ? "Order received" : "Checkout"}</h1>
        {receipt ? (
          <article>
            <CheckCircle />
            <h3>Thank you for your order</h3>Reference: {receipt}
            {placed?.eta && (
              <p>
                Estimated delivery: <strong>{formatDate(placed.eta)}</strong>
                {placed.distance_km != null
                  ? ` · ${Number(placed.distance_km)} km from the shop`
                  : ""}
              </p>
            )}
            {placed && (
              <p>
                {money(placed.items_total)}
                {Number(placed.discount) > 0
                  ? ` − ${money(placed.discount)} (${placed.coupon})`
                  : ""}
                {" + "}
                {money(placed.delivery_fee)} delivery ={" "}
                <strong>{money(placed.total)}</strong>
              </p>
            )}
            <a href={"#/track/" + receipt}>Track order & warranty</a>
            <p>We’ll call to confirm your order and delivery details.</p>
          </article>
        ) : !bag.length ? (
          <p>
            {loading
              ? "Loading…"
              : failed
                ? "Cannot load your cart. Please refresh."
                : "Your cart is empty."}
          </p>
        ) : (
          <form onSubmit={submit}>
            <fieldset disabled={busy}>
              <h2>Delivery details</h2>
              {addresses.length > 0 && (
                <label>
                  Saved addresses
                  <select
                    aria-label="Use a saved delivery address"
                    defaultValue=""
                    onChange={(e) => {
                      const found = addresses.find(
                        (a) => a.id === e.target.value,
                      );
                      if (!found) return;
                      const form = e.target.form;
                      form.elements.city.value = found.city;
                      form.elements.address.value = found.address;
                      set({
                        lat: Number(found.latitude),
                        lng: Number(found.longitude),
                      });
                    }}
                  >
                    <option value="">Choose a saved address…</option>
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label} · {a.address}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {saved && (
                <header>
                  <button
                    type="button"
                    onClick={(e) => {
                      const f = e.target.form;
                      for (const k of ["city", "customer", "address"])
                        f.elements[k].value = saved[k];
                      P(saved.phone);
                      set(saved.pin);
                    }}
                  >
                    Use saved delivery address
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem("ikAddress");
                      saveAddress(null);
                    }}
                  >
                    Forget address
                  </button>
                </header>
              )}
              <label>
                Full name
                <input
                  name="customer"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={100}
                />
              </label>
              <label>
                Mobile number
                <input
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => P(e.target.value)}
                  required
                  pattern="03[0-9]{9}"
                  placeholder="03001234567"
                  title="11 digits starting with 03"
                />
                <small>11 digits starting with 03 · {phone.length}/11</small>
              </label>
              <label>
                City
                <input
                  ref={city}
                  name="city"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="address-level2"
                />
              </label>
              <label>
                Street address
                <input
                  ref={street}
                  name="address"
                  autoComplete="street-address"
                  placeholder="House, street, area and landmark"
                  required
                  minLength={5}
                  maxLength={350}
                />
              </label>
              <p role="status">{lookup}</p>
              <Pin pin={pin} set={set} />
              <label>
                <input
                  style={{ width: "auto", display: "inline" }}
                  type="checkbox"
                  id="rememberDelivery"
                />{" "}
                Remember delivery details on this device
              </label>
            </fieldset>
            <fieldset disabled={busy}>
              <h2>Order summary</h2>
              {bag.map((p) => (
                <div className="orderLine" key={code(p)}>
                  <img src={p.photo} />
                  <div>
                    {p.name}
                    <header>
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => change(p, -1)}
                      >
                        −
                      </button>
                      {cart[code(p)]}
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={cart[code(p)] >= 999}
                        onClick={() => change(p, 1)}
                      >
                        +
                      </button>
                      <strong>{money(p.price * cart[code(p)])}</strong>
                    </header>
                  </div>
                </div>
              ))}
              <header>
                <h3>Subtotal</h3>
                <h3>{money(total)}</h3>
              </header>
              <header>
                <h3>
                  Delivery
                  {quote ? ` (${Number(quote.distance_km)} km)` : ""}
                </h3>
                <h3>
                  {deliveryFee == null ? "Select a pin" : money(deliveryFee)}
                </h3>
              </header>
              <label>
                Discount code
                <span className="couponRow">
                  <input
                    value={couponText}
                    onChange={(e) => {
                      setCouponText(e.target.value);
                      setCoupon(null);
                      setCouponNote("");
                    }}
                    placeholder="e.g. EID10"
                    aria-label="Discount code"
                    maxLength={20}
                  />
                  <button
                    type="button"
                    onClick={applyCoupon}
                    disabled={busy || !couponText.trim()}
                  >
                    Apply
                  </button>
                </span>
                <small role="status">{couponNote}</small>
              </label>
              {discount > 0 && (
                <header>
                  <h3>Discount ({coupon.code})</h3>
                  <h3>− {money(discount)}</h3>
                </header>
              )}
              <header>
                <h3>Total</h3>
                <h3>{orderTotal == null ? money(total) : money(orderTotal)}</h3>
              </header>
              {quote?.eta && (
                <p role="status">
                  <Truck /> Estimated delivery:{" "}
                  <strong>{formatDate(quote.eta)}</strong>. Delivery charges for
                  distant areas are confirmed by phone.
                </p>
              )}
              <span>
                <Truck />
                Payment preference
              </span>
              <select name="payment" aria-label="Payment preference">
                {[
                  "Cash on delivery",
                  "Bank transfer",
                  "JazzCash",
                  "Easypaisa",
                  "Raast",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <p>
                No online charge. Confirm payment instructions directly with the
                shop.
              </p>
              <p>
                Delivery charges and availability will be confirmed by phone
                before dispatch.
              </p>
              <p>
                <a
                  href="/return-policy.html"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read our returns &amp; exchanges policy ↗
                </a>
              </p>
              {error && <p role="alert">{error}</p>}
              <Turnstile onToken={setToken} resetKey={attempt} />
              <button className="blue" disabled={busy}>
                {busy ? "Placing order…" : "Place order"}
              </button>
            </fieldset>
          </form>
        )}
      </section>
    </main>
  );
}
