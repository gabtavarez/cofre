import type { SupabaseClient } from "@supabase/supabase-js";
import { PLANS, type PlanId } from "@/lib/plans";

/** Concede (ou soma) Pro a um usuário. Passes com prazo somam ao tempo que ainda resta. */
export async function grantPro(admin: SupabaseClient, userId: string, plan: PlanId) {
  const days = PLANS[plan].days;
  const now = new Date().toISOString();
  if (days === null) {
    return admin.from("pro_access").upsert({ user_id: userId, lifetime: true, expires_at: null, updated_at: now });
  }
  const { data: cur } = await admin.from("pro_access").select("lifetime,expires_at").eq("user_id", userId).maybeSingle();
  const base = cur?.expires_at && new Date(cur.expires_at).getTime() > Date.now() ? new Date(cur.expires_at).getTime() : Date.now();
  return admin
    .from("pro_access")
    .upsert({ user_id: userId, lifetime: cur?.lifetime ?? false, expires_at: new Date(base + days * 86400000).toISOString(), updated_at: now });
}
