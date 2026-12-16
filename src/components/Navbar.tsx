import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { StoreSettingsRecord } from '../types.ts';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  settings: StoreSettingsRecord | null;
  onOpenQuote: () => void;
}

const NAV_LINKS = [
  { label: 'Catálogo', path: '/catalogo' },
  { label: 'Assistência', path: '/assistencia' },
  { label: 'Peças e Pós-Venda', path: '/pecas-pos-venda' },
  { label: 'Sobre', path: '/sobre' },
  { label: 'Contato', path: '/contato' },
];

export function Navbar({ currentPath, onNavigate, settings, onOpenQuote }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-2.5 z-40 px-3 sm:px-6 lg:px-8">
      <div className="liquid-glass-light mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 rounded-2xl px-4 sm:px-5">
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="ios-press flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-500 cursor-pointer"
          aria-label="REGIS MOBI Página Inicial"
        >
          {settings?.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt="REGIS MOBI"
              referrerPolicy="no-referrer"
              className="h-8 w-auto max-w-[140px] object-contain"
            />
          ) : (
            <span className="inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-zinc-950">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-zinc-950 text-xs font-black text-yellow-400 shadow-sm">
                RM
                <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-fuchsia-500" />
              </span>
              <span>REGIS MOBI</span>
            </span>
          )}
        </button>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Navegação principal">
          {NAV_LINKS.map((item) => {
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`ios-press text-sm font-medium whitespace-nowrap shrink-0 rounded-full px-3 py-1.5 cursor-pointer ${
                  active
                    ? 'bg-zinc-950 text-white shadow-sm'
                    : 'text-zinc-700 hover:bg-zinc-950/5 hover:text-zinc-950'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenQuote}
            className="liquid-glass-yellow ios-press hidden sm:inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-yellow-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Solicitar Orçamento
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="ios-press inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200/80 bg-white/70 text-zinc-900 md:hidden cursor-pointer"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="liquid-glass-light animate-ios-sheet mx-auto mt-2 max-w-7xl rounded-2xl p-3 md:hidden">
          <nav className="flex flex-col gap-1.5" aria-label="Menu móvel">
            <button
              type="button"
              onClick={() => handleNav('/')}
              className={`ios-press rounded-xl px-3.5 py-2.5 text-left text-sm font-medium ${
                currentPath === '/' ? 'bg-zinc-950 text-white' : 'text-zinc-800 hover:bg-zinc-100/70'
              }`}
            >
              Início
            </button>
            {NAV_LINKS.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`ios-press rounded-xl px-3.5 py-2.5 text-left text-sm font-medium ${
                  currentPath === item.path
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-800 hover:bg-zinc-100/70'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenQuote();
              }}
              className="liquid-glass-yellow ios-press mt-1 rounded-xl px-4 py-2.5 text-center text-sm font-bold text-zinc-950"
            >
              Solicitar Orçamento
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
