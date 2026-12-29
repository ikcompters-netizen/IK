import { rmSync } from "node:fs";
import { inlineEntryCssPlugin } from "./scripts/inline-css.mjs";

export default {
  server: { host: "0.0.0.0", allowedHosts: [".e2b.app"] },
  preview: { host: "0.0.0.0", allowedHosts: [".e2b.app"] },
  build: {
    // Leaflet, Supabase and the icon set are all needed on first paint of the
    // storefront; split the admin bundle out so shoppers never download it.
    chunkSizeWarningLimit: 800,
  },
  plugins: [
    // The shell carries its own CSS so a cached document can never render
    // unstyled against a newer asset set.
    inlineEntryCssPlugin(),
    {
      name: "search-console",
      transformIndexHtml(html) {
        const token = process.env.GOOGLE_SITE_VERIFICATION;
        if (!token || !/^[-\w]+$/.test(token)) return html;
        return html.replace(
          "</head>",
          `<meta name="google-site-verification" content="${token}"></head>`,
        );
      },
      closeBundle() {
        if (process.env.VERCEL === "1")
          rmSync("dist/sitemap.xml", { force: true });
      },
    },
  ],
};
