import React from 'react';
import { StoreProvider } from './context/StoreContext';
import { ChromeBackgroundWatermark } from './components/ChromeBackgroundWatermark';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Header } from './components/Header';
import { NavDrawer } from './components/NavDrawer';
import { HeroSection } from './components/HeroSection';
import { DontMissCarousel } from './components/DontMissCarousel';
import { CatalogSection } from './components/CatalogSection';
import { TrustStrip } from './components/TrustStrip';
import { Footer } from './components/Footer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { SearchOverlay } from './components/SearchOverlay';
import { PolicyModal } from './components/PolicyModal';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { ToastContainer } from './components/ToastContainer';
import { AdminPanel } from './components/AdminPanel';

function AppShell() {
  return (
    <div className="relative min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Subtle animated chrome De3bs watermark drifting behind the entire site */}
      <ChromeBackgroundWatermark />

      <div className="relative z-10">
        <AnnouncementBar />
        <Header />
        <main>
          <HeroSection />
          <CatalogSection />
          <DontMissCarousel />
          <TrustStrip />
        </main>
        <Footer />
      </div>

      {/* Overlays & Drawers */}
      <NavDrawer />
      <SearchOverlay />
      <ProductDetailModal />
      <CartDrawer />
      <PolicyModal />
      <AdminPanel />
      <FloatingWhatsApp />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
