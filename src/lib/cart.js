// Cart maths and the checkout payload.
//
// The payload deliberately carries only id, ram and qty: prices are read from
// ik_products by the ik_place_order() database function, so nothing the browser
// believes about money can reach an order. Keep it that way.

export const cartCount = (bag, cart, code) =>
  bag.reduce((n, p) => n + (cart[code(p)] || 0), 0);

export const cartTotal = (bag, cart, code) =>
  bag.reduce((n, p) => n + p.price * (cart[code(p)] || 0), 0);

export const orderLines = (bag, cart, code) =>
  bag.map((p) => ({ id: p.id, ram: p.ram, qty: cart[code(p)] }));
