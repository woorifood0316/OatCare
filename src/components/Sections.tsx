'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from 'next-auth/react';
import { useCart } from './cart/CartProvider';
import { findSkuByName, getItem } from '../lib/catalog';
import { openBuy } from './purchase/BuySheet';
import { FlavorCoverflow } from './purchase/FlavorCoverflow';
import { ShipEta } from './ShipEta';
import { useAppInstall, offerText } from './app/useAppInstall';
import { openInstallSheet } from '../lib/app-install';
import { BookOpen, Leaf, Moon, ShoppingBag, Star, Zap, ShieldCheck, Flame, Scale, Clock, HeartPulse, CheckCircle2, X, User, ExternalLink, ArrowRight, Menu } from 'lucide-react';
import { BundleItem, ProductItem } from '../types';

export interface ProductDetailItem {
    flavor: string;
    icon: string;
    badge?: string;
    tag: string;
    img: string;
    price: number;
    listPrice: number;
    ingredient: string;
    calories: string;
    accentColor: string;
    desc: string;
    tasteNote: string;
    mood: string;
    shakeColor: string;
}
import { getAssetUrl } from '../utils/assets';
import { ScrollReveal } from './ScrollReveal';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { SwipeDots, useSwipeIndex } from './ui/SwipeRow';

/** Short set names for the phone tabs above the swipeable set cards. */
const BUNDLE_TAB: Record<number, string> = { 10: '맛보기 10개', 20: '한달 20개', 30: '대용량 30개' };
const BEST_BUNDLE_COUNT = 20;

export interface NavProps {
    onOpenDrawer?: (tab?: 'single' | 'bundle') => void;
}

export const Nav: React.FC<NavProps> = ({ onOpenDrawer }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const app = useAppInstall();
    const { status } = useSession();
    const isLoggedIn = status === 'authenticated';
    const { count: cartCount, hydrated: cartReady } = useCart();

    useBodyScrollLock(isMobileMenuOpen);

    const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
        e.preventDefault();
        const wasOpen = isMobileMenuOpen;
        setIsMobileMenuOpen(false);
        const scrollToTarget = () => {
            const element = document.getElementById(targetId);
            if (!element) return;
            const headerOffset = 75;
            const offsetPosition = element.getBoundingClientRect().top + window.pageYOffset - headerOffset;
            window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
        };
        // While the mobile menu is open the page is scroll-locked (body fixed); closing it restores the old
        // scroll position, which would cancel an immediate scroll. Wait for the unlock, then scroll.
        if (wasOpen) setTimeout(scrollToTarget, 80);
        else scrollToTarget();
    };

    return (
        <header className="oc-nav">
            <div className="oc-nav__inner">
                <a
                    href="#hero"
                    className="oc-nav__brand"
                    onClick={(e) => handleNavClick(e, 'hero')}
                >
                    <img src={getAssetUrl('/assets/oatcare-logo.png')} alt="참오트케어 로고" className="oc-nav__logo-img" />
                    <span>참오트케어</span>
                </a>

                <nav className="oc-nav__links">
                    <a className="oc-nav__link" href="#why-oatcare" onClick={(e) => handleNavClick(e, 'why-oatcare')}>
                        참오트케어 소개
                    </a>
                    <a className="oc-nav__link" href="#daily-cham" onClick={(e) => handleNavClick(e, 'daily-cham')}>
                        하루의 참
                    </a>
                    <a className="oc-nav__link" href="#reviews" onClick={(e) => handleNavClick(e, 'reviews')}>
                        고객 후기
                    </a>
                    <a className="oc-nav__link" href="#bundles" onClick={(e) => handleNavClick(e, 'bundles')}>
                        세트 구성
                    </a>
                    <a className="oc-nav__link" href="#product-lineup" onClick={(e) => handleNavClick(e, 'product-lineup')}>
                        맛 둘러보기
                    </a>
                </nav>

                <div className="oc-nav__right-actions">
                    <a className="oc-nav__cart" href="/cart" aria-label={`장바구니${cartReady && cartCount > 0 ? ` ${cartCount}개` : ''}`}>
                        <ShoppingBag size={18} />
                        {cartReady && cartCount > 0 ? <span className="oc-nav__cart-badge">{cartCount}</span> : null}
                    </a>
                    {status !== 'loading' && (
                        <a className="oc-nav__auth" href={isLoggedIn ? '/mypage' : '/login'} aria-label={isLoggedIn ? '마이페이지' : '로그인'}>
                            <User size={15} />
                            <span>{isLoggedIn ? '마이페이지' : '로그인'}</span>
                        </a>
                    )}
                    <button
                        className="oc-cta-fill oc-nav__cta-mobile"
                        onClick={(e) => {
                            e.preventDefault();
                            onOpenDrawer?.('bundle');
                        }}
                    >
                        <ShoppingBag size={15} />
                        <span>지금 구매하기</span>
                    </button>

                    <button
                        className="oc-nav__hamburger"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        aria-label="모바일 메뉴"
                    >
                        {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu Overlay Portal: Rendered directly to document.body */}
            {isMobileMenuOpen && typeof window !== 'undefined' && createPortal(
                <div className="oc-mobile-menu-overlay" onClick={() => setIsMobileMenuOpen(false)}>
                    <div className="oc-mobile-menu-content" onClick={(e) => e.stopPropagation()}>
                        <div className="oc-mobile-menu-header">
                            <span className="oc-mobile-menu-title">참오트케어 메뉴</span>
                            <button className="oc-mobile-menu-close" onClick={() => setIsMobileMenuOpen(false)}>
                                <X size={24} />
                            </button>
                        </div>
                        <nav className="oc-mobile-menu-nav">
                            {app.hidden ? null : (
                                <button
                                    type="button"
                                    className="oc-mobile-menu-link oc-mobile-menu-link--app"
                                    onClick={() => {
                                        setIsMobileMenuOpen(false);
                                        openInstallSheet();
                                    }}
                                >
                                    <span>
                                        📲 앱 설치 <small>{offerText(app.info).short}</small>
                                    </span>
                                    <ArrowRight size={18} />
                                </button>
                            )}
                            <a className="oc-mobile-menu-link" href="#why-oatcare" onClick={(e) => handleNavClick(e, 'why-oatcare')}>
                                <span>참오트케어 소개</span>
                                <ArrowRight size={18} />
                            </a>
                            <a className="oc-mobile-menu-link" href="#daily-cham" onClick={(e) => handleNavClick(e, 'daily-cham')}>
                                <span>하루의 참</span>
                                <ArrowRight size={18} />
                            </a>
                            <a className="oc-mobile-menu-link" href="#reviews" onClick={(e) => handleNavClick(e, 'reviews')}>
                                <span>고객 후기</span>
                                <ArrowRight size={18} />
                            </a>
                            <a className="oc-mobile-menu-link" href="#bundles" onClick={(e) => handleNavClick(e, 'bundles')}>
                                <span>세트 구성</span>
                                <ArrowRight size={18} />
                            </a>
                            <a className="oc-mobile-menu-link" href="#product-lineup" onClick={(e) => handleNavClick(e, 'product-lineup')}>
                                <span>맛 둘러보기</span>
                                <ArrowRight size={18} />
                            </a>
                            <a className="oc-mobile-menu-link" href="#content" onClick={(e) => handleNavClick(e, 'content')}>
                                <span>참 이야기</span>
                                <ArrowRight size={18} />
                            </a>
                            <a className="oc-mobile-menu-link" href="/cart">
                                <span>장바구니{cartReady && cartCount > 0 ? ` (${cartCount})` : ''}</span>
                                <ArrowRight size={18} />
                            </a>
                            <a className="oc-mobile-menu-link" href={isLoggedIn ? '/mypage' : '/login'}>
                                <span>{isLoggedIn ? '마이페이지' : '로그인 · 가입하기'}</span>
                                <ArrowRight size={18} />
                            </a>
                        </nav>
                    </div>
                </div>,
                document.body
            )}
        </header>
    );
};

// ❶ Bold Statement — Apple Style Minimal Messaging & Impact Metrics
export const BoldStatement: React.FC = () => {
    const sectionRef = React.useRef<HTMLElement>(null);
    const [isVisible, setIsVisible] = React.useState(false);
    const [hasRevealed, setHasRevealed] = React.useState(false);
    const [countSec, setCountSec] = React.useState(0);
    const [countKcal, setCountKcal] = React.useState(0);
    const [countRating, setCountRating] = React.useState(0.0);

    React.useEffect(() => {
        let animFrameId: number;
        let timeoutId: any;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    setHasRevealed(true); // Permanent text reveal ONCE

                    // Wait 400ms then start count-up over 2.2s
                    timeoutId = setTimeout(() => {
                        const duration = 2200; // ms
                        const startTime = performance.now();

                        const animateCounts = (currentTime: number) => {
                            const elapsed = currentTime - startTime;
                            const progress = Math.min(elapsed / duration, 1);
                            const easeProgress = 1 - Math.pow(1 - progress, 3);

                            setCountSec(Math.floor(easeProgress * 30));
                            setCountKcal(Math.floor(easeProgress * 195));
                            setCountRating(Number((easeProgress * 4.9).toFixed(1)));

                            if (progress < 1) {
                                animFrameId = requestAnimationFrame(animateCounts);
                            } else {
                                setCountSec(30);
                                setCountKcal(195);
                                setCountRating(4.9);
                            }
                        };

                        cancelAnimationFrame(animFrameId);
                        animFrameId = requestAnimationFrame(animateCounts);
                    }, 400);
                } else {
                    setIsVisible(false);
                    clearTimeout(timeoutId);
                    cancelAnimationFrame(animFrameId);
                    setCountSec(0);
                    setCountKcal(0);
                    setCountRating(0.0);
                }
            },
            { threshold: 0.3 }
        );

        if (sectionRef.current) {
            observer.observe(sectionRef.current);
        }

        return () => {
            clearTimeout(timeoutId);
            cancelAnimationFrame(animFrameId);
            observer.disconnect();
        };
    }, []);

    return (
        <section
            ref={sectionRef}
            className={`oc-section oc-bold-apple-section ${hasRevealed ? 'has-revealed' : ''} ${isVisible ? 'is-visible' : ''}`}
            id="why-oatcare"
        >
            <div className="oc-apple-wrapper">
                <span className="oc-apple-eyebrow">WHY CHAMOATCARE</span>

                <h2 className="oc-apple-headline">
                    <span className="oc-apple-headline-line line-1">배고픔, 더 이상 참지 마세요.</span>
                    <span className="oc-apple-headline-line line-2 oc-apple-gradient">물 하나로 <span className="oc-highlight-maroon">30초 완성.</span></span>
                </h2>

                <p className="oc-apple-subhead">
                    <span className="oc-highlight-gold">약 195 kcal</span>의 부담 없는 가벼움. <span className="oc-highlight-maroon">9가지 곡물</span>의 깊은 포만감.
                </p>

                <div className="oc-apple-metrics">
                    <div className="oc-apple-metric">
                        <span className="oc-apple-metric__val">
                            <small>약 </small>{countSec}<small>초</small>
                        </span>
                        <span className="oc-apple-metric__lbl">흔들어 30초</span>
                    </div>
                    <div className="oc-apple-metric__divider" />
                    <div className="oc-apple-metric">
                        <span className="oc-apple-metric__val">
                            <small>평균 </small>{countKcal}<small>kcal</small>
                        </span>
                        <span className="oc-apple-metric__lbl">부담 없는 가벼움</span>
                    </div>
                    <div className="oc-apple-metric__divider" />
                    <div className="oc-apple-metric">
                        <span className="oc-apple-metric__val">
                            <small>리뷰 </small>{countRating.toFixed(1)}<small>★</small>
                        </span>
                        <span className="oc-apple-metric__lbl">12만+ 봉지 검증</span>
                    </div>
                </div>
            </div>
        </section>
    );
};

// ❷-1 하루의 참: one card per moment of the day, each opening the flavour that suits it.
const DAILY_MOMENTS: { time: string; label: string; title: string; flavor: string; point: string }[] = [
    { time: '07:30', label: '아침', title: '빈속으로 나가지 말고, 참', flavor: '그레인', point: '귀리 16% + 곡물 9종' },
    { time: '16:00', label: '오후 4시', title: '당 떨어질 땐, 과자 대신 참', flavor: '초코', point: '리얼 코코아 · 단백질 13g' },
    { time: '19:30', label: '운동 후', title: '운동 끝, 단백질 채우는 참', flavor: '단백질', point: '단백질 17g' },
    { time: '21:00', label: '야근 중', title: '편의점 들르기 전에, 참', flavor: '고구마', point: '국산 고구마 · 고구마라떼 맛' },
    { time: '23:30', label: '잠들기 전', title: '야식 당길 땐, 고소하게 참', flavor: '서리태', point: '국산 서리태 12% · 검은콩 두유 맛' },
];

export const DailyCham: React.FC<ProductOptionProps> = ({ onSelectProduct }) => {
    const gridRef = React.useRef<HTMLDivElement>(null);
    const [index, scrollTo] = useSwipeIndex(gridRef);
    return (
        <section className="oc-section" id="daily-cham">
            <div className="oc-section-header">
                <ScrollReveal>
                    <span className="oc-eyebrow">Any Time, Cham</span>
                    <h2>
                        <span className="oc-chunk">아침이든 밤이든,</span> <span className="oc-chunk"><span className="oc-highlight-maroon">출출할 땐 참</span></span>
                    </h2>
                </ScrollReveal>
                <ScrollReveal delay={0.15}>
                    <p className="oc-section-subhead">
                        <span className="oc-chunk">배고픔을 억지로 참지 마세요.</span> <span className="oc-chunk">그때그때 어울리는 맛으로,</span> <span className="oc-chunk"><span className="oc-highlight-gold">죄책감 없이 든든하게.</span></span>
                    </p>
                </ScrollReveal>
            </div>

            <div className="oc-daily-grid oc-swipe" ref={gridRef}>
                {DAILY_MOMENTS.map((m) => {
                    const p = RICH_PRODUCTS.find((x) => x.flavor === m.flavor);
                    if (!p) return null;
                    const open = () => onSelectProduct?.(p);
                    return (
                        <article key={m.time} className="oc-daily-card" onClick={open}>
                            <div className="oc-daily-card__when">
                                <strong>{m.time}</strong>
                                <span>{m.label}</span>
                            </div>
                            <h3>{m.title}</h3>
                            <img src={p.img} alt={`참오트케어 ${p.flavor}`} loading="lazy" draggable={false} />
                            <p className="oc-daily-card__flavor">
                                참오트케어 {p.flavor} <small>· {p.calories}</small>
                            </p>
                            <p className="oc-daily-card__point">{m.point}</p>
                            <button
                                type="button"
                                className="oc-daily-card__go"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    open();
                                }}
                            >
                                {p.flavor} 맛 보기 <ArrowRight size={15} />
                            </button>
                        </article>
                    );
                })}
            </div>
            <SwipeDots count={DAILY_MOMENTS.length} index={index} onSelect={scrollTo} label="하루의 참 넘기기" />
        </section>
    );
};

// ❷ 3 Pillars — 건강식 · 간편식 · 다이어트식
export const Pillars: React.FC = () => {
    const pillars = [
        {
            num: '01',
            tag: '건강식',
            title: '9가지 곡물의 완벽 영양 밸런스',
            desc: '귀리(Oat) 중심의 백태, 서리태, 찰현미 등 9가지 곡물이 빚어낸 균형 잡힌 식이섬유와 가벼운 단백질.',
            icon: ShieldCheck,
            highlight: '식이섬유 8g · 당류 7g (그레인 1포)',
        },
        {
            num: '02',
            tag: '간편식',
            title: '뜯고 붓고 저으면 30초 완벽 한 끼',
            desc: '이지컷 뜯어 물이나 우유 180ml 붓고 30초만 저으면 끝. 설거지 걱정 없는 가방 속 50g 파우치.',
            icon: Clock,
            highlight: '물 / 우유 OK · 설거지 Zero',
        },
        {
            num: '03',
            tag: '다이어트식',
            title: '180~210 kcal의 부담 없는 가벼움',
            desc: '일반 식사의 1/3 칼로리로 죄책감 없는 든든함. 포만감은 오래 지속되고 몸은 가볍게 유지됩니다.',
            icon: Scale,
            highlight: '일반 식사의 1/3 칼로리',
        },
    ];

    return (
        <div className="oc-band oc-band--tan">
            <section className="oc-section" id="pillars">
                <div className="oc-section-header">
                    <h2>건강식 · 간편식 · 다이어트식<br /><span className="oc-highlight-maroon">참오트케어</span>로 한 번에 해결하세요</h2>
                </div>

                <div className="oc-pillars-grid">
                    {pillars.map((item) => {
                        const IconComponent = item.icon;
                        return (
                            <div key={item.num} className="oc-pillar-card">
                                <div className="oc-pillar-card__header">
                                    <span className="oc-pillar-card__num">{item.num}</span>
                                    <span className="oc-pillar-card__tag">{item.tag}</span>
                                </div>

                                <h3>{item.title}</h3>
                                <p>{item.desc}</p>

                                <div className="oc-pillar-card__footer">
                                    <IconComponent size={16} />
                                    <span>{item.highlight}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
};

// ❸ Quick Reviews — Real customer quotes
const REVIEWS = [
    {
        text: '출근길 지하철에서 물 부어 마시는데 진짜 고소해요. 공복감이 싹 사라졌어요.',
        name: '김*진',
        desc: '32세 직장인 · 3개월째 재구매',
        rating: 5,
        flavor: '🌾 그레인 구매',
        badge: '실제 구매자',
    },
    {
        text: '야근 중 라면 대신 이거 먹으니까 다음 날 안 부어요. 죄책감 없이 먹을 수 있어서 최고.',
        name: '이*현',
        desc: '28세 운동 마니아 · 5회 재구매',
        rating: 5,
        flavor: '💪 단백질 구매',
        badge: 'VIP 회원',
    },
    {
        text: '아이들한테 주기 좋아요. 화학 첨가물 없어서 안심이고, 고구마맛 고소해서 잘 먹어요.',
        name: '박*혜',
        desc: '39세 학부모 · 4회 재구매',
        rating: 5,
        flavor: '🍠 고구마 구매',
        badge: '실제 구매자',
    },
    {
        text: '아침 마다 5분씩 더 잘 수 있게 됐어요. 텀블러 안 씻어도 되니 삶의 질 상승!',
        name: '최*우',
        desc: '31세 개발자 · 2개월째 구독',
        rating: 5,
        flavor: '🍫 초코 구매',
        badge: '정기 구독자',
    },
    {
        text: '다이어트할 때 가장 힘든 게 고소한 맛인데, 서리태 맛은 고소함 끝판왕입니다.',
        name: '정*아',
        desc: '26세 대학원생 · 3회 재구매',
        rating: 5,
        flavor: '🖤 서리태 구매',
        badge: '실제 구매자',
    },
];

// ❸ Real Reviews — Infinite Marquee Live Ticker (Option 2)
export const QuickReviews: React.FC = () => {
    const marqueeList = [...REVIEWS, ...REVIEWS, ...REVIEWS];
    return (
        <section className="oc-section oc-reviews-marquee-section" id="reviews">
            <div className="oc-section-header">
                <ScrollReveal>
                    <h2 className="oc-h2-keep">5,400명+이 입을 모아<br /><span className="oc-highlight-maroon">재구매하는 이유</span></h2>
                </ScrollReveal>
                <ScrollReveal delay={0.15}>
                    <p className="oc-section-subhead">
                        <span className="oc-chunk">12만+ 봉지로 검증된 참오트케어</span> <span className="oc-chunk">실제 구매자들의 생생한 리뷰입니다.</span>
                    </p>
                </ScrollReveal>
            </div>

            <ScrollReveal delay={0.3} className="oc-marquee-container">
                <div className="oc-marquee-track">
                    {marqueeList.map((r, idx) => (
                        // The list is repeated for the endless scroll: only the first copy is read by screen readers.
                        <div key={`${r.name}-${idx}`} className="oc-marquee-card" aria-hidden={idx >= REVIEWS.length ? true : undefined}>
                            <div className="oc-marquee-card-top">
                                <span className="oc-review-flavor-chip">{r.flavor}</span>
                                <div className="oc-review-glass-stars">
                                    {[...Array(r.rating)].map((_, i) => (
                                        <Star key={i} size={13} fill="#C9963C" color="#C9963C" />
                                    ))}
                                </div>
                            </div>
                            <p className="oc-marquee-text">"{r.text}"</p>
                            <div className="oc-marquee-author">
                                <strong>{r.name}</strong>
                                <span>{r.desc}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </ScrollReveal>
        </section>
    );
};

export interface ProductItemDetailed extends ProductItem {
    icon: string;
    badge?: string;
    ingredient: string;
    calories: string;
    accentColor: string;
    desc: string;
    tasteNote: string;
    mood: string;
    moodDesc: string;
    shakeColor: string;
}

export const RICH_PRODUCTS: ProductItemDetailed[] = [
    {
        flavor: '그레인',
        icon: '🌾',
        tag: '고소한 오곡라떼 맛 · 식사대용 1위',
        img: '/assets/product-grain.png',
        price: 1200,
        listPrice: 1250,
        lead: true,
        badge: 'BEST 인기 1위',
        ingredient: '귀리 16% + 곡물 9종 황금 블렌딩',
        calories: '203 kcal',
        accentColor: '#C9963C',
        desc: '각종 통곡물이 듬뿍 들어가 고소한 오곡라떼의 풍미! 호불호 없이 온 가족이 가장 좋아하는 시그니처 1위 맛.',
        tasteNote: '카페 오곡라떼처럼 진하고 부드러운 고소함',
        mood: '🌾 고소하고 든든한 아침이 필요할 때',
        moodDesc: '9가지 곡물 블렌딩으로 속 편하게 채우는 참오트케어 베스트셀러',
        shakeColor: '#D97706',
    },
    {
        flavor: '고구마',
        icon: '🍠',
        tag: '카페 고구마라떼 맛 · 아이 선호 1위',
        img: '/assets/product-goguma.png',
        price: 1200,
        listPrice: 1250,
        badge: '아이 선호 1위',
        ingredient: '국산 달콤한 고구마 15%',
        calories: '186 kcal',
        accentColor: '#D97706',
        desc: '카페에서 판매하는 진한 고구마라떼 맛을 그대로 구현! 화학 첨가물 없이 고구마 본연의 자연스러운 달콤함.',
        tasteNote: '카페에서 마시던 달콤한 고구마라떼 그 맛',
        mood: '🍯 부드러운 달콤함이 생각날 때',
        moodDesc: '아이 간식으로도 딱 좋은 100% 해남 고구마 라떼 풍미',
        shakeColor: '#F59E0B',
    },
    {
        flavor: '단백질',
        icon: '💪',
        tag: '단백질 17g 폭탄 · 달걀 3개분',
        img: '/assets/product-protein.png',
        price: 1200,
        listPrice: 1250,
        badge: '단백질 17g 함유',
        ingredient: 'WPC 식물성/동물성 황금 비율',
        calories: '213 kcal',
        accentColor: '#7A2331',
        desc: '단백질 17g(달걀 3개분) 함유! 비린맛 전혀 없이 간편하고 맛있게 단백질을 보충하는 고단백 쉐이크.',
        tasteNote: '비린맛 전혀 없는 깔끔하고 묵직한 곡물 쉐이크',
        mood: '🏋️ 운동 후 고단백 필요할 때',
        moodDesc: '달걀 3개분 단백질 17g으로 근육과 포만감을 동시에',
        shakeColor: '#B91C1C',
    },
    {
        flavor: '서리태',
        icon: '🖤',
        tag: '검은콩 두유 맛 · 국산 서리태 100%',
        img: '/assets/product-seoritae.png',
        price: 1200,
        listPrice: 1250,
        badge: '농가 직송 서리태',
        ingredient: '국산 검은콩 서리태 12%',
        calories: '198 kcal',
        accentColor: '#3F3F46',
        desc: '우유에 타 먹으면 달콤하고 고소한 검은콩 두유 맛이 일품! 속 더부룩함 없이 부드럽게 감싸주는 블랙푸드.',
        tasteNote: '진하고 달콤고소한 프리미엄 검은콩 두유 맛',
        mood: '☕ 깊은 고소함과 힐링',
        moodDesc: '국산 검은콩 100%의 진하고 안심할 수 있는 건강한 영양',
        shakeColor: '#4B5563',
    },
    {
        flavor: '초코',
        icon: '🍫',
        tag: '진짜 초코라떼 맛 · 단백질 13g',
        img: '/assets/product-choco.png',
        price: 1200,
        listPrice: 1250,
        badge: '단백질 13g + 길티프리',
        ingredient: '네덜란드산 프리미엄 코코아 6.9%',
        calories: '199 kcal',
        accentColor: '#78350F',
        desc: '인공 초코 향이 아닌 진짜 초코 맛에 단백질 13g 함유! 야근이나 다이어트 중 죄책감 없이 즐기는 당 충전.',
        tasteNote: '진한 초코 우유처럼 달콤하지만 199kcal의 가벼움',
        mood: '🍫 스트레스 당 충전 디저트',
        moodDesc: '리얼 코코아로 당 충전하지만 199kcal의 가벼운 디저트 대용',
        shakeColor: '#92400E',
    },
];

interface ProductOptionProps {
    onSelectProduct?: (product: ProductItemDetailed) => void;
}

export const StampBadge: React.FC<{ text: string; color?: string }> = ({ text, color = '#7A2331' }) => {
    const isBest = text.includes('BEST') || text.includes('1위');

    if (isBest) {
        return (
            <div className="oc-stamp oc-stamp--best" style={{ '--stamp-color': color } as React.CSSProperties}>
                <div className="oc-stamp__ring">
                    <div className="oc-stamp__inner">
                        <span className="oc-stamp__star">★ BEST ★</span>
                        <span className="oc-stamp__rank">1위</span>
                        <span className="oc-stamp__label">인기 No.1</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="oc-stamp oc-stamp--badge" style={{ '--stamp-color': color } as React.CSSProperties}>
            <div className="oc-stamp__inner">
                <span className="oc-stamp__icon">★</span>
                <span className="oc-stamp__text">{text}</span>
            </div>
        </div>
    );
};

// ❹ 5-Flavor Product Showcase: looping 3D coverflow
export const ProductGrid: React.FC<ProductOptionProps> = ({ onSelectProduct }) => {
    return (
        <section className="oc-section" id="product-lineup">
            <div className="oc-section-header">
                <ScrollReveal>
                    <h2><span className="oc-chunk">다섯 가지 맛,</span> <span className="oc-chunk"><span className="oc-highlight-maroon">질리지 않는 참</span></span></h2>
                </ScrollReveal>
                <ScrollReveal delay={0.15}>
                    <p className="oc-section-subhead">
                        <span className="oc-chunk">그때그때 당기는 맛으로 골라 드세요.</span> <span className="oc-chunk"><span className="oc-highlight-maroon">참오트케어 5종 라인업</span>입니다.</span>
                    </p>
                </ScrollReveal>
            </div>

            {/* 5 flavours as a looping 3D coverflow: the centred card is the one being chosen */}
            <ScrollReveal delay={0.3}>
                <FlavorCoverflow products={RICH_PRODUCTS} onDetail={(p) => onSelectProduct?.(p)} />
            </ScrollReveal>
        </section>
    );
};

const NUTRITION_STATS = [
    { flavor: '그레인', kcal: 203, stat: '귀리 16% · 곡물 9종 블렌딩' },
    { flavor: '고구마', kcal: 186, stat: '국산 달콤한 고구마 15%' },
    { flavor: '단백질', kcal: 213, stat: '단백질 17g (달걀 3개분)' },
    { flavor: '서리태', kcal: 198, stat: '국산 검은콩 서리태 12%' },
    { flavor: '초코', kcal: 199, stat: '리얼 코코아분말 6.9%' },
];

export const Nutrition: React.FC = () => {
    return (
        <section className="oc-section" id="nutrition">
            <div className="oc-section-header">
                <h2><span className="oc-chunk">약 195 kcal로 채우는</span> <span className="oc-chunk"><span className="oc-highlight-maroon">4시간의 속 편한 포만감</span></span></h2>
                <p className="oc-section-subhead">
                    <span className="oc-chunk">귀리(Oat) 속 핵심 수용성 식이섬유 <span className="oc-highlight-gold">'베타글루칸'</span>과</span> <span className="oc-chunk">9가지 곡물 레시피로</span> <span className="oc-chunk">장시간 공복감을 싹 없애줍니다.</span>
                </p>
            </div>

            <div className="oc-nutrition-dashboard">
                {/* Highlight Stats Bar */}
                <div className="oc-nutrition-hero-stats">
                    <div className="oc-nutrition-stat-box">
                        <Flame className="stat-icon" size={24} />
                        <span className="stat-num">4<small>시간</small></span>
                        <span className="stat-label">든든한 포만감 (귀리 베타글루칸)</span>
                    </div>
                    <div className="oc-nutrition-stat-box">
                        <Leaf className="stat-icon" size={24} />
                        <span className="stat-num">4.2 <small>g</small></span>
                        <span className="stat-label">풍부한 식이섬유 (사과 2개분)</span>
                    </div>
                    <div className="oc-nutrition-stat-box">
                        <ShieldCheck className="stat-icon" size={24} />
                        <span className="stat-num">7.8 <small>g+</small></span>
                        <span className="stat-label">고품질 단백질 (달걀 1.2~3개분)</span>
                    </div>
                </div>

                {/* Flavor Breakdown Grid */}
                <div className="oc-nutrition-grid">
                    {NUTRITION_STATS.map((n) => (
                        <div key={n.flavor} className="oc-nutrition-item">
                            <div className="oc-nutrition-item__head">
                                <strong>참오트케어 {n.flavor}</strong>
                                <span className="oc-num-badge">{n.kcal} kcal</span>
                            </div>
                            <p className="oc-nutrition-item__sub">{n.stat}</p>
                        </div>
                    ))}
                </div>

                {/* Meal Comparison Bar */}
                <div className="oc-nutrition-comparison">
                    <h3>아침 식사별 포만감 & 칼로리 비교</h3>
                    <div className="oc-comparison-bars">
                        <div className="oc-comparison-bar-item">
                            <div className="bar-info">
                                <span>참오트케어 (50g)</span>
                                <strong>195 kcal</strong>
                            </div>
                            <div className="bar-track">
                                <div className="bar-fill bar-fill--oatcare" style={{ width: '40%' }} />
                            </div>
                            <span className="bar-tag">4시간 든든함 & 속 편함 (추천)</span>
                        </div>

                        <div className="oc-comparison-bar-item">
                            <div className="bar-info">
                                <span>삼각김밥 1개</span>
                                <strong>230 kcal</strong>
                            </div>
                            <div className="bar-track">
                                <div className="bar-fill" style={{ width: '48%' }} />
                            </div>
                            <span className="bar-tag">1~2시간 후 급격한 공복감</span>
                        </div>

                        <div className="oc-comparison-bar-item">
                            <div className="bar-info">
                                <span>베이커리 샌드위치</span>
                                <strong>480 kcal</strong>
                            </div>
                            <div className="bar-track">
                                <div className="bar-fill" style={{ width: '100%' }} />
                            </div>
                            <span className="bar-tag">높은 칼로리 & 더부룩함</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

// ❺ NEW Section: Family Brand Story
export const FamilyStory: React.FC = () => {
    const familyMoments = [
        {
            role: '👨‍💼 바쁜 출근길 남편',
            quote: (
                <>
                    "지하철에서 물 부어 30초 만에 마시는데 진짜 고소해요. <span className="oc-highlight-text">점심시간까지 공복감이 싹 사라졌어요.</span>"
                </>
            ),
            tag: '참오트케어 그레인 / 단백질 추천',
            icon: '👔',
        },
        {
            role: '👩‍👧 육아에 지친 엄마',
            quote: (
                <>
                    "아이 챙기느라 정작 내 아침은 매번 놓쳤는데, <span className="oc-highlight-text">죄책감 없이 가볍고 든든하게</span> 챙겨 먹어요."
                </>
            ),
            tag: '참오트케어 고구마 / 초코 추천',
            icon: '🏡',
        },
        {
            role: '🎒 등교하는 자녀',
            quote: (
                <>
                    "아침에 밥 안 먹는 아이인데, 서리태 맛 우유에 타주면 <span className="oc-highlight-text">검은콩 두유 같아서 싹 비우고</span> 등교해요."
                </>
            ),
            tag: '참오트케어 서리태 / 고구마 추천',
            icon: '🎒',
        },
        {
            role: '👵 연로하신 부모님',
            quote: (
                <>
                    "아침마다 속이 더부룩해서 식사 못 하시던 부모님이 <span className="oc-highlight-text">속 편하다고 매일 아침 찾으십니다.</span>"
                </>
            ),
            tag: '참오트케어 서리태 / 그레인 추천',
            icon: '❤️',
        },
    ];
    const familyRef = React.useRef<HTMLDivElement>(null);
    const [familyIndex, scrollFamily] = useSwipeIndex(familyRef);

    return (
        <section className="oc-section" id="family-story">
            <div className="oc-section-header">
                <ScrollReveal>
                    <h2>
                        <span className="oc-chunk">나와 내가 사랑하는</span> <span className="oc-chunk">사람들이 언제든</span> <span className="oc-chunk"><span className="oc-highlight-maroon">안심하고 먹는 정직함</span></span>
                    </h2>
                </ScrollReveal>
                <ScrollReveal delay={0.15}>
                    <p className="oc-section-subhead">
                        <span className="oc-chunk">간편함 그 이상의 가치.</span> <span className="oc-chunk"><span className="oc-highlight-gold">정직한 귀리 영양</span>으로</span> <span className="oc-chunk">소중한 사람들의 하루를 든든하게 채우세요.</span>
                    </p>
                </ScrollReveal>
            </div>

            <div className="oc-family-grid oc-swipe" ref={familyRef}>
                {familyMoments.map((item, index) => (
                    <ScrollReveal key={index} delay={0.3 + index * 0.12}>
                        <div className="oc-family-card">
                            <div className="oc-family-card-head">
                                <span className="family-icon">{item.icon}</span>
                                <h4>{item.role}</h4>
                            </div>
                            <p className="oc-family-quote">{item.quote}</p>
                            <span className="oc-family-tag">{item.tag}</span>
                        </div>
                    </ScrollReveal>
                ))}
            </div>
            <SwipeDots count={familyMoments.length} index={familyIndex} onSelect={scrollFamily} label="브랜드 이야기 넘기기" />
        </section>
    );
};

export interface BundlesProps {
    onSelectProduct?: (product: ProductDetailItem) => void;
}

export const BUNDLES: (ProductDetailItem & {
    count: number;
    highlight?: boolean;
    unitPrice: number;
    optionNotice: string;
})[] = [
        {
            flavor: '5종 맛보기 10개입 세트',
            icon: '🎁',
            badge: '맛보기 강추 (개당 1,120원)',
            tag: '5가지 맛 각 2개입 · 총 10개 구성',
            img: '/assets/bundle-all-1.jpg',
            price: 11200,
            listPrice: 12500,
            unitPrice: 1120,
            count: 10,
            ingredient: '그레인(2), 고구마(2), 단백질(2), 서리태(2), 초코(2) 각 2개씩 총 10포',
            calories: '평균 195 kcal / 1포',
            accentColor: '#C9963C',
            desc: '참오트케어 5가지 맛을 각 2개씩 총 10개 구성! 개당 1,120원(정가 1,250원 대비 할인)의 알뜰한 가격으로 온 가족 취향을 먼저 탐색해 보세요.',
            tasteNote: '5가지 전 맛을 부담 없이 경험해보는 베스트 입문용 세트',
            mood: '🎁 5가지 맛 골고루 체험',
            shakeColor: '#D97706',
            optionNotice: '5가지 맛 각 2개씩 균등 10개 배송',
        },
        {
            flavor: '든든 20개입 한달 박스',
            icon: '📦',
            badge: 'BEST 인기 1위 (개당 935원)',
            tag: '원하는 맛 5개 단위 선택 · 무료 배송',
            img: '/assets/bundle-all-2.jpg',
            price: 18700,
            listPrice: 25000,
            unitPrice: 935,
            count: 20,
            highlight: true,
            ingredient: '5가지 골고루(맛마다 4개) 또는 원하는 맛을 5개 단위로 골라 20개',
            calories: '평균 195 kcal / 1포',
            accentColor: '#D97706',
            desc: '정가 개당 1,250원에서 개당 935원으로 파격 할인! 5가지 골고루 받거나 원하는 맛을 5개 단위로 골라 한 달 동안 출출할 때마다 든든하게 채우는 인기 1위 세트 (무료 배송)',
            tasteNote: '한 달간 매일의 참을 책임지는 재구매율 1위 베스트셀러 세트',
            mood: '⚡ 한 달 출출함 든든하게 해결',
            shakeColor: '#F59E0B',
            optionNotice: '5가지 골고루(맛마다 4개) 또는 원하는 맛 5개 단위 선택',
        },
        {
            flavor: '대용량 30개입 패밀리 박스',
            icon: '👑',
            badge: '최고 혜택 (개당 870원)',
            tag: '원하는 맛 5개 단위 선택 · 보틀 증정',
            img: '/assets/bundle-all-3.jpg',
            price: 26100,
            listPrice: 37500,
            unitPrice: 870,
            count: 30,
            ingredient: '5가지 골고루(맛마다 6개) 또는 원하는 맛 5개 단위 + 참오트케어 전용 쉐이커 보틀 증정',
            calories: '평균 195 kcal / 1포',
            accentColor: '#7A2331',
            desc: '정가 개당 1,250원에서 개당 870원 파격 최저가! 온 가족 대용량 세트로 전용 쉐이커 보틀까지 무료 증정합니다.',
            tasteNote: '개당 870원 최저가 + 전용 쉐이커 보틀 100% 증정 패밀리 세트',
            mood: '👨‍👩‍👧‍👦 온 가족 대용량 혜택',
            shakeColor: '#B91C1C',
            optionNotice: '5가지 골고루(맛마다 6개) 또는 5개 단위 선택 + 전용 보틀 무료 증정',
        },
    ];

export const Bundles: React.FC<BundlesProps> = ({ onSelectProduct }) => {
    const sectionRef = React.useRef<HTMLElement>(null);
    const [isVisible, setIsVisible] = React.useState(false);
    const bundleRef = React.useRef<HTMLDivElement>(null);
    const bestIndex = Math.max(0, BUNDLES.findIndex((b) => b.count === BEST_BUNDLE_COUNT));
    const [bundleIndex, scrollBundle] = useSwipeIndex(bundleRef, bestIndex);

    // Phones open on the best seller (20-pack, the one that can be subscribed); no effect when all three fit.
    React.useEffect(() => {
        scrollBundle(bestIndex, false);
    }, [scrollBundle, bestIndex]);

    React.useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                }
            },
            { threshold: 0.15 }
        );

        if (sectionRef.current) {
            observer.observe(sectionRef.current);
        }

        return () => observer.disconnect();
    }, []);

    return (
        <section
            ref={sectionRef}
            className={`oc-section oc-bundles-section ${isVisible ? 'is-visible' : ''}`}
            id="bundles"
        >
            <div className="oc-section-header">
                <ScrollReveal>
                    <h2>
                        <span className="oc-chunk">세트로 더 알차게</span> <span className="oc-chunk"><span className="oc-highlight-maroon">챙기는 하루의 참</span></span>
                    </h2>
                </ScrollReveal>
                <ScrollReveal delay={0.15}>
                    <p className="oc-section-subhead">
                        <span className="oc-chunk">세트 구매 시 <span className="oc-highlight-gold">최대 30% 파격 할인</span>과</span> <span className="oc-chunk">전 세트 <span className="oc-highlight-maroon">무료 배송 혜택</span>을 제공합니다.</span>
                    </p>
                </ScrollReveal>
            </div>

            <ShipEta hideRule className="oc-bundles-ship" />

            {/* Phones: one set at a time, chosen by tab or swipe (wide screens show all three side by side). */}
            <div className="oc-swipe-tabs" role="tablist" aria-label="세트 선택">
                {BUNDLES.map((b, i) => (
                    <button
                        key={b.count}
                        type="button"
                        role="tab"
                        aria-selected={i === bundleIndex}
                        className={i === bundleIndex ? 'is-active' : ''}
                        onClick={() => scrollBundle(i)}
                    >
                        {BUNDLE_TAB[b.count] ?? `${b.count}개`}
                        {b.count === BEST_BUNDLE_COUNT ? <em>BEST</em> : null}
                    </button>
                ))}
            </div>

            <div className="oc-bundles-grid oc-swipe oc-swipe--bundles" ref={bundleRef}>
                {BUNDLES.map((b, index) => (
                    <ScrollReveal key={b.flavor} delay={0.3 + index * 0.12}>
                        <div
                            className={`oc-bundle-card ${b.highlight ? 'oc-bundle-card--highlight' : ''} ${b.count === 10 ? 'oc-bundle-card--starter' : ''} ${b.count === 30 ? 'oc-bundle-card--sub-highlight' : ''}`}
                        >
                            {b.badge && (
                                <StampBadge text={b.badge} color={b.highlight ? '#7A2331' : '#C9963C'} />
                            )}
                            <div
                                className="oc-bundle-card__img-wrap"
                                style={{ cursor: 'pointer' }}
                                onClick={() => onSelectProduct?.(b)}
                            >
                                <img src={b.img} alt={b.flavor} loading="lazy" />
                            </div>

                            <h3 style={{ cursor: 'pointer' }} onClick={() => onSelectProduct?.(b)}>
                                {b.flavor}
                            </h3>
                            <p className="oc-bundle-card__desc">{b.desc}</p>

                            <div className="oc-bundle-option-pill">
                                <span>📌 {b.optionNotice}</span>
                            </div>

                            <div className="oc-bundle-card__price-box">
                                <div className="price">
                                    <span className="oc-num">{b.price.toLocaleString('ko-KR')}원</span>
                                    <s className="oc-num">{b.listPrice.toLocaleString('ko-KR')}원</s>
                                </div>
                                <span className="oc-bundle-card__unit">
                                    개당 <s style={{ opacity: 0.5, fontWeight: 'normal' }}>1,250원</s> ➔ <strong>{b.unitPrice.toLocaleString('ko-KR')}원</strong>
                                </span>
                            </div>

                            {/* Same two buttons on every set: 상세보기 = the set page, 바로구매 = the shared purchase sheet at this set. */}
                            <div className="ca ca--two">
                                <button type="button" className="ca__btn ca__btn--detail" onClick={() => onSelectProduct?.(b)}>
                                    <span>상세보기</span>
                                </button>
                                <button
                                    type="button"
                                    className="ca__btn ca__btn--buy"
                                    onClick={() => {
                                        const sku = findSkuByName(b.flavor);
                                        if (sku) openBuy({ kind: 'set', sku });
                                    }}
                                >
                                    <Zap size={15} />
                                    <span>바로구매</span>
                                </button>
                            </div>
                        </div>
                    </ScrollReveal>
                ))}
            </div>
            <SwipeDots count={BUNDLES.length} index={bundleIndex} onSelect={scrollBundle} label="세트 넘기기" />
        </section>
    );
};

export interface JournalArticle {
    id: string;
    title: string;
    subtitle: string;
    category: string;
    tag: string;
    readTime: string;
    date: string;
    author: string;
    img: string;
    intro: string;
    sections: {
        title: string;
        body: string;
        tip?: string;
    }[];
    conclusion: string;
    /** Research cited in the article (shown under it as 참고 문헌). */
    sources?: { label: string; url: string }[];
}

export const JOURNAL_ARTICLES: JournalArticle[] = [
    {
        id: 'journal-1',
        title: '든든하고 속 편한 아침, 귀리가 주목받는 이유',
        subtitle: '연구로 살펴본 귀리 식이섬유(베타글루칸)와 참오트케어 한 끼 이야기.',
        category: '귀리 영양',
        tag: '#귀리영양 #아침습관',
        readTime: '3 min read',
        date: '2026.08.15',
        author: '참오트케어 영양 연구팀',
        img: '/assets/journal-healthy-morning.png',
        intro: '아침을 빵 한 조각이나 단 음료로 때우면 점심 전에 금세 허기가 지기 쉽습니다. 그래서 아침 식사로 귀리를 찾는 분들이 많아졌는데요. 귀리에 들어 있는 식이섬유 "베타글루칸"에 대해 연구로 알려진 내용을 정리했습니다.',
        sections: [
            {
                title: '1. 귀리 속 수용성 식이섬유, 베타글루칸',
                body: '귀리에는 물과 만나면 걸쭉한 젤처럼 변하는 수용성 식이섬유, 베타글루칸이 들어 있습니다. 이 점성 덕분에 귀리로 만든 음식은 천천히 소화되고 든든하게 느껴지는 것으로 알려져 있습니다.',
            },
            {
                title: '2. 연구로 본 귀리와 포만감',
                body: '성인 약 50명을 대상으로 한 비교 연구에서, 같은 열량의 아침을 먹었을 때 오트밀을 먹은 날이 일반 시리얼을 먹은 날보다 4시간 동안 포만감이 더 높고 배고픔을 덜 느꼈다고 보고되었습니다(Rebello 외, Nutrition Journal, 2014).',
                tip: '참고: 귀리 제조사의 지원을 받은 소규모 연구이며, 몇 시간 동안의 포만감을 측정한 결과입니다.',
            },
            {
                title: '3. 연구로 본 귀리와 식후 혈당',
                body: '귀리 베타글루칸을 다룬 실험 103건을 종합한 분석에서, 탄수화물 식사에 베타글루칸을 더하면 식후 혈당이 오르는 폭이 평균 약 28% 낮았습니다(Zurbau 외, European Journal of Clinical Nutrition, 2021). 이 차이는 베타글루칸의 양과 분자 크기에 따라 달랐으며, 연구에서는 대체로 한 끼에 수 g(그램) 이상의 베타글루칸이 사용되었습니다.',
            },
            {
                title: '4. 연구로 본 귀리와 콜레스테롤',
                body: '귀리 베타글루칸을 하루 3g 이상, 2~12주 동안 섭취한 연구 28건을 종합한 결과, LDL 콜레스테롤 수치가 소폭 낮아진 것으로 나타났습니다(Whitehead 외, American Journal of Clinical Nutrition, 2014).',
            },
            {
                title: '5. 참오트케어에는 귀리가 이렇게 들어 있어요',
                body: '참오트케어 그레인 맛 한 포(50g)에는 귀리 16%와 9가지 곡물이 들어 있어, 물이나 우유 180ml에 타면 30초 만에 한 끼가 완성됩니다. 위 연구들은 베타글루칸을 일정량 이상 섭취한 경우의 결과이며, 참오트케어 한 포의 효과를 직접 확인한 연구는 아닙니다. 귀리를 더한 균형 잡힌 아침 식사의 한 부분으로 즐겨 주세요.',
                tip: 'ℹ️ 참오트케어는 건강기능식품이 아닌 일반 식품이며, 질병의 예방이나 치료를 위한 제품이 아닙니다.',
            },
        ],
        conclusion: '바쁜 아침, 귀리와 곡물로 채운 참오트케어 한 포로 든든하게 하루를 시작해 보세요.',
        sources: [
            {
                label: 'Rebello CJ 외 (2014). The role of meal viscosity and oat β-glucan characteristics in human appetite control: a randomized crossover trial. Nutrition Journal 13:49',
                url: 'https://nutritionj.biomedcentral.com/articles/10.1186/1475-2891-13-49',
            },
            {
                label: 'Zurbau A 외 (2021). The effect of oat β-glucan on postprandial blood glucose and insulin responses: a systematic review and meta-analysis. European Journal of Clinical Nutrition 75:1540–1554',
                url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8563417/',
            },
            {
                label: 'Whitehead A 외 (2014). Cholesterol-lowering effects of oat β-glucan: a meta-analysis of randomized controlled trials. American Journal of Clinical Nutrition 100(6):1413–1421',
                url: 'https://pubmed.ncbi.nlm.nih.gov/25411276/',
            },
        ],
    },
    {
        id: 'journal-2',
        title: '우유 vs 두유 vs 아몬드유! 참오트케어 맛별 환상 조합',
        subtitle: '그레인, 고구마, 서리태, 초코, 단백질! 어떤 꿀조합이 나에게 맞을까?',
        category: '꿀조합 레시피',
        tag: '#꿀조합 #맛별레시피',
        readTime: '4 min read',
        date: '2026.08.12',
        author: '참오트케어 레시피 랩',
        img: '/assets/journal-oat-recipe-mix.png',
        intro: '참오트케어의 5가지 맛은 붓는 음료에 따라 완전히 새로운 맛과 풍미를 선사합니다. 기분과 취향에 맞는 최고의 꿀조합을 소개합니다.',
        sections: [
            {
                title: '1. 시그니처 그레인 & 고구마 + 따뜻한 저지방 우유',
                body: '9가지 국산 곡물의 고소함과 고구마의 달콤함이 따뜻한 우유와 만나면 마치 전문 카페의 곡물 라떼나 정성 어린 미숫가루 같은 부드러움이 완성됩니다.',
                tip: '☕ 추천: 쌀쌀한 아침에는 따뜻하게 데운 우유 180ml에 섞어 드시면 속까지 따뜻해집니다.'
            },
            {
                title: '2. 서리태 & 단백질 + 무당 두유 (고단백 폭발)',
                body: '운동 직후나 고단백 식단이 필요한 날! 국산 서리태 검은콩 파우더에 무첨가 두유를 더하면 단백질 함량이 20g 이상으로 대폭 상승합니다.',
            },
            {
                title: '3. 리얼 초코 + 아몬드 브리즈 (길티프리 디저트)',
                body: '달콤한 디저트가 당길 때, 칼로리 부담 없는 아몬드유에 초코 참오트케어를 타면 리얼 코코아의 풍미를 100kcal 대에 건강하게 즐기실 수 있습니다.',
            }
        ],
        conclusion: '매일 아침 다른 베이스 음료로 나만의 최애 참오트케어 조합을 찾아보세요!'
    },
    {
        id: 'journal-3',
        title: '전날 밤 30초 준비로 완성하는 오버나이트 오트 꿀팁',
        subtitle: '아침 1초도 아까운 직장인과 수험생을 위한 전날 밤 오버나이트 오트 준비법.',
        category: '직장인 루틴',
        tag: '#직장인루틴 #오버나이트오트',
        readTime: '2 min read',
        date: '2026.08.10',
        author: '참오트케어 라이프스타일',
        img: '/assets/journal-overnight-oats.png',
        intro: '아침 1분 1초가 시급해 아침을 건너뛰는 직장인과 수험생을 위한 스마트한 전날 밤 준비법, 바로 오버나이트 오트(Overnight Oats)입니다.',
        sections: [
            {
                title: '1. 30초 만에 끝나는 전날 밤 준비 과정',
                body: '밀폐 보틀에 참오트케어 1포를 뜯고 우유나 우유 대체 음료 180ml를 부은 뒤 뚜껑을 닫고 냉장고에 넣어두기만 하면 끝입니다.',
                tip: '🌙 팁: 밤새 곡물 파우더가 촉촉하게 음료를 머금어 다음 날 훨씬 더 부드럽고 묵직한 크림 타입 푸딩 질감이 완성됩니다.'
            },
            {
                title: '2. 출근길에 챙겨서 가방에 쏙!',
                body: '아침에 일어난 뒤 냉장고에서 꺼내 가방에 넣기만 하세요. 이동 중이거나 사무실 책상에서 스푼으로 3초 만에 든든한 한 끼를 섭취할 수 있습니다.',
            }
        ],
        conclusion: '오늘 밤 30초 투자로 내일 아침의 여유와 건강을 챙겨보세요.'
    }
];

export const JournalArticleModal: React.FC<{
    article: JournalArticle | null;
    onClose: () => void;
}> = ({ article, onClose }) => {
    useBodyScrollLock(!!article);

    if (!article) return null;

    return (
        <div className="oc-modal-backdrop" onClick={onClose}>
            <div className="oc-journal-modal" onClick={(e) => e.stopPropagation()}>
                <button className="oc-modal-close-btn" onClick={onClose} aria-label="닫기">
                    <X size={20} />
                </button>

                <div className="oc-journal-modal__hero">
                    <img src={article.img} alt={article.title} />
                    <div className="oc-journal-modal__overlay">
                        <span className="oc-journal-modal__tag">{article.tag}</span>
                        <h2>{article.title}</h2>
                        <p className="oc-journal-modal__sub">{article.subtitle}</p>
                    </div>
                </div>

                <div className="oc-journal-modal__meta">
                    <span><User size={14} /> {article.author}</span>
                    <span><Clock size={14} /> {article.readTime}</span>
                    <span>{article.date}</span>
                </div>

                <div className="oc-journal-modal__body">
                    <p className="oc-journal-modal__intro">{article.intro}</p>

                    {article.sections.map((sec, idx) => (
                        <div key={idx} className="oc-journal-modal__section">
                            <h3>{sec.title}</h3>
                            <p>{sec.body}</p>
                            {sec.tip && <div className="oc-journal-modal__tip">{sec.tip}</div>}
                        </div>
                    ))}

                    <div className="oc-journal-modal__conclusion">
                        <p>{article.conclusion}</p>
                    </div>

                    {article.sources?.length ? (
                        <div className="oc-journal-modal__sources">
                            <b>참고 문헌</b>
                            <ol>
                                {article.sources.map((src) => (
                                    <li key={src.url}>
                                        <a href={src.url} target="_blank" rel="noopener noreferrer">
                                            {src.label}
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    ) : null}
                </div>

                <div className="oc-journal-modal__footer">
                    <button
                        className="oc-cta-fill"
                        style={{ width: '100%', justifyContent: 'center', padding: '0.9rem 1.5rem' }}
                        onClick={() => {
                            onClose();
                            const bundlesEl = document.getElementById('bundles');
                            if (bundlesEl) {
                                bundlesEl.scrollIntoView({ behavior: 'smooth' });
                            }
                        }}
                    >
                        <ShoppingBag size={18} />
                        <span>가이드에 소개된 참오트케어 세트 보러가기</span>
                    </button>

                    <div className="oc-journal-modal__blog-link">
                        <a
                            href="https://blog.naver.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="oc-cta-link"
                            style={{ fontSize: '0.85rem' }}
                        >
                            <span>참오트케어 공식 블로그에서 전체 아티클 보기</span>
                            <ExternalLink size={14} />
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export interface ContentTeaserProps {
    onSelectArticle?: (article: JournalArticle) => void;
}

export const ContentTeaser: React.FC<ContentTeaserProps> = ({ onSelectArticle }) => {
    const journalRef = React.useRef<HTMLDivElement>(null);
    const [journalIndex, scrollJournal] = useSwipeIndex(journalRef);
    return (
        <div className="oc-band oc-band--tan">
            <section className="oc-section" id="content">
                <div className="oc-section-header">
                    <ScrollReveal>
                        <span className="oc-eyebrow">From the Cham Journal</span>
                        <h2><span className="oc-chunk">참오트케어의</span> <span className="oc-chunk"><span className="oc-highlight-maroon">참 이야기</span></span></h2>
                    </ScrollReveal>
                    <ScrollReveal delay={0.15}>
                        <p className="oc-section-subhead">
                            <span className="oc-chunk">바쁜 하루를 위한 <span className="oc-highlight-gold">건강한 간식·식단 팁</span>과</span> <span className="oc-chunk"><span className="oc-highlight-maroon">참오트케어 활용 레시피</span>를 전합니다.</span>
                        </p>
                    </ScrollReveal>
                </div>

                <div className="oc-journal-grid oc-swipe" ref={journalRef}>
                    {JOURNAL_ARTICLES.map((article, index) => (
                        <ScrollReveal key={article.id} delay={0.3 + index * 0.12}>
                            <div
                                className="oc-journal-card"
                                onClick={() => onSelectArticle?.(article)}
                            >
                                <div className="oc-journal-card__img-wrap">
                                    <img src={article.img} alt={article.title} loading="lazy" />
                                    <span className="oc-journal-card__badge">{article.readTime}</span>
                                </div>

                                <div className="oc-journal-card__body">
                                    <span className="oc-journal-card__category">{article.tag}</span>
                                    <h3>{article.title}</h3>
                                    <p>{article.subtitle}</p>

                                    <div className="oc-journal-card__footer">
                                        <span className="oc-journal-card__date">{article.date}</span>
                                        <span className="oc-journal-card__read-btn">
                                            아티클 읽기 <ArrowRight size={14} />
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </ScrollReveal>
                    ))}
                </div>
                <SwipeDots count={JOURNAL_ARTICLES.length} index={journalIndex} onSelect={scrollJournal} label="참 이야기 넘기기" />
            </section>
        </div>
    );
};

export interface FinalCtaProps {
    onOpenDrawer?: (tab?: 'single' | 'bundle') => void;
}

export const FinalCta: React.FC<FinalCtaProps> = ({ onOpenDrawer }) => {
    const cardRef = React.useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = React.useState(false);

    React.useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                }
            },
            { threshold: 0.15 }
        );

        if (cardRef.current) {
            observer.observe(cardRef.current);
        }

        return () => observer.disconnect();
    }, []);

    return (
        <section className="oc-section" id="final-cta">
            <div
                ref={cardRef}
                className={`oc-final-cta ${isVisible ? 'is-visible' : ''}`}
            >
                <div className="oc-final-cta-bg-zoom" />
                <div className="oc-final-cta-overlay" />
                <div className="oc-final-cta-content" style={{ position: 'relative', zIndex: 2 }}>
                    <span className="oc-eyebrow" style={{ color: 'var(--oc-gold)' }}>
                        Don&apos;t Hold Back
                    </span>
                    <h2>
                        참지 말고, 참.<br />
                        <span className="oc-chunk">오늘 출출할 때부터</span> <span className="oc-chunk"><span className="oc-highlight-gold">참오트케어</span>와 함께</span>
                    </h2>
                    <p style={{ color: 'rgba(247,241,228,0.92)', fontSize: '1.1rem', marginBottom: '2rem' }}>
                        정기구독 첫 회 쉐이커 보틀 증정 · 세트는 무료배송
                    </p>
                    <button
                        className="oc-cta-fill"
                        onClick={() => onOpenDrawer?.('bundle')}
                        style={{ background: 'var(--oc-gold)', color: 'var(--oc-brown)', padding: '1rem 2.5rem', fontSize: '1.1rem', cursor: 'pointer', border: 'none' }}
                    >
                        <ShoppingBag size={20} />
                        <span>지금 할인 가격에 만나보기</span>
                    </button>
                </div>
            </div>
        </section>
    );
};

export interface FooterProps {
    onOpenLegal?: (type: 'privacy' | 'terms' | 'license') => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLegal }) => {
    return (
        <footer className="oc-footer">
            <div className="oc-footer__brand">
                <div className="oc-footer__logo-header">
                    <img src="/assets/oatcare-logo.png" alt="참오트케어 로고" className="oc-footer__logo-img" />
                    <strong>참오트케어</strong>
                </div>

                <div className="oc-footer__legal-links">
                    <button
                        className="oc-legal-btn oc-footer__legal-bold"
                        onClick={() => onOpenLegal?.('privacy')}
                    >
                        개인정보처리방침
                    </button>
                    <span>|</span>
                    <button
                        className="oc-legal-btn"
                        onClick={() => onOpenLegal?.('terms')}
                    >
                        이용약관
                    </button>
                    <span>|</span>
                    <button
                        className="oc-legal-btn"
                        onClick={() => onOpenLegal?.('license')}
                    >
                        사업자정보확인
                    </button>
                </div>

                <div className="oc-footer__info">
                    {/* Each "항목: 값" stays on one line: numbers with hyphens must never break (2021-/경기김포-3077). */}
                    <span>
                        <span className="oc-nowrap">상호: 우리종합식품</span> | <span className="oc-nowrap">대표자: 윤영필</span> |{' '}
                        <span className="oc-nowrap">개인정보보호책임자: 윤영필</span>
                    </span>
                    <span>
                        <span className="oc-nowrap">사업자등록번호: 850-27-00983</span> | <span className="oc-nowrap">통신판매업신고: 2021-경기김포-3077</span>
                    </span>
                    <span>
                        <span className="oc-nowrap">주소 (반품처):</span> <span className="oc-nowrap">경기도 김포시 양촌읍</span> <span className="oc-nowrap">황금1로 2-71</span>
                    </span>
                </div>

                <p className="oc-footer__copyright">© 2026 우리종합식품. All rights reserved.</p>
            </div>

            <div className="oc-footer__contact">
                <span className="oc-footer__cs-tag">고객센터 / CS Center</span>
                <strong className="oc-footer__phone">031-998-7234</strong>
                <p className="oc-footer__cs-hours">
                    <span className="oc-nowrap">운영시간: 평일 09:00 ~ 18:00</span> <span className="oc-nowrap">(점심 12:00 ~ 13:00)</span>
                    <br />
                    <span className="oc-nowrap">주말 및 공휴일 휴무</span> | <span className="oc-nowrap">이메일문의: yyp0606@naver.com</span>
                </p>
                <div className="oc-footer__escrow-box">
                    <strong className="oc-footer__escrow-title">🛡️ 구매안전서비스 (에스크로)</strong>
                    <p>고객님의 안전거래를 위해 현금 결제 시 구매안전서비스를 이용하실 수 있습니다.</p>
                </div>
            </div>
        </footer>
    );
};
