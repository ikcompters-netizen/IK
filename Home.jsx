import React, { useState, useEffect } from "react";
import {
  MapPin,
  ArrowRight,
  MessageCircle,
  Phone,
  Store,
  Truck,
  Boxes,
  ArrowUpRight,
  Plus,
} from "lucide-react";
import "./home.css";
const wa = (t) =>
  "https://wa.me/923459494129?text=" +
  encodeURIComponent("Assalam o Alaikum IK Computers, " + t);
const groups = ["Used", "New", "Gaming", "Business", "Student", "Apple"];
export const matches = (p, g) =>
  [p.category, p.condition].includes(g) ||
  p.name.toLowerCase().startsWith(g.toLowerCase());
export function Welcome({ products, shop, live }) {
  return (
    <div className="welcome">
      <section className="landing">
        <div>
          <label>
            <MapPin /> Hafeez Center & Shadman Market, Lahore
          </label>
          <h1>
            New & used laptops.
            <br />
            <span>Right here in Lahore.</span>
          </h1>
          <p>
            Compare laptops for study, work and gaming. Visit IK Computers in
            Lahore or ask us for a retail or wholesale quote.
          </p>
          <div className="actions">
            <button className="blue" onClick={() => shop("All Laptops")}>
              Browse laptops <ArrowRight />
            </button>
            <a href={wa("I need help choosing a laptop.")}>
              <MessageCircle /> WhatsApp
            </a>
            <a href="tel:+923459494129">
              <Phone /> Call shop
            </a>
          </div>
        </div>
        <figure>
          <img
            src="/counter.jpg"
            alt="Open Dell business laptop on a wooden counter"
          />
          <figcaption>
            {products.length} {live ? "laptops listed" : "preview models"}
          </figcaption>
        </figure>
      </section>
      <section className="trust">
        {[
          [Store, "2 Lahore stores", "Visit us in person"],
          [Boxes, "Wholesale & retail", "Single units and bulk quotes"],
          [Truck, "Nationwide delivery", "Ask about your city"],
          [Phone, "Talk to Imran Khan", "0345 9494 129"],
        ].map(([Icon, title, line]) => (
          <span key={title}>
            <Icon />
            <div>
              <strong>{title}</strong>
              {line}
            </div>
          </span>
        ))}
      </section>
      <section className="categories">
        <header>
          <h2>Shop by category</h2>
          <button onClick={() => shop("All Laptops")}>
            Full catalogue <ArrowRight />
          </button>
        </header>
        <div>
          {groups.map((g) => {
            let items = products.filter((p) => matches(p, g));
            return (
              items.length > 0 && (
                <button key={g} onClick={() => shop(g)}>
                  <img
                    src={items[g === "Business" ? items.length - 1 : 0].photo}
                  />
                  <strong>{g === "Apple" ? "MacBooks" : g + " Laptops"}</strong>
                  {items.length} model{items.length !== 1 ? "s" : ""}
                  <ArrowUpRight />
                </button>
              )
            );
          })}
        </div>
      </section>
    </div>
  );
}
function Picker({ products, money, code }) {
  const [budget, B] = useState(150000),
    [use, U] = useState("Any"),
    [first, F] = useState("0"),
    [second, S] = useState("1");
  const link = (p) => (
    <a key={p.id} href={"#/laptop/" + code(p)}>
      <strong>{p.name}</strong>
      <p>
        {p.condition} · {p.spec}
      </p>
      8GB / 256GB · {money(p.price)}
      {p.price16 && <p>16GB / 256GB · {money(p.price16)}</p>}
    </a>
  );
  let results = products
    .filter((p) => (use === "Any" || matches(p, use)) && p.price <= budget)
    .sort((a, b) => b.price - a.price)
    .slice(0, 3);
  return (
    <div className="tools">
      <div>
        <h2>Find your laptop</h2>
        <p>Set your maximum budget and main use.</p>
        <label>
          Rs.{" "}
          <input
            type="number"
            min="0"
            value={budget}
            onChange={(e) => B(e.target.value)}
          />
        </label>
        <select value={use} onChange={(e) => U(e.target.value)}>
          {["Any", "Business", "Student", "Gaming"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {results.length ? (
          results.map(link)
        ) : (
          <a href={wa(`Please suggest a ${use} laptop within Rs. ${budget}`)}>
            No matches. Ask us for a recommendation →
          </a>
        )}
      </div>
      <div>
        <h2>Compare laptops</h2>
        <p>Choose two models to compare configurations.</p>
        {[first, second].map((choice, i) => (
          <div key={i}>
            <select
              aria-label={"Laptop " + (i + 1)}
              value={choice}
              onChange={(e) => (i ? S : F)(e.target.value)}
            >
              {products.map((p, j) => (
                <option value={j} key={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {products[choice] && link(products[choice])}
          </div>
        ))}
      </div>
    </div>
  );
}
export function More({ products, money, code, shop, db }) {
  const [reviews, R] = useState([]),
    [qty, Q] = useState(5),
    [needs, N] = useState("");
  useEffect(() => {
    db.from("ik_reviews")
      .select()
      .eq("approved", true)
      .limit(6)
      .then(({ data }) => R(data || []));
  }, [db]);
  return (
    <div className="more">
      <h2>Shop by budget</h2>
      <div className="ranges">
        {[30, 50, 80, 100, 150, 200].map((n) => (
          <button key={n} onClick={() => shop("Under Rs. " + n + "k")}>
            Under Rs. {n}k <ArrowRight />
          </button>
        ))}
      </div>
      <Picker products={products} money={money} code={code} />
      <div className="bulk">
        <h2>Wholesale laptop orders</h2>
        <p>
          Buying for an office, school or resale? Send your requirements
          directly to IK Computers.
        </p>
        <label>
          Units{" "}
          <input
            type="number"
            min="1"
            value={qty}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <input
          placeholder="Models, budget and city"
          value={needs}
          onChange={(e) => N(e.target.value)}
        />
        {qty > 0 && (
          <a href={wa(`Please quote ${qty} laptops. ${needs}`)}>
            Request bulk quote →
          </a>
        )}
      </div>
      <h2>Customer reviews</h2>
      {reviews.length ? (
        reviews.map((r) => (
          <article key={r.id}>
            {"★".repeat(r.rating)} · {r.reviewer}
            <p>{r.body}</p>
          </article>
        ))
      ) : (
        <p>
          No published reviews yet. Share your experience on a laptop’s product
          page.
        </p>
      )}
      <h2>Buying a laptop from IK Computers</h2>
      {[
        [
          "Which laptop should I choose for university?",
          "Start with the software your course requires. For documents and browsing, compare 8GB models. For development or heavier multitasking, consider 16GB. Check GPU requirements for CAD or rendering.",
        ],
        [
          "What should I check on a used laptop?",
          "Inspect the display, keyboard, hinges and ports. Ask for the battery health report and photos of the actual unit before ordering.",
        ],
        [
          "How do I order a custom configuration?",
          "Open a laptop, select Custom configuration and send the RAM and storage you need via WhatsApp. We’ll confirm compatibility and price.",
        ],
        [
          "What warranty comes with my laptop?",
          "Warranty depends on the model and condition. Contact us for the terms on your specific unit before purchase.",
        ],
        [
          "Can I visit your shop?",
          "Yes. Find both Lahore locations below. Call 0345 9494 129 to confirm timings and stock.",
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>
            {q}
            <Plus />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
export function StoreFooter({ shop, support }) {
  return (
    <footer className="storeEnd">
      <section className="reach">
        <div>
          <small>CONTACT IK COMPUTERS</small>
          <h2>Talk to our Lahore team</h2>
          <p>
            Ask Imran Khan about stock, configurations or wholesale pricing.
          </p>
        </div>
        <div className="reachLinks">
          <a href="tel:+923459494129">
            <Phone />
            0345 9494 129
          </a>
          <a href={wa("I have a laptop enquiry.")}>
            <MessageCircle />
            Chat on WhatsApp
          </a>
        </div>
      </section>
      <section className="endGrid">
        <div>
          <a className="endLogo" href="/">
            <img src="/ik.svg" alt="" />
            IK Laptops
          </a>
          <p>
            New and used laptops for work, study and gaming. Retail and
            wholesale from Lahore, Pakistan.
          </p>
          <a href="https://www.iklaptops.com">
            www.iklaptops.com <ArrowUpRight />
          </a>
        </div>
        <div>
          <h3>Shop laptops</h3>
          {["New", "Used", "Gaming", "Business", "Student"].map((g) => (
            <button key={g} onClick={() => shop(g)}>
              {g} laptops
            </button>
          ))}
        </div>
        {[
          ["Hafeez Center", "9-A, 2nd Floor, Hafeez Center, Lahore"],
          ["Shadman Market", "G-11 Fareed Plaza, Shadman Market, Lahore"],
        ].map(([name, address]) => (
          <div key={name}>
            <h3>
              <MapPin />
              {name}
            </h3>
            <p>{address}</p>
            <a
              href={
                "https://www.google.com/maps/search/?api=1&query=" +
                encodeURIComponent(address)
              }
              target="_blank"
              rel="noreferrer"
            >
              Get directions <ArrowUpRight />
            </a>
          </div>
        ))}
      </section>
      <section className="endBar">
        © {new Date().getFullYear()} IK Computers. All rights reserved.
        <button onClick={support}>Delivery & support</button>
        <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          Back to top ↑
        </button>
      </section>
    </footer>
  );
}
