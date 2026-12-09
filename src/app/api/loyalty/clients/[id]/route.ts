import { authClient, getAdmin } from "@/lib/admin-session";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Accès réservé au CMS." }, { status: 401 });
  try {
    const { id } = await context.params;
    const [clientRes, stampsRes] = await Promise.all([
      getSupabaseAdmin().from("loyalty_clients").select("*").eq("id", id).maybeSingle(),
      getSupabaseAdmin()
        .from("loyalty_stamps")
        .select("*")
        .eq("client_id", id)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    if (clientRes.error) throw clientRes.error;
    if (!clientRes.data) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    return NextResponse.json({
      client: clientRes.data,
      stamps: stampsRes.data || [],
    });
  } catch (err) {
    console.error("[GET /api/loyalty/clients/[id]] Erreur:", err);
    return NextResponse.json({ error: "Erreur lecture client." }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Accès réservé au CMS." }, { status: 401 });
  try {
    const { id } = await context.params;
    const body = await request.json();

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.first_name === "string" && body.first_name.trim()) {
      updates.first_name = body.first_name.trim();
    }
    if (typeof body.last_name === "string" && body.last_name.trim()) {
      updates.last_name = body.last_name.trim();
    }
    if (typeof body.birth_date === "string" && body.birth_date.trim()) {
      updates.birth_date = body.birth_date.trim();
    }
    if (body.phone !== undefined) {
      updates.phone = body.phone ? String(body.phone).trim() : null;
    }
    if (body.email !== undefined) {
      updates.email = body.email ? String(body.email).trim().toLowerCase() : null;
    }
    if (body.status === "active" || body.status === "pending") {
      updates.status = body.status;
    }

    const { data, error } = await getSupabaseAdmin()
      .from("loyalty_clients")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    return NextResponse.json({ client: data });
  } catch (err) {
    console.error("[PATCH /api/loyalty/clients/[id]] Erreur:", err);
    return NextResponse.json({ error: "Erreur mise à jour client." }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Accès réservé au CMS." }, { status: 401 });
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ error: "Le mot de passe administrateur est requis." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.password !== "string" || !body.password || !admin.email) {
    return NextResponse.json({ error: "Le mot de passe administrateur est requis." }, { status: 400 });
  }

  try {
    const { data: verification, error: authError } = await authClient().auth.signInWithPassword({
      email: admin.email,
      password: body.password,
    });
    if (authError?.status === 429) {
      return NextResponse.json({ error: "Trop de tentatives. Réessayez dans un instant." }, { status: 429 });
    }
    if (authError || verification.user?.id !== admin.id || !verification.session) {
      return NextResponse.json({ error: "Impossible de confirmer le mot de passe administrateur." }, { status: 403 });
    }

    const { id } = await context.params;
    const { data, error } = await getSupabaseAdmin()
      .from("loyalty_clients")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("[DELETE /api/loyalty/clients/[id]] Erreur:", err);
    return NextResponse.json({ error: "Erreur suppression client." }, { status: 500 });
  }
}
