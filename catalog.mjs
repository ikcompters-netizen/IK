export const catalogURL = "https://bwdlqokvpmajdbogdpfn.supabase.co",
  publishableKey = "sb_publishable_-SP5HNgQhkK1QvtIhVVsFw_Eg1RLu1c";
export const productPath = (p) =>
  (accessory(p) ? "/accessories/" : "/laptops/") +
  p.id +
  "-" +
  p.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const accessories = [
  "Laptop chargers",
  "Video cables",
  "Mice",
  "Keyboards",
];
export const accessory = (p) => accessories.includes(p.category);
export const categoryLabel = (name) => (name === "Mice" ? "Mouse" : name);
