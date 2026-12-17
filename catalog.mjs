export const catalogURL = "https://bwdlqokvpmajdbogdpfn.supabase.co",
  publishableKey = "sb_publishable_-SP5HNgQhkK1QvtIhVVsFw_Eg1RLu1c";
export const productPath = (p) =>
  "/laptops/" +
  p.id +
  "-" +
  p.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
