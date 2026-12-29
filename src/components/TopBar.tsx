import { Menu } from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import type { NavSection } from '../types/models';

interface TopBarProps {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export function TopBar({ activeSection, onOpenMobileMenu, primaryAction }: TopBarProps) {
  const current = NAV_ITEMS.find((item) => item.id === activeSection);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border-subtle bg-[#11110f]/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border-subtle text-sand-secondary transition-colors hover:bg-surface-hover hover:text-sand-primary lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-sand-muted sm:inline whitespace-nowrap">HIWS</span>
          <span className="hidden text-sand-muted sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate font-medium text-sand-primary">
            {current?.label ?? 'Dashboard'}
          </span>
        </div>
      </div>

      {primaryAction && (
        <button
          type="button"
          onClick={primaryAction.onClick}
          className="whitespace-nowrap shrink-0 rounded-md bg-gold px-4 py-1.5 text-xs font-semibold text-[#14130f] transition-colors hover:bg-gold-hover"
        >
          {primaryAction.label}
        </button>
      )}
    </header>
  );
}
