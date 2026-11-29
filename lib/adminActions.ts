"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { isPlan } from "@/lib/plans";
import { grantPro } from "@/lib/proGrant";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions";

const fail = (error: string): ActionResult => ({ ok: false, error });
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** E-mails de admin vêm da variável ADMIN_EMAILS (separados por vírgula). */
export async function getAdminEmail(): Promise<string | null> {
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!list.length) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = String(data?.claims?.email ?? "").toLowerCase();
  return email && list.includes(email) ? email : null;
}

function makeCode() {
  const b = randomBytes(15);
  const chars = Array.from(b, (x) => ALPHABET[x % ALPHABET.length]);
  return `MYM-${chars.slice(0, 5).join("")}-${chars.slice(5, 10).join("")}-${chars.slice(10, 15).join("")}`;
}

export async function createProKey(fd: FormData): Promise<ActionResult> {
  if (!(await getAdminEmail())) return fail("Sem permissão.");
  const plan = str(fd, "plan");
  if (!isPlan(plan)) return fail("Plano inválido.");
  const qty = Math.min(20, Math.max(1, Number(str(fd, "qty") || 1) | 0));
  const note = str(fd, "note").slice(0, 80) || null;
  const rows = Array.from({ length: qty }, () => ({ code: makeCode(), plan, note }));
  const { error } = await createAdminClient().from("pro_keys").insert(rows);
  if (error) return fail(error.message);
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteProKey(code: string): Promise<ActionResult> {
  if (!(await getAdminEmail())) return fail("Sem permissão.");
  const { error } = await createAdminClient().from("pro_keys").delete().eq("code", code).is("redeemed_by", null);
  if (error) return fail(error.message);
  revalidatePath("/admin");
  return { ok: true };
}

async function findUserId(email: string): Promise<string | null> {
  const admin = createAdminClient();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u) return u.id;
    if (data.users.length < 200) break;
  }
  return null;
}

/** Dá Pro direto a um usuário pelo e-mail (ou revoga, com plan = "revoke"). */
export async function grantProByEmail(fd: FormData): Promise<ActionResult> {
  if (!(await getAdminEmail())) return fail("Sem permissão.");
  const email = str(fd, "email").toLowerCase();
  const plan = str(fd, "plan");
  if (!email.includes("@")) return fail("Informe o e-mail.");
  const id = await findUserId(email);
  if (!id) return fail("Nenhum usuário com esse e-mail.");
  const admin = createAdminClient();
  if (plan === "revoke") {
    const { error } = await admin.from("pro_access").delete().eq("user_id", id);
    if (error) return fail(error.message);
  } else if (isPlan(plan)) {
    const { error } = await grantPro(admin, id, plan);
    if (error) return fail(error.message);
  } else return fail("Plano inválido.");
  revalidatePath("/admin");
  return { ok: true };
}

/** Resgate de chave pelo próprio usuário (em Planos). Libera o Pro para o dono dos dados. */
export async function redeemProKey(fd: FormData): Promise<ActionResult> {
  const code = str(fd, "code").toUpperCase().replace(/\s+/g, "");
  if (!/^MYM-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(code)) return fail("Chave inválida.");
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return fail("Sessão expirada. Entre novamente.");
  const { data: owner } = await supabase.rpc("data_owner");
  if (!owner) return fail("Conta não encontrada.");

  const admin = createAdminClient();
  // reivindica a chave só se ainda estiver livre (evita uso duplo)
  const { data: claimed } = await admin
    .from("pro_keys")
    .update({ redeemed_by: owner, redeemed_at: new Date().toISOString() })
    .eq("code", code)
    .is("redeemed_by", null)
    .select("plan");
  if (!claimed || claimed.length === 0) return fail("Chave inválida ou já usada.");
  const plan = claimed[0].plan;
  if (!isPlan(plan)) return fail("Chave inválida.");
  const { error } = await grantPro(admin, owner, plan);
  if (error) {
    await admin.from("pro_keys").update({ redeemed_by: null, redeemed_at: null }).eq("code", code);
    return fail("Não foi possível liberar agora. Tente de novo.");
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
