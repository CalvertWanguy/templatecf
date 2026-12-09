import crypto from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { LoyaltySettings } from "@/types/loyalty";

export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME || "Nom Entreprise";

export const DEFAULT_LOYALTY_SETTINGS: LoyaltySettings = {
  id: "default",
  stamps_required: 10,
  birthday_message:
    "Joyeux anniversaire {prenom} ! Toute notre équipe vous souhaite une merveilleuse journée. Passez nous voir pour célébrer !",
  auto_approve: true,
  updated_at: new Date().toISOString(),
};

export async function getLoyaltySettings(): Promise<LoyaltySettings> {
  const { data } = await getSupabaseAdmin()
    .from("loyalty_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();

  if (data) return data as LoyaltySettings;

  const { data: inserted } = await getSupabaseAdmin()
    .from("loyalty_settings")
    .upsert(
      {
        id: "default",
        stamps_required: DEFAULT_LOYALTY_SETTINGS.stamps_required,
        birthday_message: DEFAULT_LOYALTY_SETTINGS.birthday_message,
        auto_approve: DEFAULT_LOYALTY_SETTINGS.auto_approve,
      },
      { onConflict: "id" },
    )
    .select("*")
    .single();

  return (inserted as LoyaltySettings) || DEFAULT_LOYALTY_SETTINGS;
}

export function generateQrToken(): string {
  return `CF-${crypto.randomBytes(16).toString("hex").toUpperCase()}`;
}

export function isBirthdayToday(birthDateStr?: string | Date | null): boolean {
  if (!birthDateStr) return false;
  const dateStr =
    typeof birthDateStr === "string"
      ? birthDateStr.slice(0, 10)
      : birthDateStr.toISOString().slice(0, 10);
  const parts = dateStr.split("-");
  if (parts.length !== 3) return false;
  const now = new Date();
  return now.getMonth() + 1 === Number(parts[1]) && now.getDate() === Number(parts[2]);
}

export function formatBirthdayMessage(template: string, firstName: string, lastName?: string): string {
  return template
    .replace(/\{prenom\}/gi, firstName.trim())
    .replace(/\{nom\}/gi, (lastName || "").trim());
}
