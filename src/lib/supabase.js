import { createClient } from "@supabase/supabase-js";
import { catalogURL, publishableKey } from "./catalog";

/**
 * The browser only ever holds the publishable key. Every write goes through a
 * policy, a trigger or a security definer function — see supabase/migrations.
 */
export const db = createClient(catalogURL, publishableKey);
