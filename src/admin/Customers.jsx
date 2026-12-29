import React from "react";

export default function Customers({ customers, match, go, setQuery }) {
  return (
    <div className="box">
      <h2>Customers ({customers.length})</h2>
      {customers.filter(match).map((c) => (
        <div key={c.phone} className="line">
          <div>
            {c.customer}
            <small>{c.phone}</small>
          </div>
          {c.count} orders
          <button
            onClick={() => {
              go(2);
              setQuery(c.phone);
            }}
          >
            View orders
          </button>
        </div>
      ))}
    </div>
  );
}
