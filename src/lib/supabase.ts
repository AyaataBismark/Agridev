import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl!, supabaseAnonKey!);
  }
  return cachedClient;
}

/**
 * Scoped Realtime channel name so subscribers only receive GPS/location updates
 * for a delivery they are authorized to access (backed by RLS on delivery_locations).
 */
export function getScopedDeliveryChannelName(shipmentId: string, userId: string): string {
  return `delivery:${shipmentId}:user:${userId}`;
}
