import React, { useEffect, useRef } from "react";
import { turnstileEnabled, turnstileSiteKey } from "../lib/turnstile";

let loading;

function loadScript() {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    if (window.turnstile) return resolve();
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Turnstile failed to load"));
    document.head.append(script);
  });
  return loading;
}

/**
 * Renders a Cloudflare Turnstile widget when a site key is configured.
 * Returns null (and no extra requirement) when Turnstile is off.
 */
export default function Turnstile({ onToken, resetKey = 0 }) {
  const node = useRef(null);
  const widget = useRef(null);
  const callback = useRef(onToken);

  useEffect(() => {
    callback.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!turnstileEnabled) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !node.current || !window.turnstile) return;
        widget.current = window.turnstile.render(node.current, {
          sitekey: turnstileSiteKey,
          theme: document.body.classList.contains("night") ? "dark" : "light",
          callback: (token) => callback.current(token),
          "expired-callback": () => callback.current(""),
          "error-callback": () => callback.current(""),
        });
      })
      .catch(() => callback.current(""));
    return () => {
      cancelled = true;
      if (widget.current && window.turnstile) {
        try {
          window.turnstile.remove(widget.current);
        } catch {
          /* widget already gone */
        }
      }
      widget.current = null;
    };
  }, [resetKey]);

  if (!turnstileEnabled) return null;
  return <div className="turnstile" ref={node} />;
}
