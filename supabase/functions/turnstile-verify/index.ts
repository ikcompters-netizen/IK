// Cloudflare Turnstile verification.
//
// The browser renders a Turnstile widget and receives a one-use token. This
// function checks that token with Cloudflare using the secret, so a script that
// posts straight to PostgREST never obtains a valid token.
//
// Deploy:  supabase functions deploy turnstile-verify --no-verify-jwt
// Secret:  supabase secrets set TURNSTILE_SECRET=0x...
// Client:  VITE_TURNSTILE_SITE_KEY=0x... at build time.
//
// If TURNSTILE_SECRET is missing the function answers 503 and the storefront
// keeps working: Turnstile only becomes mandatory once both keys are set.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST")
    return json({ ok: false, error: "Method not allowed" }, 405);

  const secret = Deno.env.get("TURNSTILE_SECRET");
  if (!secret)
    return json({ ok: false, error: "Turnstile is not configured" }, 503);

  let token: unknown;
  try {
    ({ token } = await request.json());
  } catch {
    return json({ ok: false, error: "Bad request" }, 400);
  }

  if (typeof token !== "string" || !token || token.length > 2048)
    return json({ ok: false, error: "Please complete the verification." }, 400);

  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) form.append("remoteip", ip);

  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body: form },
    );
    const outcome = await response.json();
    if (!outcome.success)
      return json({ ok: false, error: "Verification failed. Please try again." }, 400);
    return json({ ok: true });
  } catch {
    return json({ ok: false, error: "Verification is unavailable" }, 502);
  }
});
