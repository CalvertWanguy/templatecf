import { NextRequest, NextResponse } from "next/server";
import { isPushEndpoint } from "@/lib/loyalty-push";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const { endpoint, keys, token } = body ?? {};
  if (typeof endpoint !== "string" || !isPushEndpoint(endpoint)
    || typeof token !== "string" || !/^[A-Za-z0-9_-]+$/.test(keys?.auth ?? "")
    || !/^[A-Za-z0-9_-]+$/.test(keys?.p256dh ?? "")) {
    return NextResponse.json({ error: "Abonnement invalide." }, { status: 400 });
  }

  const { data: client } = await getSupabaseAdmin().from("loyalty_clients")
    .select("id").eq("qr_token", token).eq("status", "active").maybeSingle();
  if (!client) return NextResponse.json({ error: "Carte active introuvable." }, { status: 404 });

  const { error } = await getSupabaseAdmin().from("loyalty_push_subscriptions")
    .upsert({ client_id: client.id, endpoint, keys_json: keys }, { onConflict: "endpoint" });
  if (error) return NextResponse.json({ error: "Abonnement indisponible." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
