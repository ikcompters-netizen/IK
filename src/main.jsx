import React, { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "./styles/style.css";
import "./styles/brand.css";
// Shell-critical despite the name: this sheet hides the mobile bar on desktop
// and carries the sticky nav, search suggestions, dark mode and modal rules.
// It used to be imported only by the lazily loaded portal, so until a visitor
// opened /account the mobile bar rendered as a bare list of links.
import "./styles/business.css";
import App from "./App";

// The dashboard is a large, rarely used bundle: load it only on /admin.
const Admin = lazy(() => import("./admin/AdminShell"));

const isAdminRoute = () =>
  location.pathname.replace(/\/$/, "") === "/admin" ||
  location.hash === "#/admin";

function Root() {
  const [admin, setAdmin] = useState(isAdminRoute);

  useEffect(() => {
    const sync = () => setAdmin(isAdminRoute());
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  return admin ? (
    <Suspense fallback={<div className="loadingPage">Loading the admin…</div>}>
      <Admin />
    </Suspense>
  ) : (
    <App />
  );
}

createRoot(document.querySelector("#root")).render(<Root />);

// The service worker only caches the app shell. Catalogue data, prices and
// orders always come from the network, so nothing here can go stale.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((registration) => registration.update())
      .catch(() => {
        /* offline support is optional */
      });
  });
}
