import { getAdmin } from "@/lib/admin-session";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { generateQrToken, getLoyaltySettings } from "@/lib/loyalty-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await getAdmin())) return NextResponse.json({ error: "Accès réservé au CMS." }, { status: 401 });
  try {
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") || "").trim();

    let query = getSupabaseAdmin()
      .from("loyalty_clients")
      .select("*")
      .order("created_at", { ascending: false });

    if (status === "active" || status === "pending") {
      query = query.eq("status", status);
    }

    const [clientsRes, settings] = await Promise.all([query, getLoyaltySettings()]);
    if (clientsRes.error) throw clientsRes.error;

    return NextResponse.json({
      clients: clientsRes.data || [],
      settings,
    });
  } catch (err) {
    console.error("[GET /api/loyalty/clients] Erreur:", err);
    return NextResponse.json({ error: "Impossible de charger les clients." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const firstName = String(body.first_name || "").trim();
    const lastName = String(body.last_name || "").trim();
    const birthDate = String(body.birth_date || "").trim();
    const phone = body.phone ? String(body.phone).trim() : null;
    const email = body.email ? String(body.email).trim().toLowerCase() : null;
    const source = body.source === "public" ? "public" : "admin";
    if (source === "admin" && !(await getAdmin())) {
      return NextResponse.json({ error: "Accès réservé au CMS." }, { status: 401 });
    }

    if (!firstName || !lastName || !birthDate) {
      return NextResponse.json(
        { error: "Prénom, nom et date de naissance sont obligatoires." },
        { status: 400 },
      );
    }

    const settings = await getLoyaltySettings();
    const status = source === "admin" ? "active" : settings.auto_approve ? "active" : "pending";
    const qrToken = generateQrToken();

    const { data, error } = await getSupabaseAdmin()
      .from("loyalty_clients")
      .insert({
        first_name: firstName,
        last_name: lastName,
        birth_date: birthDate,
        phone,
        email,
        qr_token: qrToken,
        status,
      })
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json({ client: data, settings }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/loyalty/clients] Erreur:", err);
    return NextResponse.json({ error: "Impossible de créer le client fidélité." }, { status: 500 });
  }
}
