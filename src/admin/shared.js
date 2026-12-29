export const statuses = [
  "Pending",
  "Confirmed",
  "Inspected",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export async function checked(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

export function exportRows(rows, name = "ik-orders.json") {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
  );
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
