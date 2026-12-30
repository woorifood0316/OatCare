'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { slugForFlavor, slugForSetName } from '../lib/products';
import { rememberReturnPoint, restoreScroll, takeReturnPoint } from '../lib/return-point';
import { ScrollScrubHero } from '../components/ScrollScrubHero';
import { BuySheetHost, openBuy } from '../components/purchase/BuySheet';
import { LegalModal, LegalModalType } from '../components/LegalModal';
import { LegalPage } from '../components/LegalPage';
import { ScrollReveal } from '../components/ScrollReveal';
import { InviteBanner } from '../components/share/InviteBanner';
import { InstallStrip } from '../components/app/InstallStrip';
import { SignupPerks } from '../components/app/SignupPerks';
import {
    BoldStatement,
    Bundles,
    ContentTeaser,
    DailyCham,
    FamilyStory,
    FinalCta,
    Footer,
    JournalArticle,
    JournalArticleModal,
    Nav,
    ProductGrid,
    QuickReviews,
} from '../components/Sections';

export default function Home() {
    const router = useRouter();
    // Flavours and sets open their own product pages.
    const setSelectedProduct = (p: { flavor: string }) => {
        const slug = slugForFlavor(p.flavor);
        const setCount = slugForSetName(p.flavor);
        if (slug) {
            rememberReturnPoint();
            router.push(`/products/${slug}`);
        } else if (setCount) {
            rememberReturnPoint();
            router.push(`/sets/${setCount}`);
        }
    };
    const [selectedArticle, setSelectedArticle] = useState<JournalArticle | null>(null);
    const [legalModalType, setLegalModalType] = useState<LegalModalType>(null);
    const [standaloneLegalRoute, setStandaloneLegalRoute] = useState<'privacy' | 'terms' | null>(null);
    const [savedScrollPos, setSavedScrollPos] = useState<number>(0);

    // Coming back from a product page: same scroll position, and the quick-purchase drawer reopens if it was open.
    useEffect(() => {
        const point = takeReturnPoint('/');
        if (!point) return;
        restoreScroll(point.y, () => {
            if (point.drawer) openBuy({ kind: 'list', tab: point.drawer.tab === 'single' ? 'single' : 'set' });
        });
    }, []);

    // ?buy=1 (e.g. 쿠폰함 '쓰러 가기'): open the purchase sheet at the product list, sets and singles together.
    useEffect(() => {
        const url = new URL(window.location.href);
        if (url.searchParams.get('buy') !== '1') return;
        url.searchParams.delete('buy');
        window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
        const t = setTimeout(() => openBuy({ kind: 'list' }), 300);
        return () => clearTimeout(t);
    }, []);

    // Fallback (arrived from a product page's header link, or the saved position expired): go to the lineup section.
    useEffect(() => {
        let target: string | null = null;
        try {
            target = sessionStorage.getItem('oc_return');
            sessionStorage.removeItem('oc_return');
        } catch {}
        if (!target) return;
        const go = () => {
            const el = document.getElementById(target!);
            if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - 75 });
        };
        const t1 = setTimeout(go, 150);
        const t2 = setTimeout(go, 700);
        return () => { clearTimeout(t1); clearTimeout(t2); };
    }, []);

    useEffect(() => {
        const checkRoute = () => {
            const path = window.location.pathname.toLowerCase();
            const search = window.location.search.toLowerCase();
            const hash = window.location.hash.toLowerCase();

            if (path.includes('privacy') || search.includes('privacy') || hash.includes('privacy')) {
                setStandaloneLegalRoute('privacy');
            } else if (path.includes('terms') || search.includes('terms') || hash.includes('terms')) {
                setStandaloneLegalRoute('terms');
            } else {
                setStandaloneLegalRoute(null);
            }
        };

        checkRoute();
        window.addEventListener('popstate', checkRoute);
        window.addEventListener('hashchange', checkRoute);

        return () => {
            window.removeEventListener('popstate', checkRoute);
            window.removeEventListener('hashchange', checkRoute);
        };
    }, []);

    const handleOpenDrawer = (tab: 'single' | 'bundle' = 'bundle') => {
        // the shared purchase sheet, starting at the product list
        openBuy({ kind: 'list', tab: tab === 'single' ? 'single' : 'set' });
    };

    const handleOpenLegal = (type: 'privacy' | 'terms' | 'license') => {
        if (type === 'privacy' || type === 'terms') {
            setSavedScrollPos(window.scrollY);
            window.history.pushState({}, '', `?page=${type}`);
            setStandaloneLegalRoute(type);
        } else {
            setLegalModalType(type);
        }
    };

    const handleGoBackHome = () => {
        const targetY = savedScrollPos;
        window.history.pushState({}, '', window.location.pathname);
        setStandaloneLegalRoute(null);
        setTimeout(() => {
            window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
        }, 20);
    };

    if (standaloneLegalRoute) {
        return <LegalPage type={standaloneLegalRoute} onGoBack={handleGoBackHome} />;
    }

    return (
        <div style={{ background: 'var(--oc-cream)', minHeight: '100vh' }}>
            <Nav onOpenDrawer={handleOpenDrawer} />
            <ScrollScrubHero />

            <ScrollReveal className="oc-band oc-band--cream">
                <BoldStatement />
            </ScrollReveal>

            {/* shown at once like the product lists: the menu's 하루의 참 link lands here */}
            <div className="oc-band oc-band--tan">
                <DailyCham onSelectProduct={setSelectedProduct} />
            </div>

            <ScrollReveal className="oc-band oc-band--cream">
                <QuickReviews />
            </ScrollReveal>

            <SignupPerks />

            {/* products show at once (no reveal animation): people who jump here from the menu see them immediately */}
            <div className="oc-band oc-band--cream">
                <Bundles onSelectProduct={setSelectedProduct} />
            </div>

            <div className="oc-band oc-band--tan">
                <ProductGrid onSelectProduct={setSelectedProduct} />
            </div>

            <InviteBanner />

            <BuySheetHost />

            <LegalModal type={legalModalType} onClose={() => setLegalModalType(null)} />

            <ScrollReveal className="oc-band oc-band--cream">
                <FamilyStory />
            </ScrollReveal>

            <ScrollReveal className="oc-band oc-band--tan">
                <ContentTeaser onSelectArticle={setSelectedArticle} />
            </ScrollReveal>

            <JournalArticleModal article={selectedArticle} onClose={() => setSelectedArticle(null)} />

            <ScrollReveal>
                <FinalCta onOpenDrawer={handleOpenDrawer} />
            </ScrollReveal>

            <Footer onOpenLegal={handleOpenLegal} />
            <InstallStrip />
        </div>
    );
}
