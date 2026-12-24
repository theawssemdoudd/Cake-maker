import { ShoppingBag } from 'lucide-react';
import type { AppView } from '../types/cake';

interface HeaderProps {
  view: AppView;
  cartCount: number;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenCart: () => void;
}

export function Header({ view, cartCount, onNavigate, onOpenCart }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 h-16 bg-white border-b border-[#E3E2E8]">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 md:gap-8 px-4 sm:px-6 lg:px-10">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-2xl font-bold tracking-tight text-[#17141A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          دار غاناش
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="التنقل الرئيسي" className="flex items-center gap-4 sm:gap-7 text-sm font-medium text-[#5C5763]">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`hidden sm:inline-block py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'home'
                ? 'text-[#17141A] border-b border-[#6B1D3A]'
                : 'hover:text-[#17141A]'
            }`}
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'studio'
                ? 'text-[#6B1D3A] font-semibold border-b border-[#6B1D3A]'
                : 'hover:text-[#17141A]'
            }`}
          >
            صمّم كعكتك
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home', 'catalog')}
            className="py-1 transition-colors hover:text-[#17141A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            المتجر
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home', 'story')}
            className="hidden md:inline-block py-1 transition-colors hover:text-[#17141A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            قصتنا
          </button>
        </nav>

        {/* Zone 3: Single primary action (shopping bag) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B1D3A] px-4 text-sm font-medium text-white transition-colors hover:bg-[#53152C] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>السلة</span>
            {cartCount > 0 && (
              <span className="tabular-nums text-white/90">({cartCount})</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
