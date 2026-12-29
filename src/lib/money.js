export const money = (n) => "Rs. " + Number(n || 0).toLocaleString("en-US");

export const orderTotal = (order) =>
  (order?.items || []).reduce(
    (sum, line) => sum + (Number(line?.qty) * Number(line?.price) || 0),
    0,
  );

/** "2026-12-31" -> "Thu 31 Dec 2026", for delivery estimates. */
export function formatDate(value) {
  if (!value) return "";
  const date =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(value + "T00:00:00")
      : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  const day = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${weekday} ${day}`;
}
