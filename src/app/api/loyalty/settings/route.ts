import { getAdmin } from "@/lib/admin-session";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getLoyaltySettings } from "@/lib/loyalty-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Accès réservé au CMS." }, { status: 401 });
  try {
    const settings = await getLoyaltySettings();
    return NextResponse.json(settings);
  } catch (err) {
    console.error("[GET /api/loyalty/settings] Erreur:", err);
    return NextResponse.json({ error: "Erreur lecture paramètres." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Accès réservé au CMS." }, { status: 401 });
  try {
    const body = await request.json();
    const stampsRequired = Math.max(1, Math.min(50, Math.round(Number(body.stamps_required)) || 10));
    const birthdayMessage = String(body.birthday_message || "").trim();
    const autoApprove = Boolean(body.auto_approve);

    if (!birthdayMessage) {
      return NextResponse.json(
        { error: "Le message d'anniversaire ne peut pas être vide." },
        { status: 400 },
      );
    }

    const { data, error } = await getSupabaseAdmin()
      .from("loyalty_settings")
      .upsert(
        {
          id: "default",
          stamps_required: stampsRequired,
          birthday_message: birthdayMessage,
          auto_approve: autoApprove,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      )
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err) {
    console.error("[PUT /api/loyalty/settings] Erreur:", err);
    return NextResponse.json({ error: "Impossible de sauvegarder les paramètres." }, { status: 500 });
  }
}
