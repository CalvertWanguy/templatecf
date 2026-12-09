import { NextRequest, NextResponse } from "next/server";
import { parseManualCardCode } from "@/lib/manual-card-code";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const identifier = String(body.identifier || "").trim();
    const firstName = String(body.first_name || "").trim();
    const lastName = String(body.last_name || "").trim();
    const birthDate = String(body.birth_date || "").trim();

    if (/^CF-[a-f0-9]{10}(?:[a-f0-9]{22})?$/i.test(identifier)) {
      const { data, error } = await getSupabaseAdmin().from("loyalty_clients")
        .select("qr_token").eq("qr_token", identifier.toUpperCase()).maybeSingle();
      if (error) throw error;
      if (data) return NextResponse.json(data);
    }

    const manualCode = parseManualCardCode(identifier);
    const hasBirthDate = /^\d{4}-\d{2}-\d{2}$/.test(birthDate);
    if (manualCode && hasBirthDate) {
      const suffixLength = manualCode.length === 12 ? 20 : 0;
      const { data, error } = await getSupabaseAdmin().from("loyalty_clients")
        .select("qr_token")
        .like("qr_token", `CF-${manualCode}${"_".repeat(suffixLength)}`)
        .eq("birth_date", birthDate)
        .limit(2);
      if (error) throw error;
      if (data.length === 1) return NextResponse.json(data[0]);
    }
    if (manualCode && !birthDate && !firstName && !lastName) {
      return NextResponse.json({ error: "Ajoutez votre date de naissance avec le code manuel." }, { status: 400 });
    }

    if (firstName && lastName && hasBirthDate
      && !/[%_*\\]/.test(firstName + lastName + identifier)) {
      const { data, error } = await getSupabaseAdmin().from("loyalty_clients")
        .select("qr_token, email, phone")
        .ilike("first_name", firstName)
        .ilike("last_name", lastName)
        .eq("birth_date", birthDate);
      if (error) throw error;
      const phone = identifier.replace(/[^0-9]/g, "");
      const matches = (data || []).filter((row) => !identifier
        || row.email?.toLowerCase() === identifier.toLowerCase()
        || (phone && row.phone?.replace(/[^0-9]/g, "") === phone));
      if (matches.length === 1) return NextResponse.json({ qr_token: matches[0].qr_token });
    }

    return NextResponse.json(
      { error: "Aucune carte fidélité trouvée avec ces informations." },
      { status: 404 },
    );
  } catch (err) {
    console.error("[POST /api/loyalty/card/lookup] Erreur:", err);
    return NextResponse.json({ error: "Erreur lors de la recherche." }, { status: 500 });
  }
}
