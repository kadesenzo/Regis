import { MessageCircle, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { ServiceRequestForm } from './components/ServiceRequestForm.tsx';
import { signOutFirebase } from './lib/firebase.ts';
import { buildWhatsAppLink } from './lib/format.ts';
import { AdminPanel } from './pages/AdminPanel.tsx';
import {
  AboutPage,
  AssistancePage,
  CatalogPage,
  ContactFaqPage,
  HomePage,
  PartsAfterSalesPage,
  VehicleDetailPage,
} from './pages/PublicPages.tsx';
import type { AuthUser, StoreSettingsRecord, VehicleRecord } from './types.ts';

export default function App() {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [settings, setSettings] = useState<StoreSettingsRecord | null>(null);
  const [featuredVehicles, setFeaturedVehicles] = useState<VehicleRecord[]>([]);
  const [bootLoading, setBootLoading] = useState(true);
  const [quoteModalVehicle, setQuoteModalVehicle] = useState<VehicleRecord | 'general' | null>(null);

  // Admin auth held safely in React memory only
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadBootstrap = useCallback(async () => {
    setBootLoading(true);
    try {
      const res = await fetch('/api/public/bootstrap');
      const data = await res.json();
      if (res.ok) {
        if (data.settings) setSettings(data.settings);
        setFeaturedVehicles(data.featuredVehicles || []);
      }
    } catch {
      // Keep graceful defaults when offline
    } finally {
      setBootLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const handleOpenQuote = (vehicle?: VehicleRecord) => {
    setQuoteModalVehicle(vehicle ?? 'general');
  };

  if (path.startsWith('/painel')) {
    return (
      <AdminPanel
        authToken={authToken}
        authUser={authUser}
        onAuthenticated={(token, user) => {
          setAuthToken(token);
          setAuthUser(user);
        }}
        onLogout={() => {
          setAuthToken(null);
          setAuthUser(null);
          signOutFirebase().catch(() => undefined);
        }}
        onNavigate={(next) => {
          navigate(next);
          if (!next.startsWith('/painel')) {
            loadBootstrap();
          }
        }}
        onSettingsUpdated={(updated) => setSettings(updated)}
      />
    );
  }

  const floatingWa = buildWhatsAppLink(
    settings?.whatsappNumber ?? '',
    'Olá! Vim pelo site da REGIS MOBI e preciso de atendimento.',
  );

  let content: React.ReactNode;
  if (path === '/catalogo') {
    content = (
      <CatalogPage
        settings={settings}
        onNavigate={navigate}
        onQuoteVehicle={handleOpenQuote}
      />
    );
  } else if (path.startsWith('/veiculo/')) {
    const slug = path.replace('/veiculo/', '').split('/')[0] || '';
    content = (
      <VehicleDetailPage
        slug={slug}
        settings={settings}
        onNavigate={navigate}
        onQuoteVehicle={handleOpenQuote}
      />
    );
  } else if (path === '/assistencia') {
    content = <AssistancePage settings={settings} />;
  } else if (path === '/pecas-pos-venda') {
    content = <PartsAfterSalesPage settings={settings} onNavigate={navigate} />;
  } else if (path === '/sobre') {
    content = <AboutPage settings={settings} onNavigate={navigate} />;
  } else if (path === '/contato') {
    content = <ContactFaqPage settings={settings} />;
  } else {
    content = (
      <HomePage
        settings={settings}
        featuredVehicles={featuredVehicles}
        loading={bootLoading}
        onNavigate={navigate}
        onQuoteVehicle={handleOpenQuote}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar
        currentPath={path}
        onNavigate={navigate}
        settings={settings}
        onOpenQuote={() => handleOpenQuote()}
      />

      <main key={path} className="animate-ios-in flex-1">
        {content}
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      {/* Compact Floating WhatsApp / Quote Button */}
      {floatingWa ? (
        <a
          href={floatingWa}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Falar no WhatsApp"
          className="liquid-glass-yellow ios-press fixed bottom-4 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full px-5 text-xs font-bold text-zinc-950 hover:scale-105 hover:bg-yellow-300"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      ) : (
        <button
          type="button"
          onClick={() => handleOpenQuote()}
          aria-label="Solicitar atendimento"
          className="liquid-glass-yellow ios-press fixed bottom-4 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full px-5 text-xs font-bold text-zinc-950 hover:scale-105 hover:bg-yellow-300 cursor-pointer"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">Orçamento</span>
        </button>
      )}

      {/* Quote Modal */}
      {quoteModalVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="liquid-glass-light animate-ios-sheet relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl p-4">
            <button
              type="button"
              onClick={() => setQuoteModalVehicle(null)}
              aria-label="Fechar janela de orçamento"
              className="ios-press absolute right-5 top-5 z-10 rounded-full bg-white/80 p-2 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            {(() => {
              const directWa = buildWhatsAppLink(
                settings?.whatsappNumber ?? '',
                quoteModalVehicle === 'general'
                  ? 'Olá! Gostaria de solicitar um orçamento na REGIS MOBI.'
                  : `Olá! Gostaria de solicitar um orçamento para ${quoteModalVehicle.name} (${quoteModalVehicle.model}).`,
              );
              if (!directWa) return null;
              return (
                <div className="mb-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 pr-10">
                  <p className="text-xs font-semibold text-zinc-900">Atendimento rápido</p>
                  <a
                    href={directWa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-yellow-300"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Conversar agora no WhatsApp
                  </a>
                </div>
              );
            })()}
            <ServiceRequestForm
              initialServiceType="Orçamento de Veículo"
              initialVehicleModel={
                quoteModalVehicle === 'general' ? '' : quoteModalVehicle.name
              }
              title="Solicitar Orçamento"
              subtitle="Envie seu contato e o modelo de interesse. Nossa equipe retorna pelo WhatsApp."
            />
          </div>
        </div>
      )}
    </div>
  );
}
