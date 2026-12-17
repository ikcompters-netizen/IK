import React, { useEffect, useRef, useState } from "react";
import { Mouse, RotateCcw, Minus, Plus, ArrowDown, Phone } from "lucide-react";
import "./experience.css";
function Machine({ model }) {
  const brand = model?.name.split(" ")[0] || "IK Laptops";
  return (
    <div className={"machine " + (model?.category || "")}>
      <div className="deck">
        <div className="keys">
          {Array.from({ length: 84 }, (_, i) => (
            <i
              key={i}
              data-key={
                "1234567890-=←⌫QWERTYUIOP[]\\|ASDFGHJKL;:↵  ZXCVBNM,....  "[i]
              }
            />
          ))}
        </div>
        <div className="pad" />
        <div className="bottom" />
        <div className="lip" />
      </div>
      <div className="lid">
        <div className="display">
          {!model && (
            <div className="word">
              <img src="/ik.svg" />
              IK Laptops
            </div>
          )}
        </div>
        <div className="shell">
          <img src="/ik.svg" hidden={!!model} />
          {brand}
        </div>
      </div>
    </div>
  );
}
export function Intro({ shop }) {
  const stage = useRef();
  useEffect(() => {
    function move() {
      let el = stage.current,
        r = el.getBoundingClientRect(),
        p = Math.min(
          1,
          Math.max(0, (-r.top / (r.height - innerHeight)) * 1.15),
        );
      el.style.setProperty("--p", p);
    }
    move();
    window.addEventListener("scroll", move);
    window.addEventListener("resize", move);
    return () => {
      window.removeEventListener("scroll", move);
      window.removeEventListener("resize", move);
    };
  }, []);
  return (
    <div ref={stage} className="stage">
      <div className="scene">
        <div className="eyebrow">IK COMPUTERS　 /　 WHOLESALE & RETAIL</div>
        <Machine />
        <button className="explore" onClick={() => shop()}>
          <Mouse /> Scroll to explore <ArrowDown />
        </button>
      </div>
    </div>
  );
}
export function Viewer({ model }) {
  const [angle, set] = useState([-18, -25, 1]),
    drag = useRef();
  const [x, y, z] = angle;
  return (
    <>
      <div
        className="viewer"
        style={{ "--x": x + "deg", "--y": y + "deg", "--z": z }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = [e.clientX, e.clientY, x, y];
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onPointerMove={(e) => {
          if (drag.current) {
            let [a, b, c, d] = drag.current;
            set([c - (e.clientY - b) * 0.6, d + (e.clientX - a) * 0.6, z]);
          }
        }}
      >
        <Machine model={model} />
      </div>
      <header>
        Drag to rotate · Illustrative 3D
        <button
          aria-label="Zoom out"
          onClick={() => set([x, y, Math.max(0.5, z - 0.15)])}
        >
          <Minus />
        </button>
        <button
          aria-label="Zoom in"
          onClick={() => set([x, y, Math.min(2, z + 0.15)])}
        >
          <Plus />
        </button>
        <button aria-label="Reset view" onClick={() => set([-18, -25, 1])}>
          <RotateCcw />
        </button>
      </header>
    </>
  );
}
export function Contact() {
  return (
    <div className="contact">
      <h3>IK Computers · Wholesale & Retail</h3>Imran Khan{" "}
      <a href="tel:+923459494129">0345 9494 129</a>
      <p>9-A, 2nd Floor, Hafeez Center, Lahore</p>
      <p>G-11 Fareed Plaza, Shadman Market, Lahore</p>
      <a href="https://www.iklaptops.com">www.iklaptops.com</a> · Connecting you
      to possibilities
    </div>
  );
}
export function Reviews({ db, product }) {
  const [rows, R] = useState([]),
    [message, M] = useState("");
  async function load() {
    let q = db.from("ik_reviews").select();
    if (product) q = q.eq("product", product).eq("approved", true);
    let { data, error } = await q;
    if (error) M("Reviews unavailable");
    else R(data);
  }
  useEffect(() => {
    load();
  }, [product]);
  async function submit(e) {
    e.preventDefault();
    let f = e.target;
    M("Submitting…");
    let { error } = await db
      .from("ik_reviews")
      .insert({ ...Object.fromEntries(new FormData(f)), product });
    M(error ? "Could not submit review" : "Thank you! Awaiting approval.");
    if (!error) f.reset();
  }
  return (
    <div>
      <h3>Reviews ({rows.length})</h3>
      {rows.map((r) => (
        <article key={r.id}>
          {r.reviewer} · {"★".repeat(r.rating)}
          <p>{r.body}</p>
          {!product && (
            <>
              {r.product}
              {!r.approved && (
                <button
                  onClick={async () => {
                    await db
                      .from("ik_reviews")
                      .update({ approved: true })
                      .eq("id", r.id);
                    load();
                  }}
                >
                  Approve
                </button>
              )}
              <button
                onClick={async () => {
                  await db.from("ik_reviews").delete().eq("id", r.id);
                  load();
                }}
              >
                Remove
              </button>
            </>
          )}
        </article>
      ))}
      {product && (
        <form onSubmit={submit}>
          <input
            required
            name="reviewer"
            maxLength="60"
            placeholder="Your name"
          />
          <select name="rating">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)}
              </option>
            ))}
          </select>
          <input
            name="body"
            required
            maxLength="600"
            placeholder="Share your experience"
          />
          <button>Submit review</button>
        </form>
      )}
      {message}
    </div>
  );
}
