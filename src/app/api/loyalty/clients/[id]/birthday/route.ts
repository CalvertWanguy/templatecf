import { getAdmin } from "@/lib/admin-session";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { BRAND_NAME, formatBirthdayMessage, getLoyaltySettings } from "@/lib/loyalty-server";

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

    const { data: clientRow, error } = await getSupabaseAdmin()
      .from("loyalty_clients")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!clientRow) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const settings = await getLoyaltySettings();
    const rawTemplate =
      typeof body.custom_message === "string" && body.custom_message.trim()
        ? body.custom_message.trim()
        : settings.birthday_message;

    const finalMessage = formatBirthdayMessage(
      rawTemplate,
      clientRow.first_name,
      clientRow.last_name,
    );

    const cleanedPhone = String(clientRow.phone || "").replace(/[^0-9]/g, "");
    const whatsappUrl = cleanedPhone
      ? `https://wa.me/${cleanedPhone}?text=${encodeURIComponent(finalMessage)}`
      : null;
    const via = body.via === "whatsapp" ? "whatsapp" : "email";

    if (via === "whatsapp" && !whatsappUrl) {
      return NextResponse.json({ error: "Aucun numéro WhatsApp renseigné." }, { status: 400 });
    }
    if (via === "email") {
      if (!clientRow.email) {
        return NextResponse.json({ error: "Aucune adresse e-mail renseignée." }, { status: 400 });
      }
      if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
        return NextResponse.json({ error: "L’envoi par e-mail nécessite la configuration Resend." }, { status: 503 });
      }
      const resend = new Resend(process.env.RESEND_API_KEY);
      const { error: sendError } = await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL,
        to: clientRow.email,
        subject: `Joyeux anniversaire ${clientRow.first_name} ! · ${BRAND_NAME}`,
        text: finalMessage,
      });
      if (sendError) {
        return NextResponse.json({ error: "Le service e-mail a refusé le message." }, { status: 502 });
      }
    }

    const currentYear = new Date().getFullYear();
    const { data: updated } = await getSupabaseAdmin()
      .from("loyalty_clients")
      .update({
        last_birthday_sent_year: currentYear,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();

    return NextResponse.json({
      ok: true,
      client: updated || clientRow,
      message: finalMessage,
      emailSent: via === "email",
      whatsappUrl,
    });
  } catch (err) {
    console.error("[POST /api/loyalty/clients/[id]/birthday] Erreur:", err);
    return NextResponse.json({ error: "Erreur lors de l'envoi du message." }, { status: 500 });
  }
}
