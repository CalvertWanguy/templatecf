import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const adminCookie = "cf-admin-session";

export function authClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export async function hasAdminAccess(id: string) {
  const { data } = await getSupabaseAdmin()
    .from("loyalty_admins")
    .select("user_id")
    .eq("user_id", id)
    .maybeSingle();
  return Boolean(data);
}

export async function getAdmin() {
  const token = (await cookies()).get(adminCookie)?.value;
  if (!token) return null;
  const { data: { user }, error } = await authClient().auth.getUser(token);
  if (error || !user || !(await hasAdminAccess(user.id))) return null;
  return user;
}
