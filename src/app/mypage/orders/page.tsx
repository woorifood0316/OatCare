import Link from 'next/link';
import { Package } from 'lucide-react';
import { getCurrentUser } from '../../../lib/current-user';
import { listOrders } from '../../../lib/orders';
import { settleMyUnclearPayments } from '../../../lib/payment-settle';
import { ORDER_STATUS_LABEL } from '../../../lib/order-status';
import { PageHead } from '../../../components/mypage/ComingSoon';
import { StackedThumbs, orderTitle } from '../../../components/product/ProductThumbs';
import { listReviewables } from '../../../lib/reviews';
import { listMyReturns, RETURN_BADGE, type ReturnRequest } from '../../../lib/returns';
import { REVIEW_REWARD_PHOTO, REVIEW_REWARD_TEXT } from '../../../lib/catalog';

export const runtime = 'edge';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

export default async function OrdersPage() {
    const user = await getCurrentUser();
    await settleMyUnclearPayments(user.id); // a 결제 확인 중 order is settled now, not at the next hourly run
    const orders = await listOrders(user.id);
    const reviewable = await listReviewables(user.id).then((r) => r.length).catch(() => 0);
    const latest = new Map<string, ReturnRequest>(); // newest first, so the first one per order wins
    for (const r of await listMyReturns(user.id).catch(() => [])) if (r.status !== 'withdrawn' && !latest.has(r.orderId)) latest.set(r.orderId, r);

    return (
        <>
            <PageHead title="주문·배송" desc="주문 내역과 배송 현황을 확인해요." />
            {reviewable > 0 ? (
                <Link href="/mypage/reviews" className="my-card rv-banner">
                    <b>⭐ 리뷰를 기다리는 상품이 {reviewable}개 있어요</b>
                    <span>
                        리뷰 이벤트 참여 시 글 리뷰 {won(REVIEW_REWARD_TEXT)} · 사진 리뷰 {won(REVIEW_REWARD_PHOTO)} 쿠폰 →
                    </span>
                </Link>
            ) : null}
            {orders.length === 0 ? (
                <section className="my-card my-placeholder">
                    <Package size={24} />
                    <p>아직 주문 내역이 없어요</p>
                    <Link href="/#product-lineup" className="my-btn my-btn--primary">
                        제품 둘러보기
                    </Link>
                </section>
            ) : (
                <ul className="ord-list">
                    {orders.map((o) => (
                        <li key={o.id}>
                            <Link href={`/mypage/orders/${o.orderNo}${o.status === 'shipped' && o.trackingNo ? '#tracking' : ''}`} className={`my-card ord-card${o.status === 'shipped' ? ' ord-card--live' : ['delivered', 'canceled', 'failed'].includes(o.status) ? ' ord-card--muted' : ''}`}>
                                <div className="ord-card__top">
                                    <span className="ord-card__badges">
                                        <span className={`ord-status ord-status--${o.status}`}>{ORDER_STATUS_LABEL[o.status]}</span>
                                        {latest.get(o.id) ? (
                                            <span className={`rt-badge rt-badge--${latest.get(o.id)!.status}`}>
                                                {latest.get(o.id)!.type === 'refund' ? '반품' : '교환'} {RETURN_BADGE[latest.get(o.id)!.status]}
                                            </span>
                                        ) : null}
                                    </span>
                                    <span className="ord-card__date">
                                        {new Date(o.createdAt).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}
                                        {o.kind === 'subscription' ? ' · 정기구독' : ''}
                                    </span>
                                </div>
                                <div className="ord-card__item">
                                    <StackedThumbs lines={o.items} />
                                    <strong>{orderTitle(o.items)}</strong>
                                </div>
                                <div className="ord-card__bottom">
                                    <span>{o.orderNo}</span>
                                    <b>{won(o.amount)}</b>
                                </div>
                                {/* the whole card is the link; this only says where it goes */}
                                <span className={`ord-card__go${o.status === 'shipped' && o.trackingNo ? ' ord-card__go--pill' : ''}`}>{o.status === 'shipped' && o.trackingNo ? '배송 조회 →' : '주문 상세 →'}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
