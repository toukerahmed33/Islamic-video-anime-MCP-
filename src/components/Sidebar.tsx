import type { ComponentType } from 'react';
import {
  Aperture,
  AudioLines,
  BookOpen,
  Building2,
  Camera,
  Clapperboard,
  Clock3,
  Database,
  FileCode2,
  Film,
  GitBranch,
  Layers,
  LayoutDashboard,
  MessageSquareText,
  Palette,
  Plug,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/models';

export interface NavItemConfig {
  id: NavSection;
  label: string;
  group: 'Core Studio' | 'Historical Archives' | 'Production Templates' | 'Integration & Data';
  icon: ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Core Studio', icon: LayoutDashboard },
  { id: 'motion-studio', label: 'Motion Studio', group: 'Core Studio', icon: Film },
  { id: 'skills', label: 'Skills Library', group: 'Core Studio', icon: FileCode2 },
  { id: 'workflows', label: 'Workflows', group: 'Core Studio', icon: GitBranch },
  { id: 'knowledge', label: 'Historical Knowledge', group: 'Historical Archives', icon: BookOpen },
  { id: 'timeline', label: 'Historical Timeline', group: 'Historical Archives', icon: Clock3 },
  { id: 'cities', label: 'City & Architecture', group: 'Historical Archives', icon: Building2 },
  { id: 'characters', label: 'Character & Costume', group: 'Historical Archives', icon: Users },
  { id: 'visual-studio', label: 'Visual Studio', group: 'Production Templates', icon: Palette },
  { id: 'scene-builder', label: 'Scene Builder', group: 'Production Templates', icon: Film },
  { id: 'cinema-audio', label: 'Cinema & Audio', group: 'Production Templates', icon: Aperture },
  { id: 'scenes', label: 'Scene Templates', group: 'Production Templates', icon: Clapperboard },
  { id: 'cinematography', label: 'Cinematography', group: 'Production Templates', icon: Camera },
  { id: 'audio', label: 'Audio & Editing', group: 'Production Templates', icon: AudioLines },
  { id: 'prompts', label: 'Prompt Library', group: 'Production Templates', icon: MessageSquareText },
  { id: 'memory-system', label: 'Memory & Continuity', group: 'Integration & Data', icon: Layers },
  { id: 'memory', label: 'Project Memory', group: 'Integration & Data', icon: Database },
  { id: 'mcp', label: 'MCP Server', group: 'Integration & Data', icon: Plug },
  { id: 'settings', label: 'Settings & Backup', group: 'Integration & Data', icon: Settings },
];

const GROUPS: NavItemConfig['group'][] = [
  'Core Studio',
  'Historical Archives',
  'Production Templates',
  'Integration & Data',
];

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ activeSection, onSelect, mobileOpen, onCloseMobile }: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-[#141411] border-r border-border-subtle">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border-subtle">
        <div className="min-w-0">
          <div className="font-editorial text-xl font-semibold tracking-wide text-sand-primary whitespace-nowrap">
            HIWS Studio
          </div>
          <div className="text-[11px] text-sand-muted truncate">
            Personal MCP Toolkit
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden rounded p-1.5 text-sand-muted hover:bg-surface-hover hover:text-sand-primary"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="studio-scroll flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main Navigation">
        {GROUPS.map((group) => (
          <div key={group}>
            <div className="px-2.5 pb-1.5 text-[11px] font-medium tracking-wider text-sand-muted">
              {group}
            </div>
            <ul className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item.id);
                        onCloseMobile();
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-gold-soft text-gold font-medium'
                          : 'text-sand-secondary hover:bg-surface-hover hover:text-sand-primary'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 opacity-85" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border-subtle px-5 py-3.5 text-[11px] text-sand-muted leading-relaxed">
        Local-first IndexedDB storage. Remote MCP serves packaged knowledge separately.
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <button
            type="button"
            aria-label="Dismiss navigation drawer"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/70"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
