import { productPath } from "../lib/product";
import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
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
import "../styles/home.css";
const wa = (t) =>
  "https://wa.me/923459494129?text=" +
  encodeURIComponent("Assalam o Alaikum IK Computers, " + t);
const groups = ["Used", "New", "Gaming", "Business", "Student", "Apple"];
export const matches = (p, g) =>
  [p.category, p.condition].includes(g) ||
  p.name.toLowerCase().startsWith(g.toLowerCase());
const locations = [
  ["Hafeez Center", "9-A, 2nd Floor, Hafeez Center, Lahore"],
  ["Shadman Market", "G-11 Fareed Plaza, Shadman Market, Lahore"],
];
const mapsLink = (address) =>
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent(address);
export function Welcome({ products, shop }) {
  return (
    <div className="welcome">
      <section className="landing">
        <div>
          <div className="shopLocations">
            {locations.map(([name, address], i) => (
              <React.Fragment key={name}>
                {i === 1 && " & "}
                <a
                  href={mapsLink(address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${name} in Google Maps`}
                >
                  {i === 0 && <MapPin />}
                  {name}
                  {i === 1 && ", Lahore"}
                </a>
              </React.Fragment>
            ))}
          </div>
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
        <Slides products={products} />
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
function Picker({ products, money }) {
  const [budget, B] = useState(150000),
    [use, U] = useState("Any"),
    [first, F] = useState("0"),
    [second, S] = useState("1");
  const link = (p) => (
    <a key={p.id} href={productPath(p)}>
      <strong>{p.name}</strong>
      <p>
        {p.condition} · {p.spec}
      </p>
      8GB / 256GB · {money(p.price)}
      {p.price16 && <p>16GB / 256GB · {money(p.price16)}</p>}
    </a>
  );
  let results = products
    .filter(
      (p) =>
        p.stock !== 0 &&
        (use === "Any" || matches(p, use)) &&
        p.price <= budget,
    )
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
      <ReviewStrip reviews={reviews} shop={shop} />{" "}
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
        <div>
          <h3>Buying guides</h3>
          <a href="/guides/choosing-a-laptop-for-university.html">
            Laptop for university
          </a>
          <a href="/guides/checking-a-used-laptop.html">Used laptop checklist</a>
          <a href="/guides/gaming-laptop-buying-guide.html">
            Gaming laptop guide
          </a>
          <a href="/guides/">All guides</a>
        </div>
        {locations.map(([name, address]) => (
          <div key={name}>
            <h3>
              <MapPin />
              {name}
            </h3>
            <p>{address}</p>
            <a href={mapsLink(address)} target="_blank" rel="noreferrer">
              Get directions <ArrowUpRight />
            </a>
          </div>
        ))}
      </section>
      <section className="endBar">
        © {new Date().getFullYear()} IK Computers. All rights reserved.
        <a href="/return-policy.html">Returns &amp; exchanges</a>
        <button onClick={support}>Delivery & support</button>
        <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          Back to top ↑
        </button>
      </section>
    </footer>
  );
}
const slides = [
  ["hp", "HP EliteBook 850 G6"],
  ["dell", "Dell Latitude 5410"],
  ["lenovo", "Lenovo ThinkPad X1 Carbon Gen 10"],
  ["apple", "Apple MacBook Air M5"],
];
function Slides({ products }) {
  const [index, set] = useState(0),
    [paused, pause] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [hover, H] = useState(false);
  useEffect(() => {
    if (paused || hover) return;
    const timer = setInterval(() => set((i) => (i + 1) % slides.length), 5500);
    return () => clearInterval(timer);
  }, [paused, hover]);
  const [file, label] = slides[index];
  const product = products.find(
    (p) => p.name.toLowerCase() === label.toLowerCase(),
  );
  const href = product
    ? productPath(product)
    : wa(
        `I'm interested in the ${label}. Please confirm price and availability.`,
      );
  return (
    <figure
      className="showcase"
      aria-label="Laptop collections"
      onMouseEnter={() => H(true)}
      onMouseLeave={() => H(false)}
    >
      <a className="slidePhoto" href={href}>
        <strong>{label}</strong>
        <img key={file} src={`/slides/${file}.webp`} alt="" />
      </a>
      <figcaption>
        <a href={href}>
          Shop Now <ArrowRight size={17} />
        </a>
      </figcaption>
      <div className="slideButtons">
        <button
          aria-label="Previous slide"
          onClick={() => set((index + slides.length - 1) % slides.length)}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label={paused ? "Play slides" : "Pause slides"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button
          aria-label="Next slide"
          onClick={() => set((index + 1) % slides.length)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="slideDots">
        {slides.map(([name, group], i) => (
          <button
            key={name}
            aria-label={"Show " + group}
            aria-pressed={i === index}
            onClick={() => set(i)}
          />
        ))}
      </div>
    </figure>
  );
}
function ReviewStrip({ reviews, shop }) {
  const [paused, P] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  if (!reviews.length) return null;
  const rows = reviews;
  const cards = Array.from(
    { length: Math.ceil(4 / rows.length) },
    () => rows,
  ).flat();
  return (
    <div className="reviewsBand">
      <header>
        <h2>Customer reviews</h2>
        <button onClick={() => P(!paused)}>
          {paused ? <Play /> : <Pause />}
          {paused ? "Play" : "Pause"}
        </button>
      </header>
      <div className="rail" tabIndex={0}>
        <div
          className="ticker"
          style={{
            animationDuration: cards.length * 9 + "s",
            animationPlayState: paused ? "paused" : undefined,
          }}
        >
          {[0, 1].map((copy) => (
            <div key={copy} aria-hidden={!!copy}>
              {cards.map((r, i) => (
                <article key={i} aria-hidden={i >= rows.length}>
                  <strong aria-label={r.rating + " out of 5"}>
                    {"★".repeat(r.rating)}
                    {"☆".repeat(5 - r.rating)}
                  </strong>
                  <p>{r.body}</p>
                  {r.reviewer}
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => shop("All Laptops")}>
        Choose a laptop to review <ArrowRight />
      </button>
    </div>
  );
}
