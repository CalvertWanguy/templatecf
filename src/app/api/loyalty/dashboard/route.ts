import { getAdmin } from "@/lib/admin-session";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getLoyaltySettings, isBirthdayToday } from "@/lib/loyalty-server";
import type { LoyaltyClient } from "@/types/loyalty";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Accès réservé au CMS." }, { status: 401 });
  try {
    const [settings, clientsRes, stampsCountRes, recentStampsRes] = await Promise.all([
      getLoyaltySettings(),
      getSupabaseAdmin()
        .from("loyalty_clients")
        .select("*")
        .order("created_at", { ascending: false }),
      getSupabaseAdmin()
        .from("loyalty_stamps")
        .select("id", { count: "exact", head: true })
        .eq("type", "stamp"),
      getSupabaseAdmin()
        .from("loyalty_stamps")
        .select("*, loyalty_clients(first_name, last_name)")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    if (clientsRes.error) throw clientsRes.error;

    const allClients = (clientsRes.data || []) as LoyaltyClient[];
    const totalClients = allClients.filter((c) => c.status === "active").length;
    const pendingClients = allClients.filter((c) => c.status === "pending").length;
    const totalGifts = allClients.reduce((sum, c) => sum + (Number(c.gifts_count) || 0), 0);
    const todayBirthdays = allClients.filter((c) => isBirthdayToday(c.birth_date));
    const recentClients = allClients.slice(0, 8);

    const recentStamps = (recentStampsRes.data || []).map((row: Record<string, unknown>) => {
      const clientRel = row.loyalty_clients as { first_name?: string; last_name?: string } | null;
      return {
        id: row.id,
        client_id: row.client_id,
        type: row.type,
        added_by: row.added_by,
        note: row.note,
        created_at: row.created_at,
        first_name: clientRel?.first_name || "",
        last_name: clientRel?.last_name || "",
      };
    });

    return NextResponse.json({
      totalClients,
      pendingClients,
      totalStamps: stampsCountRes.count || 0,
      totalGifts,
      todayBirthdays,
      recentClients,
      recentStamps,
      settings,
    });
  } catch (err) {
    console.error("[GET /api/loyalty/dashboard] Erreur:", err);
    return NextResponse.json(
      { error: "Impossible de charger le tableau de bord fidélité." },
      { status: 500 },
    );
  }
}
