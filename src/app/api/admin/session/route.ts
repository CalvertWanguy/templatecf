import { NextRequest, NextResponse } from "next/server";
import { adminCookie, authClient, hasAdminAccess } from "@/lib/admin-session";

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ error: "Requête invalide." }, { status: 415 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.email !== "string" || typeof body?.password !== "string") {
    return NextResponse.json({ error: "Email et mot de passe requis." }, { status: 400 });
  }
  const { data, error } = await authClient().auth.signInWithPassword({
    email: body.email.trim(),
    password: body.password,
  });
  if (error || !data.session || !(await hasAdminAccess(data.user.id))) {
    return NextResponse.json({ error: "Identifiants invalides ou accès CMS non autorisé." }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(adminCookie, data.session.access_token, {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: data.session.expires_in,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(adminCookie);
  return response;
}
