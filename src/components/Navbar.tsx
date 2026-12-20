import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppPage =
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
}

export function Navbar({ activePage, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; page: AppPage; sectionId?: string }> = [
    { label: 'Home', page: 'home' },
    { label: 'Cyber Threats', page: 'categories' },
    { label: 'Analyze', page: 'analyze' },
    { label: 'How It Works', page: 'home', sectionId: 'how-it-works' },
    { label: 'Awareness', page: 'awareness' },
  ];

  const handleLinkClick = (page: AppPage, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(page, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-500/15 bg-[#07111F]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Clean single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-display text-lg font-bold tracking-tight text-white transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Cyber Suraksha
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive =
              !item.sectionId &&
              (activePage === item.page ||
                (item.page === 'categories' && activePage === 'example') ||
                (item.page === 'analyze' && activePage === 'report'));
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.page, item.sectionId)}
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
          <button
            type="button"
            onClick={() => handleLinkClick('admin')}
            className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
              activePage === 'admin'
                ? 'border-cyan-400 text-cyan-300'
                : 'border-transparent text-slate-300 hover:text-white hover:border-cyan-400/40'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('categories')}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#07111F] transition-all hover:bg-cyan-300 hover:shadow-[0_0_20px_rgba(0,229,255,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Get Started
          </button>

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
                onClick={() => handleLinkClick(item.page, item.sectionId)}
                className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-300 min-h-[44px]"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleLinkClick('admin')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-300 min-h-[44px]"
            >
              Admin Console
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('categories')}
              className="mt-2 w-full rounded-lg bg-cyan-400 px-4 py-2.5 text-center text-sm font-semibold text-[#07111F] min-h-[44px]"
            >
              Get Started
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
