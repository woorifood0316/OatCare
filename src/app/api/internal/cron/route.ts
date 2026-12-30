import { runBilling, runNotifications, runReminders } from '../../../../lib/cron';
import { runInquiryAnswers } from '../../../../lib/inquiries';
import { runReferralRewards } from '../../../../lib/referrals';
import { cleanupAccessLog } from '../../../../lib/access-log';
import { settleUnclearPayments } from '../../../../lib/payment-settle';

export const runtime = 'edge';

function authorized(request: Request): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret) return false;
    const given = request.headers.get('authorization') ?? '';
    const expected = `Bearer ${secret}`;
    if (given.length !== expected.length) return false;
    // constant-time compare
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
}

/**
 * Called by the scheduler Worker (see workers/billing-cron).
 *   ?job=billing  -> charge due subscriptions + send 2-day reminders (daily)
 *   ?job=notify   -> notifications that could not be sent at once, 결제 확인 중 payments (hourly)
 *   (no job)      -> everything
 */
export async function POST(request: Request) {
    if (!authorized(request)) return new Response('Unauthorized', { status: 401 });

    const job = new URL(request.url).searchParams.get('job');
    const out: Record<string, unknown> = {};
    if (!job || job === 'billing') {
        out.billing = await runBilling();
        out.reminders = await runReminders();
        out.referrals = await runReferralRewards(); // friend invitations whose first order is now confirmed
        out.accessLogCleaned = await cleanupAccessLog(); // admin access log older than 2 years
    }
    if (!job || job === 'notify' || job === 'billing') {
        out.payments = await settleUnclearPayments(); // payments whose result was unclear (결제 확인 중)
        out.inquiries = await runInquiryAnswers(); // product Q&A whose background answer didn't run
        out.notifications = await runNotifications();
    }
    return Response.json(out);
}
