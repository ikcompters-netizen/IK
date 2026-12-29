export const money = (n) => "Rs. " + Number(n || 0).toLocaleString("en-US");

export const orderTotal = (order) =>
  (order?.items || []).reduce(
    (sum, line) => sum + (Number(line?.qty) * Number(line?.price) || 0),
    0,
  );
