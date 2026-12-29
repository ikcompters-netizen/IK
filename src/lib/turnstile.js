import { catalogURL, publishableKey } from "./catalog";

/**
 * Cloudflare Turnstile.
 *
 * Turnstile is opt-in: it only switches on when VITE_TURNSTILE_SITE_KEY is set
 * at build time, and the matching secret is set for the turnstile-verify edge
 * function. While it is off, the Postgres rate limiter in
 * supabase/migrations/20261229090100_request_throttling.sql is the backstop.
 */
export const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || "";
export const turnstileEnabled = Boolean(turnstileSiteKey);

export async function verifyTurnstile(token) {
  if (!turnstileEnabled) return { ok: true };
  if (!token) return { ok: false, error: "Please complete the verification." };
  try {
    const response = await fetch(
      `${catalogURL}/functions/v1/turnstile-verify`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: publishableKey,
          Authorization: `Bearer ${publishableKey}`,
        },
        body: JSON.stringify({ token }),
      },
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body.ok)
      return {
        ok: false,
        error: body.error || "Verification failed. Please try again.",
      };
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        "Verification is unavailable right now. Please try again or message us on WhatsApp.",
    };
  }
}
