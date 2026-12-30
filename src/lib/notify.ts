import { getSql } from './db';
import { PUSH_EVENTS } from './push';
import { runInBackground } from './background';
import { runNotifications } from './cron';

export type NotifyEvent =
    | 'order_paid'
    | 'order_canceled'
    | 'order_shipped'
    | 'subscription_started'
    | 'subscription_charged'
    | 'subscription_charge_failed'
    | 'subscription_paused'
    | 'subscription_canceled'
    | 'subscription_cancel_requested'
    | 'billing_upcoming'
    | 'return_requested'
    | 'return_approved'
    | 'return_rejected'
    | 'return_completed'
    | 'inquiry_pending'
    | 'inquiry_answered'
    | 'marketing_consent'
    /** shop-written event / benefit app notification (lib/promo-push.ts); push channel only */
    | 'promo_push';

/**
 * Queue a notification and send it right away, after the response (the database is awake anyway at that moment).
 * Rows that could not be sent stay queued for the hourly run (workers/billing-cron), so the scheduler does not
 * have to wake the database every few minutes. Senders (email / operator webhook, later KakaoTalk) pick rows up
 * from here, so adding a channel never touches the places that raise events. Never throws: a notification
 * problem must not break a payment.
 */
export async function enqueue(
    event: NotifyEvent,
    payload: Record<string, unknown>,
    opts: { userId?: string | null; customer?: boolean; admin?: boolean } = {},
): Promise<void> {
    const ids: string[] = [];
    try {
        const sql = getSql();
        const json = JSON.stringify(payload);
        const userId = opts.userId ?? null;
        if (opts.customer !== false && userId) {
            const email = await sql`insert into notifications (user_id, channel, event, payload) values (${userId}, 'email', ${event}, ${json}::jsonb) returning id`;
            ids.push(...email.map((r) => r.id as string));
            // the same notice as an app notification, when the member allowed it on any device
            if (PUSH_EVENTS.has(event)) {
                try {
                    const push = await sql`
                        insert into notifications (user_id, channel, event, payload)
                        select ${userId}, 'push', ${event}, ${json}::jsonb
                        where exists (select 1 from push_subscriptions where user_id = ${userId})
                        returning id
                    `;
                    ids.push(...push.map((r) => r.id as string));
                } catch (e) {
                    console.error('[notify] push enqueue failed', e); // never costs the email or the admin notice
                }
            }
        }
        if (opts.admin !== false) {
            const admin = await sql`insert into notifications (user_id, channel, event, payload) values (${userId}, 'admin', ${event}, ${json}::jsonb) returning id`;
            ids.push(...admin.map((r) => r.id as string));
        }
    } catch (e) {
        console.error('[notify] enqueue failed', e);
    }
    if (ids.length > 0) runInBackground(runNotifications(ids.length, ids));
}
