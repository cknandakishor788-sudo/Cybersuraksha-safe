import { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';

export type AppPage =
  | 'dashboard'
  | 'home'
  | 'categories'
  | 'example'
  | 'analyze'
  | 'report'
  | 'awareness'
  | 'admin';

interface NavbarProps {
  activePage: AppPage;
  onNavigate: (page: AppPage, sectionId?: string) => void;
  onLogout?: () => void;
}

export function Navbar({ activePage, onNavigate, onLogout }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; page: AppPage }> = [
    { label: 'Dashboard', page: 'dashboard' },
    { label: 'Analyze', page: 'analyze' },
    { label: 'Cyber Threats', page: 'categories' },
    { label: 'Awareness', page: 'awareness' },
    { label: 'Admin', page: 'admin' },
  ];

  const handleLinkClick = (page: AppPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-500/15 bg-[#07111F]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Clean single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('dashboard')}
          className="font-display text-lg font-bold tracking-tight text-white transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Cyber Suraksha
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive =
              activePage === item.page ||
              (item.page === 'categories' && activePage === 'example') ||
              (item.page === 'analyze' && activePage === 'report');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.page)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  isActive
                    ? 'border-cyan-400 text-cyan-300'
                    : 'border-transparent text-slate-300 hover:text-white hover:border-cyan-400/40'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {onLogout ? (
            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-400/35 bg-[#0D1B2A] px-4 py-2 text-sm font-semibold text-cyan-200 transition-colors hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleLinkClick('analyze')}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#07111F] transition-all hover:bg-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Quick Scan
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-700 p-2 text-slate-200 hover:border-cyan-400/50 hover:text-white min-h-[40px] min-w-[40px]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-cyan-500/15 bg-[#0D1B2A] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.page)}
                className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-300 min-h-[44px]"
              >
                {item.label}
              </button>
            ))}
            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="mt-2 w-full rounded-lg border border-rose-500/40 px-4 py-2.5 text-center text-sm font-semibold text-rose-200 min-h-[44px]"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
