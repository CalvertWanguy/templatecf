import { notifyLoyaltyClient } from "@/lib/loyalty-push";
import { getAdmin } from "@/lib/admin-session";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getLoyaltySettings } from "@/lib/loyalty-server";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Accès réservé au CMS." }, { status: 401 });
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const action =
      body.action === "redeem_gift" || body.action === "remove_stamp"
        ? body.action
        : "add_stamp";
    const addedBy = admin.email || "Admin";
    const note = body.note ? String(body.note).trim() : null;

    const { data: updated, error } = await getSupabaseAdmin().rpc("apply_loyalty_stamp", {
      target_id: id, stamp_action: action, staff: addedBy, stamp_note: note,
    });
    if (error?.code === "PT400" || error?.code === "PT404") {
      return NextResponse.json({ error: error.message }, { status: Number(error.code.slice(2)) });
    }
    if (error) throw error;

    const settings = await getLoyaltySettings();
    const { data: history } = await getSupabaseAdmin()
      .from("loyalty_stamps")
      .select("*")
      .eq("client_id", id)
      .order("created_at", { ascending: false })
      .limit(30);

    if (action === "add_stamp") {
      const message = updated.stamps_count >= settings.stamps_required
        ? "Votre cadeau est prêt au comptoir !"
        : "Un tampon a été ajouté à votre carte.";
      await notifyLoyaltyClient(id, message);
    }

    return NextResponse.json({
      client: updated,
      stamps: history || [],
      settings,
    });
  } catch (err) {
    console.error("[POST /api/loyalty/clients/[id]/stamps] Erreur:", err);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour des tampons." },
      { status: 500 },
    );
  }
}
