import React, { useCallback, useEffect, useState } from 'react';
import FluidCanvas from './components/FluidCanvas';
import Preloader from './components/Preloader';
import Navbar from './components/Navbar';
import SlideMenu from './components/SlideMenu';
import ReelModal from './components/ReelModal';
import CaseModal from './components/CaseModal';
import SiteFooter from './components/SiteFooter';
import CookieBanner from './components/CookieBanner';
import HomePage from './pages/HomePage';
import InstallationsPage from './pages/InstallationsPage';
import StudioPage from './pages/StudioPage';
import IndoorPage from './pages/IndoorPage';
import WorksPage from './pages/WorksPage';
import AboutPage from './pages/AboutPage';
import BriefPage from './pages/BriefPage';
import PrivacyPage from './pages/PrivacyPage';

const LEGAL_ROUTES = new Set(['privacy', 'consent', 'cookies', 'requisites']);

const VALID_ROUTES = new Set([
  'home',
  'installations',
  'studio',
  'indoor',
  'works',
  'about',
  'brief',
  'privacy',
  'consent',
  'cookies',
  'requisites',
]);

function readRouteFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (!raw || !VALID_ROUTES.has(raw)) return 'home';
  return raw;
}

export default function App() {
  const [route, setRoute] = useState(readRouteFromHash);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeReel, setActiveReel] = useState(null);
  const [activeCase, setActiveCase] = useState(null);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    const updateLogoVisibility = () => {
      if (route === 'home') {
        const heroStep = Number(document.body.dataset.heroStep || '0');
        setScrolledPastHero(heroStep >= 1 || window.scrollY > window.innerHeight * 0.45);
      } else {
        setScrolledPastHero(window.scrollY > window.innerHeight * 0.55);
      }
    };
    updateLogoVisibility();
    window.addEventListener('scroll', updateLogoVisibility, { passive: true });
    window.addEventListener('ov-hero-step', updateLogoVisibility);
    return () => {
      window.removeEventListener('scroll', updateLogoVisibility);
      window.removeEventListener('ov-hero-step', updateLogoVisibility);
    };
  }, [route]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(readRouteFromHash());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute) => {
    const valid = VALID_ROUTES.has(nextRoute) ? nextRoute : 'home';
    const nextHash = valid === 'home' ? '#/' : `#/${valid}`;
    setRoute(valid);
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  const handleOpenCalculator = useCallback(() => {
    navigate('brief');
  }, [navigate]);

  return (
    <div className="relative min-h-screen bg-black text-[#F9F9F9] flex flex-col overflow-x-clip">
      {/* Live Interactive WebGL Fluid Background */}
      <FluidCanvas />

      {/* Entrance Preloader Curtain */}
      <Preloader />

      {/* Fixed Glass Navbar */}
      <Navbar
        activeRoute={route}
        showLogo={route !== 'home' || scrolledPastHero}
        onNavigate={navigate}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenCalculator={handleOpenCalculator}
      />

      {/* Right Rounded Slide-Out Drawer */}
      <SlideMenu
        open={menuOpen}
        activeRoute={route}
        onClose={() => setMenuOpen(false)}
        onNavigate={navigate}
        onPlayReel={setActiveReel}
      />

      {/* Active Page */}
      <main className="relative z-10 flex-1">
        {route === 'home' && (
          <HomePage
            onNavigate={navigate}
            onPlayReel={setActiveReel}
            onSelectCase={setActiveCase}
          />
        )}
        {route === 'installations' && (
          <InstallationsPage
            onNavigate={navigate}
            onPlayReel={setActiveReel}
            onSelectCase={setActiveCase}
          />
        )}
        {route === 'studio' && (
          <StudioPage onNavigate={navigate} onPlayReel={setActiveReel} />
        )}
        {route === 'indoor' && (
          <IndoorPage onNavigate={navigate} onPlayReel={setActiveReel} />
        )}
        {route === 'works' && (
          <WorksPage
            onNavigate={navigate}
            onPlayReel={setActiveReel}
            onSelectCase={setActiveCase}
          />
        )}
        {route === 'about' && (
          <AboutPage onNavigate={navigate} onPlayReel={setActiveReel} />
        )}
        {route === 'brief' && <BriefPage onPlayReel={setActiveReel} />}
        {LEGAL_ROUTES.has(route) && (
          <PrivacyPage initialTab={route} onNavigate={navigate} />
        )}
      </main>

      {/* Monumental Footer */}
      <SiteFooter onNavigate={navigate} />

      {/* 152-FZ / Cookie Consent Banner */}
      <CookieBanner onNavigate={navigate} />

      {/* Play-Icon Reel Placeholder Modal */}
      <ReelModal
        reel={activeReel}
        onClose={() => setActiveReel(null)}
        onGoBrief={() => navigate('brief')}
      />

      {/* Case Detail Big Glass Modal */}
      <CaseModal
        item={activeCase}
        onClose={() => setActiveCase(null)}
        onPlayReel={setActiveReel}
        onGoBrief={() => navigate('brief')}
      />
    </div>
  );
}
