import React from "react";

export default function MobileBar({ shop, onCart }) {
  return (
    <div className="mobileBar">
      <a href="/">Home</a>
      <button onClick={() => shop("All Laptops")}>Shop</button>
      <button onClick={() => shop("Wishlist")}>Saved</button>
      <button onClick={onCart}>Cart</button>
      <a href="#/account">Account</a>
    </div>
  );
}
