import webpush from "web-push";
import { ensureSchema, getSql } from "./db";

let vapidConfigured = false;

function configureVapid(): boolean {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || "";
  const priv = process.env.VAPID_PRIVATE_KEY || "";
  const claim = process.env.VAPID_CLAIM_EMAIL || "mailto:ops@vegiwash.app";

  if (!pub || !priv) return false;
  if (!vapidConfigured) {
    const subject = claim.startsWith("mailto:") ? claim : `mailto:${claim}`;
    webpush.setVapidDetails(subject, pub, priv);
    vapidConfigured = true;
  }
  return true;
}

export function getPublicVapidKey(): string {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || "";
}

export async function sendPushToUser(
  userId: string,
  title: string,
  body: string,
  url = "/dashboard"
): Promise<number> {
  if (!configureVapid()) return 0;

  await ensureSchema();
  const sql = getSql();
  const subs = await sql`
    SELECT endpoint, keys
    FROM push_subscriptions
    WHERE user_id = ${userId}::uuid
    LIMIT 100
  `;

  let sent = 0;
  for (const s of subs) {
    try {
      const keys = typeof s.keys === "string" ? JSON.parse(s.keys) : s.keys;
      await webpush.sendNotification(
        { endpoint: String(s.endpoint), keys },
        JSON.stringify({ title, body, url })
      );
      sent += 1;
    } catch (err: unknown) {
      const statusCode =
        typeof err === "object" && err !== null && "statusCode" in err
          ? Number((err as { statusCode?: number }).statusCode)
          : 0;
      if (statusCode === 404 || statusCode === 410) {
        await sql`
          DELETE FROM push_subscriptions
          WHERE user_id = ${userId}::uuid AND endpoint = ${String(s.endpoint)}
        `;
      }
    }
  }
  return sent;
}

export async function notifyWithCooldown(
  userId: string,
  alertType: string,
  title: string,
  body: string,
  cooldownSec = 120
): Promise<boolean> {
  await ensureSchema();
  const sql = getSql();

  const existing = await sql`
    SELECT last_sent
    FROM notif_cooldowns
    WHERE user_id = ${userId}::uuid AND alert_type = ${alertType}
    LIMIT 1
  `;

  const now = Date.now();
  if (existing.length) {
    const lastMs = new Date(String(existing[0].last_sent)).getTime();
    if ((now - lastMs) / 1000 < cooldownSec) {
      return false;
    }
  }

  await sql`
    INSERT INTO notif_cooldowns (user_id, alert_type, last_sent)
    VALUES (${userId}::uuid, ${alertType}, NOW())
    ON CONFLICT (user_id, alert_type)
    DO UPDATE SET last_sent = NOW()
  `;

  const sent = await sendPushToUser(userId, title, body);
  return sent > 0;
}
