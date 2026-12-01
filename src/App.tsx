import React, { useState, useEffect } from 'react';
import { PageTab, CustomAssets } from './types';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { HomeBodySection } from './components/HomeBodySection';
import { NoticeStrip } from './components/NoticeStrip';
import { LocationStrip } from './components/LocationStrip';
import { Footer } from './components/Footer';
import { ServicesView } from './views/ServicesView';
import { ArchiveView } from './views/ArchiveView';
import { HowItWorksView } from './views/HowItWorksView';
import { NoticesView } from './views/NoticesView';
import { LocationView } from './views/LocationView';
import { QuoteView } from './views/QuoteView';
import { AdminView } from './views/AdminView';
import { AssetManagerModal } from './components/AssetManagerModal';
import { GoogleSitesGuideModal } from './components/GoogleSitesGuideModal';
import { KakaoChatButton } from './components/KakaoChatButton';
import { KakaoConfigModal } from './components/KakaoConfigModal';
import {
  ADMIN_ROUTE_SEO,
  STATIC_PUBLIC_ROUTES,
  getCanonicalUrl,
} from '../shared/seo.js';

const DEFAULT_KAKAO_URL = 'https://pf.kakao.com/_CXxcmX';

interface RouteState {
  tab: PageTab;
  noticeId: string | null;
}

const getRouteFromLocation = (): RouteState => {
  if (typeof window !== 'undefined') {
    const rawPath = window.location.pathname;
    const path = rawPath.toLowerCase();
    const rawHash = window.location.hash;
    const hash = rawHash.toLowerCase();

    if (path === '/admin' || hash === '#admin') return { tab: 'admin', noticeId: null };
    if (path === '/quote' || hash === '#quote') return { tab: 'quote', noticeId: null };
    if (path === '/services' || hash === '#services') return { tab: 'services', noticeId: null };
    if (path === '/archive' || hash === '#archive') return { tab: 'archive', noticeId: null };
    if (path === '/process' || hash === '#process') return { tab: 'process', noticeId: null };
    if (path === '/location' || hash === '#location') return { tab: 'location', noticeId: null };

    if (path === '/notices' || path === '/notices/' || hash === '#notices') {
      return { tab: 'notices', noticeId: null };
    }
    if (path.startsWith('/notices/')) {
      const slug = decodeURIComponent(rawPath.slice('/notices/'.length)).split('/')[0] || '';
      return { tab: 'notices', noticeId: slug || null };
    }
    if (hash.startsWith('#notices/')) {
      const slug = decodeURIComponent(rawHash.slice('#notices/'.length)).split('/')[0] || '';
      return { tab: 'notices', noticeId: slug || null };
    }
  }
  return { tab: 'home', noticeId: null };
};

export default function App() {
  const initialRoute = getRouteFromLocation();
  const [currentTab, setCurrentTab] = useState<PageTab>(initialRoute.tab);
  const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(initialRoute.noticeId);
  const [quoteScrollTarget, setQuoteScrollTarget] = useState<string | null>(null);
  const [quoteInquiryType, setQuoteInquiryType] = useState<'일반 포장' | '정기·반복 포장'>('일반 포장');
  const [isAssetModalOpen, setIsAssetModalOpen] = useState<boolean>(false);
  const [isGoogleSitesModalOpen, setIsGoogleSitesModalOpen] = useState<boolean>(false);
  const [isKakaoModalOpen, setIsKakaoModalOpen] = useState<boolean>(false);
  const [customAssets, setCustomAssets] = useState<CustomAssets>({
    kakaoChannelUrl: DEFAULT_KAKAO_URL,
  });

  useEffect(() => {
    const handlePopState = () => {
      const next = getRouteFromLocation();
      setCurrentTab(next.tab);
      setSelectedNoticeId(next.noticeId);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem('sinnara_inquiries');
    } catch {
      // ignore
    }

    try {
      const saved = localStorage.getItem('sinnara_assets');
      if (saved) {
        const parsed = JSON.parse(saved);
        setCustomAssets({
          kakaoChannelUrl: parsed.kakaoChannelUrl || DEFAULT_KAKAO_URL,
          ...parsed,
        });
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const setMetaTag = (attr: 'name' | 'property', key: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (el) el.setAttribute('content', content);
    };

    const setNoIndex = (noindex: boolean) => {
      const existing = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
      if (noindex) {
        if (existing) {
          existing.setAttribute('content', 'noindex, nofollow');
        } else {
          const meta = document.createElement('meta');
          meta.name = 'robots';
          meta.content = 'noindex, nofollow';
          document.head.appendChild(meta);
        }
      } else if (existing) {
        existing.remove();
      }
    };

    const routePath =
      currentTab === 'notices' && selectedNoticeId
        ? `/notices/${encodeURIComponent(selectedNoticeId)}`
        : currentTab === 'home'
        ? '/'
        : `/${currentTab}`;

    const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (currentTab === 'admin') {
      document.title = ADMIN_ROUTE_SEO.title;
      setMetaTag('name', 'description', ADMIN_ROUTE_SEO.description);
      const canonicalUrl = getCanonicalUrl('/admin');
      if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);
      setMetaTag('property', 'og:title', ADMIN_ROUTE_SEO.title);
      setMetaTag('property', 'og:description', ADMIN_ROUTE_SEO.description);
      setMetaTag('property', 'og:url', canonicalUrl);
      setNoIndex(true);
      return;
    }

    setNoIndex(false);

    if (currentTab === 'notices' && selectedNoticeId) {
      const noticeUrl = getCanonicalUrl(routePath);
      if (canonicalEl) canonicalEl.setAttribute('href', noticeUrl);
      setMetaTag('property', 'og:url', noticeUrl);
      return;
    }

    const matched = STATIC_PUBLIC_ROUTES.find((r) => r.path === routePath);
    if (matched) {
      const canonicalUrl = getCanonicalUrl(matched.path);
      document.title = matched.title;
      setMetaTag('name', 'description', matched.description);
      if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);
      setMetaTag('property', 'og:title', matched.title);
      setMetaTag('property', 'og:description', matched.description);
      setMetaTag('property', 'og:url', canonicalUrl);
      setMetaTag('name', 'twitter:title', matched.title);
      setMetaTag('name', 'twitter:description', matched.description);
    }
  }, [currentTab, selectedNoticeId]);

  const handleNavigate = (
    tab: PageTab,
    options?: { scrollTo?: string; inquiryType?: '일반 포장' | '정기·반복 포장' }
  ) => {
    setCurrentTab(tab);
    setSelectedNoticeId(null);
    setQuoteScrollTarget(options?.scrollTo || null);
    if (options?.inquiryType) {
      setQuoteInquiryType(options.inquiryType);
    } else if (tab === 'quote') {
      setQuoteInquiryType('일반 포장');
    }

    if (typeof window !== 'undefined' && window.history?.pushState) {
      const newPath = tab === 'home' ? '/' : `/${tab}`;
      if (window.location.pathname !== newPath) {
        window.history.pushState(null, '', newPath);
      }
    }

    if (!options?.scrollTo) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectNotice = (noticeId: string | null) => {
    setCurrentTab('notices');
    setSelectedNoticeId(noticeId);
    setQuoteScrollTarget(null);

    if (typeof window !== 'undefined' && window.history?.pushState) {
      const newPath = noticeId ? `/notices/${encodeURIComponent(noticeId)}` : '/notices';
      if (window.location.pathname !== newPath) {
        window.history.pushState(null, '', newPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#3E2716] selection:bg-[#FAF0CA] selection:text-[#3E2716]">
      {/* Top Bar Header */}
      <Header
        currentTab={currentTab}
        onSelectTab={(tab) => handleNavigate(tab)}
        customAssets={customAssets}
      />

      {/* Main View Router */}
      <main className="flex-1">
        {currentTab === 'home' && (
          <>
            <HeroSection
              onNavigate={(tab) => handleNavigate(tab)}
              customHeroImage={customAssets.heroImage}
            />
            <HomeBodySection onNavigate={handleNavigate} />
            <NoticeStrip
              onNavigate={(tab) => handleNavigate(tab)}
              onSelectNotice={(noticeId) => handleSelectNotice(noticeId)}
            />
            <LocationStrip onNavigate={(tab) => handleNavigate(tab)} />
          </>
        )}

        {currentTab === 'services' && (
          <ServicesView onNavigate={(tab) => handleNavigate(tab)} />
        )}

        {currentTab === 'archive' && (
          <ArchiveView onNavigate={(tab) => handleNavigate(tab)} />
        )}

        {currentTab === 'process' && (
          <HowItWorksView onNavigate={(tab) => handleNavigate(tab)} />
        )}

        {currentTab === 'notices' && (
          <NoticesView
            selectedNoticeId={selectedNoticeId}
            onSelectNotice={handleSelectNotice}
            onNavigate={(tab) => handleNavigate(tab)}
          />
        )}

        {currentTab === 'location' && (
          <LocationView onNavigate={(tab) => handleNavigate(tab)} />
        )}

        {currentTab === 'quote' && (
          <QuoteView
            kakaoChannelUrl={customAssets.kakaoChannelUrl}
            scrollTarget={quoteScrollTarget}
            onScrollTargetConsumed={() => setQuoteScrollTarget(null)}
            initialInquiryType={quoteInquiryType}
            onOpenNotice={(noticeId) => handleSelectNotice(noticeId)}
          />
        )}

        {currentTab === 'admin' && (
          <AdminView
            onNavigate={(tab) => handleNavigate(tab)}
            onOpenAssetManager={() => setIsAssetModalOpen(true)}
            onOpenKakaoConfig={() => setIsKakaoModalOpen(true)}
            onOpenGoogleSitesGuide={() => setIsGoogleSitesModalOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <Footer onNavigate={(tab) => handleNavigate(tab)} />

      {/* Floating KakaoTalk 1:1 Consultation Button (Bottom-Right on PC & Mobile, zero overlap) */}
      <KakaoChatButton kakaoChannelUrl={customAssets.kakaoChannelUrl} />

      {/* Modals */}
      <KakaoConfigModal
        isOpen={isKakaoModalOpen}
        onClose={() => setIsKakaoModalOpen(false)}
        currentUrl={customAssets.kakaoChannelUrl}
        onSaveUrl={(url) => {
          const updated = { ...customAssets, kakaoChannelUrl: url };
          setCustomAssets(updated);
          try {
            localStorage.setItem('sinnara_assets', JSON.stringify(updated));
          } catch {
            // ignore
          }
        }}
      />

      <AssetManagerModal
        isOpen={isAssetModalOpen}
        onClose={() => setIsAssetModalOpen(false)}
        customAssets={customAssets}
        onUpdateAssets={setCustomAssets}
      />

      <GoogleSitesGuideModal
        isOpen={isGoogleSitesModalOpen}
        onClose={() => setIsGoogleSitesModalOpen(false)}
      />
    </div>
  );
}
