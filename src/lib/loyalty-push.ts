import { sendNotification, WebPushError } from "web-push";
import { BRAND_NAME } from "@/lib/loyalty-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export function isPushEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    const host = url.hostname;
    return url.protocol === "https:" && !url.port && !url.username && !url.password
      && (host === "fcm.googleapis.com" || host === "updates.push.services.mozilla.com"
        || host === "web.push.apple.com" || host.endsWith(".push.apple.com")
        || host.endsWith(".notify.windows.com"));
  } catch {
    return false;
  }
}

export async function notifyLoyaltyClient(clientId: string, body: string) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return;

  const { data } = await getSupabaseAdmin().from("loyalty_push_subscriptions")
    .select("endpoint, keys_json").eq("client_id", clientId);

  await Promise.allSettled((data || []).map(async ({ endpoint, keys_json: keys }) => {
    if (!isPushEndpoint(endpoint) || !keys?.auth || !keys?.p256dh) return;
    try {
      await sendNotification({ endpoint, keys }, JSON.stringify({ title: BRAND_NAME, body }), {
        vapidDetails: { publicKey, privateKey, subject },
        timeout: 4000,
      });
    } catch (error) {
      if (error instanceof WebPushError && [404, 410].includes(error.statusCode)) {
        await getSupabaseAdmin().from("loyalty_push_subscriptions").delete().eq("endpoint", endpoint);
      }
    }
  }));
}
