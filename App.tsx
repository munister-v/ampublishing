
import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/Toast';
import { CookieConsent, RegionModal, AgeGateModal } from './components/Modals';
import { DevTools } from './components/DevTools';
import { SnowFall } from './components/Festive';
import { SEO } from './components/SEO';
import { AppProvider, useApp } from './AppContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminErrorBoundary } from './components/AdminErrorBoundary';
import { analytics } from './services/analytics'; // Import Analytics
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductPage } from './pages/ProductPage';
import { ServiceOrderPage } from './pages/ServiceOrderPage';
import { ServicesPage } from './pages/ServicesPage';
import { TrackingPage } from './pages/TrackingPage';
import { AuthorsPage, AboutPage, MediaPage, PrivacyPage, ImpressumPage, TermsPage, OurAuthorsPage, NewsPage } from './pages/StaticPages';
import { NotFoundPage } from './pages/NotFoundPage';
import { WhereToBuyPage } from './pages/WhereToBuyPage';
// Heavy, rarely-visited screens load on demand so readers don't download the
// whole CMS (≈half the bundle) just to open a book page.
const LoginPage = lazy(() => import('./pages/LoginPage').then(m => ({ default: m.LoginPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));
const RadioPage = lazy(() => import('./pages/RadioPage').then(m => ({ default: m.RadioPage })));
const RadioAdminPage = lazy(() => import('./pages/RadioAdminPage').then(m => ({ default: m.RadioAdminPage })));
const CommunitiesPage = lazy(() => import('./pages/CommunitiesPage').then(m => ({ default: m.CommunitiesPage })));

const RouteFallback: React.FC = () => (
  <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading">
    <span className="h-8 w-8 animate-spin rounded-full border-2 border-primary/15 border-t-accent" />
  </div>
);
import { SHOPIFY_STORE_URL } from './utils/purchaseLinks';

// --- App Content with Routing ---

const ShopifyRedirect: React.FC = () => {
  useEffect(() => {
    window.location.replace(SHOPIFY_STORE_URL);
  }, []);

  return null;
};

const AppContent: React.FC = () => {
  const location = useLocation();
  const { 
    toasts, removeToast, 
    showRegionModal, setShowRegionModal, setRegionById,
    showAgeModal, handleAgeConfirm, handleAgeDeny,
    isAdmin
  } = useApp();

  // 1. Scroll to top on route change
  // 2. Track Page View
  useEffect(() => {
    window.scrollTo(0, 0);
    analytics.pageView(location.pathname);
  }, [location.pathname]);

  // Hide standard Header/Footer on Admin pages
  const isAdminRoute = location.pathname.startsWith('/admin') || location.pathname === '/login' || location.pathname.startsWith('/radio/admin');

  return (
    <div className="flex flex-col min-h-dvh font-sans text-primary">
      <SEO />
      {!isAdminRoute && <Header />}
      {!isAdminRoute && <SnowFall />}
      
      <main key={location.pathname} className="flex-1 relative z-10 page-enter">
        <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<CatalogPage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/cart" element={<ShopifyRedirect />} />
          <Route path="/checkout" element={<ShopifyRedirect />} />
          
          <Route path="/where-to-buy" element={<WhereToBuyPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/order" element={<ServiceOrderPage />} />
          <Route path="/tracking" element={<TrackingPage />} />

          <Route path="/radio" element={<RadioPage />} />
          <Route path="/radio/admin" element={<RadioAdminPage />} />

          <Route path="/authors" element={<AuthorsPage />} />
          <Route path="/our-authors" element={<OurAuthorsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/media" element={<MediaPage />} />
          <Route path="/communities" element={<CommunitiesPage />} />
          <Route path="/news/:id" element={<NewsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/impressum" element={<ImpressumPage />} />
          <Route path="/terms" element={<TermsPage />} />
          
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Admin Routes */}
          <Route path="/admin" element={
            <ProtectedRoute>
              <AdminErrorBoundary><AdminPage /></AdminErrorBoundary>
            </ProtectedRoute>
          } />
          
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </main>

      {!isAdminRoute && <Footer />}
      
      {/* Global Overlays */}
      {!isAdminRoute && <CookieConsent />}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      
      {!isAdminRoute && (
        <RegionModal 
          isOpen={showRegionModal} 
          onClose={() => setShowRegionModal(false)}
          onSelect={setRegionById}
        />
      )}
      
      <AgeGateModal 
        isOpen={showAgeModal}
        onConfirm={handleAgeConfirm}
        onDeny={handleAgeDeny}
      />
      <DevTools /> 
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App;
