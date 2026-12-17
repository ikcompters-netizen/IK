import { rmSync } from "node:fs";
export default {
  server: { allowedHosts: [".e2b.app"] },
  plugins: [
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
