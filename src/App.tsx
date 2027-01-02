import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { HomeDepartmentsHub } from './components/HomeDepartmentsHub';
import { WhyInteractive } from './components/WhyInteractive';
import { HowItWorks } from './components/HowItWorks';
import { AudiencePillars } from './components/AudiencePillars';
import { TrustPrinciples } from './components/TrustPrinciples';
import { HomeFaq } from './components/HomeFaq';
import { IndustrialLabsSection } from './components/IndustrialLabsSection';
import { PersonaStageSelector } from './components/PersonaStageSelector';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { CookieBanner } from './components/CookieBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NetworkStatusBanner } from './components/NetworkStatusBanner';

const DepartmentPage = lazy(() => import('./components/DepartmentPage').then((m) => ({ default: m.DepartmentPage })));
const DedicatedSimulatorPage = lazy(() => import('./components/DedicatedSimulatorPage').then((m) => ({ default: m.DedicatedSimulatorPage })));
const DedicatedLabPage = lazy(() => import('./components/DedicatedLabPage').then((m) => ({ default: m.DedicatedLabPage })));
const ContactPage = lazy(() => import('./components/pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const AboutPage = lazy(() => import('./components/pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const CookiePolicyPage = lazy(() => import('./components/pages/CookiePolicyPage').then((m) => ({ default: m.CookiePolicyPage })));
const DisclaimerPage = lazy(() => import('./components/pages/DisclaimerPage').then((m) => ({ default: m.DisclaimerPage })));
const PrivacyPolicyPage = lazy(() => import('./components/pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('./components/pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const ComparisonPage = lazy(() => import('./components/pages/ComparisonPage').then((m) => ({ default: m.ComparisonPage })));
const NotFoundPage = lazy(() => import('./components/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

const RouteFallback: React.FC = () => (
  <div className="flex-1 min-h-[60vh] flex items-center justify-center p-8">
    <div className="w-8 h-8 rounded-full border-2 border-slate-700 border-t-cyan-400 animate-spin" aria-label="Loading view" />
  </div>
);
import { ALL_AVAILABLE_SIMULATORS, FEATURED_ELECTRICAL_SIMULATORS } from './data/simulators';
import { SimulatorItem, DisciplineId, AudiencePersona, AppRoute } from './types';
import { parsePathToRoute, routeToPath, navigateTo } from './utils/routes';
import { applySeoMetadata } from './utils/seo';
import { trackSimulatorOpen, trackSimulatorLaunch } from './utils/analytics';
import { JsonLd } from './components/JsonLd';
import { ThemeProvider } from './contexts/ThemeContext';

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window !== 'undefined') {
      return parsePathToRoute(window.location.pathname, window.location.hash, window.location.search);
    }
    return { view: 'home' };
  });

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const isFirstRouteRef = useRef(true);

  // Handle browser back/forward (popstate) and custom app navigation events
  useEffect(() => {
    // If visitor entered via legacy hash (e.g. #/about), cleanly replace with real path in address bar
    if (typeof window !== 'undefined' && window.location.hash && window.location.hash.startsWith('#/')) {
      const targetRoute = parsePathToRoute(window.location.hash.slice(1), undefined, window.location.search);
      const targetPath = routeToPath(targetRoute);
      window.history.replaceState({}, '', targetPath);
      setRoute(targetRoute);
    }

    const handleLocationChange = () => {
      setRoute(parsePathToRoute(window.location.pathname, window.location.hash, window.location.search));
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('app:navigate', handleLocationChange);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('app:navigate', handleLocationChange);
    };
  }, []);

  // Update document title, canonical, OpenGraph, and Schema.org JSON-LD dynamically
  useEffect(() => {
    const meta = applySeoMetadata(route);
    const path = routeToPath(route);

    // Avoid duplicate page_view on initial mount when ga-consent-init.js already sent one
    const skipInitial = isFirstRouteRef.current && Boolean((window as any).__lsGaInitialized);
    isFirstRouteRef.current = false;

    if (!skipInitial && typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', 'page_view', {
        page_title: meta.title,
        page_location: window.location.href,
        page_path: path,
      });
    }
  }, [route]);

  // Navigate to a dedicated simulator page
  const handleLaunchSimulator = (simulator: SimulatorItem) => {
    trackSimulatorOpen(simulator.discipline, simulator.id);
    trackSimulatorLaunch(simulator.title);
    navigateTo(`/simulator/${simulator.id}/`);
  };

  // Navigate to a dedicated department page
  const handleSelectDepartment = (deptId: DisciplineId) => {
    navigateTo(`/departments/${deptId}/`);
  };

  // Navigate back to home
  const handleBackToHome = () => {
    navigateTo('/');
  };

  // Dedicated Page Navigators (History API real paths with standardized trailing slashes)
  const handleNavigateToContact = () => {
    navigateTo('/contact/');
  };

  const handleNavigateToAbout = () => {
    navigateTo('/about/');
  };

  const handleNavigateToCookiePolicy = () => {
    navigateTo('/cookie-policy/');
  };

  const handleNavigateToDisclaimer = () => {
    navigateTo('/disclaimer/');
  };

  const handleNavigateToPrivacyPolicy = () => {
    navigateTo('/privacy-policy/');
  };

  const handleNavigateToTerms = () => {
    navigateTo('/terms/');
  };

  const handleNavigateToComparison = () => {
    navigateTo('/comparison/');
  };

  // Open search modal with an optional search term
  const handleOpenSearchWithQuery = (query: string) => {
    setSearchInitialQuery(query);
    setSearchOpen(true);
  };

  // Quick launch default workbench (RLC Resonant Circuit dedicated page)
  const handleQuickLaunch = () => {
    handleLaunchSimulator(FEATURED_ELECTRICAL_SIMULATORS[0]);
  };

  const handleOpenTopic = (topic: string) => {
    handleOpenSearchWithQuery(topic);
  };

  const handleExploreForAudience = (persona: AudiencePersona) => {
    if (persona === 'engineers') {
      const el = document.getElementById('industrial-labs');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else if (persona === 'educators') {
      const el = document.getElementById('departments-hub');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      const el = document.getElementById('departments-hub');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Helper to find simulator by ID
  const activeSimulator =
    route.view === 'simulator' || route.view === 'embed'
      ? ALL_AVAILABLE_SIMULATORS.find((s) => s.id === route.simulatorId) || FEATURED_ELECTRICAL_SIMULATORS[0]
      : null;

  return (
    <ThemeProvider>
    <div
      className={`bg-[#080d16] text-slate-100 flex flex-col selection:bg-cyan-500/25 selection:text-cyan-200 w-full max-w-full overflow-x-clip ${
        route.view === 'embed'
          ? 'h-[100dvh] max-h-[100dvh] overflow-hidden'
          : 'min-h-screen'
      }`}
    >
      {/* Dynamic Schema.org JSON-LD Structured Data Injection for Head & Crawlers */}
      <JsonLd route={route} />

      {/* 1. Global Navigation Bar (omitted only in LMS embed iframe) */}
      {route.view !== 'embed' && (
        <Navbar
          onOpenSearch={() => {
            setSearchInitialQuery('');
            setSearchOpen(true);
          }}
          onQuickLaunch={handleQuickLaunch}
          onSelectDiscipline={(discId) => handleSelectDepartment(discId as DisciplineId)}
          onLaunchSimulator={(simId) => {
            const sim = ALL_AVAILABLE_SIMULATORS.find((s) => s.id === simId);
            if (sim) {
              handleLaunchSimulator(sim);
            } else {
              navigateTo(`/simulator/${simId}/`);
            }
          }}
          onGoHome={handleBackToHome}
          onNavigateToAbout={handleNavigateToAbout}
          onNavigateToContact={handleNavigateToContact}
        />
      )}

      {/* 2. Routing Views */}
      {route.view === 'home' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          {/* Hero with Dedicated Department Buttons & Quick Stage CTAs */}
          <Hero
            onSelectDepartment={handleSelectDepartment}
            onLaunchSimulator={handleLaunchSimulator}
          />

          {/* Interactive Profile & Stage Selector (Students vs Working Engineers vs Faculty) */}
          <PersonaStageSelector
            onSelectStage={(stage) => handleExploreForAudience(stage)}
          />

          {/* STAGE 2: Mission-Critical Industrial Simulation Suites (IEEE / IEC / NFPA Calibrated) */}
          <IndustrialLabsSection />

          {/* STAGE 1: Dedicated Engineering Departments Hub (Academic Fundamentals & University Labs) */}
          <HomeDepartmentsHub
            onSelectDepartment={handleSelectDepartment}
            onLaunchSimulator={handleLaunchSimulator}
          />

          {/* Educational & Trust Pillars */}
          <WhyInteractive />
          <HowItWorks />
          <AudiencePillars onExploreForAudience={handleExploreForAudience} />
          <TrustPrinciples />
          <HomeFaq />
        </main>
      )}

      <ErrorBoundary onResetHome={handleBackToHome}>
      <Suspense fallback={<RouteFallback />}>
      {route.view === 'department' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <DepartmentPage
            departmentId={route.departmentId}
            onBackToHome={handleBackToHome}
            onLaunchSimulator={handleLaunchSimulator}
            onSelectDepartment={handleSelectDepartment}
          />
        </main>
      )}

      {route.view === 'simulator' && activeSimulator && (
        <main className="flex-1 w-full max-w-full overflow-x-clip flex flex-col">
          <DedicatedSimulatorPage
            simulator={activeSimulator}
            onBackToDepartment={(deptId) => handleSelectDepartment(deptId)}
            onBackToHome={handleBackToHome}
            onSelectSimulator={handleLaunchSimulator}
          />
        </main>
      )}

      {/* Embedded Iframe View for University LMS (Canvas, Moodle, Blackboard) */}
      {route.view === 'embed' && activeSimulator && (
        <div className="flex-1 min-h-0 h-full w-full max-w-full overflow-hidden flex flex-col bg-[#070b12]">
          <DedicatedSimulatorPage
            simulator={activeSimulator}
            isEmbed
            onBackToDepartment={(deptId) => handleSelectDepartment(deptId)}
            onBackToHome={handleBackToHome}
            onSelectSimulator={handleLaunchSimulator}
          />
        </div>
      )}

      {/* Dedicated Full-Scale Industrial Lab Workbench */}
      {route.view === 'lab' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <DedicatedLabPage
            labId={route.labId}
            onBack={handleBackToHome}
          />
        </main>
      )}

      {/* Dedicated World-Class Independent Pages */}
      {route.view === 'contact' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <ContactPage onBackToHome={handleBackToHome} />
        </main>
      )}

      {route.view === 'about' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <AboutPage 
            onBackToHome={handleBackToHome} 
            onNavigateToContact={handleNavigateToContact} 
          />
        </main>
      )}

      {route.view === 'cookie-policy' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <CookiePolicyPage 
            onBackToHome={handleBackToHome} 
            onNavigateToPrivacy={handleNavigateToPrivacyPolicy}
            onNavigateToContact={handleNavigateToContact} 
          />
        </main>
      )}

      {route.view === 'disclaimer' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <DisclaimerPage 
            onBackToHome={handleBackToHome} 
            onNavigateToTerms={handleNavigateToTerms}
            onNavigateToContact={handleNavigateToContact} 
          />
        </main>
      )}

      {route.view === 'privacy-policy' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <PrivacyPolicyPage 
            onBackToHome={handleBackToHome} 
            onNavigateToCookiePolicy={handleNavigateToCookiePolicy}
            onNavigateToContact={handleNavigateToContact} 
          />
        </main>
      )}

      {route.view === 'terms' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <TermsPage 
            onBackToHome={handleBackToHome} 
            onNavigateToDisclaimer={handleNavigateToDisclaimer}
            onNavigateToContact={handleNavigateToContact} 
          />
        </main>
      )}

      {/* Engineering Simulator Comparison Page */}
      {route.view === 'comparison' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <ComparisonPage
            onBackToHome={handleBackToHome}
            onSelectDepartment={handleSelectDepartment}
            onSelectSimulator={handleLaunchSimulator}
          />
        </main>
      )}

      {/* Branded 404 Page for Unknown Routes */}
      {route.view === 'not-found' && (
        <main className="flex-1 w-full max-w-full overflow-x-clip">
          <NotFoundPage
            attemptedPath={route.attemptedPath}
            onGoHome={handleBackToHome}
            onOpenSearch={() => {
              setSearchInitialQuery('');
              setSearchOpen(true);
            }}
            onSelectSimulator={handleLaunchSimulator}
            onSelectDepartment={handleSelectDepartment}
          />
        </main>
      )}
      </Suspense>
      </ErrorBoundary>

      {/* 3. Global Engineering Search Modal */}
      <SearchModal
        isOpen={searchOpen}
        initialQuery={searchInitialQuery}
        onClose={() => setSearchOpen(false)}
        onSelectSimulator={(sim) => {
          setSearchOpen(false);
          handleLaunchSimulator(sim);
        }}
      />

      {/* 4. Global Footer with all compliance & legal links */}
      {route.view !== 'embed' && (
        <Footer
          onSelectDiscipline={(discId) => handleSelectDepartment(discId as DisciplineId)}
          onOpenTopic={handleOpenTopic}
          onGoHome={handleBackToHome}
          onNavigateToAbout={handleNavigateToAbout}
          onNavigateToContact={handleNavigateToContact}
          onNavigateToCookiePolicy={handleNavigateToCookiePolicy}
          onNavigateToDisclaimer={handleNavigateToDisclaimer}
          onNavigateToPrivacyPolicy={handleNavigateToPrivacyPolicy}
          onNavigateToTerms={handleNavigateToTerms}
          onNavigateToComparison={handleNavigateToComparison}
        />
      )}

      {/* 5. Non-intrusive Cookie Consent Banner (suppressed in LMS embed) */}
      {route.view !== 'embed' && (
        <CookieBanner onNavigateToCookiePolicy={handleNavigateToCookiePolicy} />
      )}

      {/* 6. Offline Resilience Notice */}
      <NetworkStatusBanner />
    </div>
    </ThemeProvider>
  );
}
