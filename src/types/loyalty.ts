export type LoyaltyClientStatus = "active" | "pending";

export interface LoyaltyClient {
  id: string;
  first_name: string;
  last_name: string;
  birth_date: string;
  phone: string | null;
  email: string | null;
  qr_token: string;
  stamps_count: number;
  gifts_count: number;
  status: LoyaltyClientStatus;
  last_birthday_sent_year: number | null;
  created_at: string;
  updated_at: string;
}

export interface LoyaltyStamp {
  id: string;
  client_id: string;
  type: "stamp" | "gift_redeemed";
  added_by: string | null;
  note: string | null;
  created_at: string;
  first_name?: string;
  last_name?: string;
}

export interface LoyaltySettings {
  id: string;
  stamps_required: number;
  birthday_message: string;
  auto_approve: boolean;
  updated_at: string;
}

export interface LoyaltyDashboardData {
  totalClients: number;
  pendingClients: number;
  totalStamps: number;
  totalGifts: number;
  todayBirthdays: LoyaltyClient[];
  recentClients: LoyaltyClient[];
  recentStamps: LoyaltyStamp[];
  settings: LoyaltySettings;
}
