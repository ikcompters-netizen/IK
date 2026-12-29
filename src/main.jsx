import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "./styles/style.css";
import "./styles/brand.css";
import App from "./App";
import Admin from "./admin/AdminShell";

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

  return admin ? <Admin /> : <App />;
}

createRoot(document.querySelector("#root")).render(<Root />);
