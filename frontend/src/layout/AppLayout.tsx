import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { AssistantWidget } from '../assistant/AssistantWidget';
import { useAuth } from '../auth/AuthContext';
import { CityProvider } from '../discover/CityContext';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { BottomTabBar, MobileMenu, SubNav } from './SubNav';

export function AppLayout() {
  const { user } = useAuth();
  const { pathname, hash } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => setIsMenuOpen(false), [pathname]);

  // Client-side navigation does not jump to #anchors on its own, so links like /#stream do it here.
  useEffect(() => {
    if (!hash) return;
    const timer = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: 'start' }), 50);
    return () => window.clearTimeout(timer);
  }, [hash, pathname]);

  return (
    <CityProvider>
      <div className="flex min-h-screen flex-col">
        <header className="site-header sticky top-0 z-30">
          <Navbar isMenuOpen={isMenuOpen} onToggleMenu={() => setIsMenuOpen((isOpen) => !isOpen)} />
          <SubNav />
          {isMenuOpen && <MobileMenu onNavigate={() => setIsMenuOpen(false)} />}
        </header>
        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-5 sm:px-6">
          <Outlet />
        </main>
        <Footer />
        <BottomTabBar />
        {/* The full assistant page has its own chat, so the corner widget stays out of the way there. */}
        {user && pathname !== '/assistant' && <AssistantWidget />}
      </div>
    </CityProvider>
  );
}
