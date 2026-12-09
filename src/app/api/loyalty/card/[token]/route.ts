import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { formatBirthdayMessage, getLoyaltySettings, isBirthdayToday } from "@/lib/loyalty-server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await context.params;
    const [clientRes, settings] = await Promise.all([
      getSupabaseAdmin().from("loyalty_clients").select("id, first_name, last_name, birth_date, qr_token, stamps_count, gifts_count, status, last_birthday_sent_year").eq("qr_token", token).maybeSingle(),
      getLoyaltySettings(),
    ]);

    if (clientRes.error) throw clientRes.error;
    if (!clientRes.data) {
      return NextResponse.json({ error: "Carte fidélité introuvable." }, { status: 404 });
    }

    const { birth_date: birthDate, ...client } = clientRes.data;
    const { data: stamps } = await getSupabaseAdmin()
      .from("loyalty_stamps")
      .select("id, type, note, created_at")
      .eq("client_id", client.id)
      .order("created_at", { ascending: false })
      .limit(15);

    const birthdayToday = isBirthdayToday(birthDate);

    return NextResponse.json({
      client,
      settings,
      stamps: stamps || [],
      birthdayToday,
      birthdayMessage: birthdayToday
        ? formatBirthdayMessage(settings.birthday_message, client.first_name, client.last_name)
        : null,
    });
  } catch (err) {
    console.error("[GET /api/loyalty/card/[token]] Erreur:", err);
    return NextResponse.json({ error: "Erreur de chargement de la carte." }, { status: 500 });
  }
}
