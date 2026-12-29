import { useState } from 'react';
import { ArrowRight, Download, FilePlus2, FolderUp, Plus } from 'lucide-react';
import type { DashboardCounts, NavSection } from '../types/models';
import type { RecentChangeItem } from '../db/database';
import type { McpInfoPayload } from '../hooks/useStudioData';

const HERO_IMAGE_PATH = '/src/assets/images/studio_arch_banner_1798344776913.jpg';

interface DashboardPageProps {
  counts: DashboardCounts;
  recentChanges: RecentChangeItem[];
  mcpInfo: McpInfoPayload | null;
  onNavigate: (section: NavSection) => void;
  onQuickAction: (
    action: 'new-skill' | 'new-reference' | 'new-scene' | 'import-skill' | 'export-skills' | 'export-backup'
  ) => void;
}

export function DashboardPage({
  counts,
  recentChanges,
  mcpInfo,
  onNavigate,
  onQuickAction,
}: DashboardPageProps) {
  const [imageError, setImageError] = useState(false);

  const statItems = [
    { label: 'Total Skills', value: counts.totalSkills, target: 'skills' as NavSection },
    { label: 'Enabled Skills', value: counts.enabledSkills, target: 'skills' as NavSection },
    { label: 'Historical References', value: counts.historicalReferences, target: 'knowledge' as NavSection },
    { label: 'Scene Templates', value: counts.sceneTemplates, target: 'scenes' as NavSection },
    { label: 'Character Profiles', value: counts.characterProfiles, target: 'characters' as NavSection },
    { label: 'Environment Profiles', value: counts.environmentProfiles, target: 'cities' as NavSection },
    { label: 'MCP Tools', value: mcpInfo?.tools.length ?? 0, target: 'mcp' as NavSection },
  ];

  return (
    <div className="space-y-8">
      {/* Atmospheric Hero Banner */}
      <section className="relative overflow-hidden rounded-lg border border-border-subtle bg-surface">
        {!imageError ? (
          <img
            src={HERO_IMAGE_PATH}
            alt="Carved stone courtyard arcade at twilight with antique brass lanterns"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1d2827] via-surface to-[#1f1a12]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#11110f]/95 via-[#11110f]/80 to-[#11110f]/45" />

        <div className="relative px-6 py-8 sm:px-8 sm:py-10">
          <p className="text-xs font-medium tracking-wide text-gold">
            Personal Research & Production Toolkit
          </p>
          <h1 className="mt-2 max-w-2xl text-3xl font-semibold leading-tight text-sand-primary sm:text-4xl [text-wrap:balance]">
            Historical Islamic World Studio
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-sand-secondary">
            Organize verified historical references, period-separated architecture, reusable scene
            specifications, and Agent Skills ready for export to external MCP clients.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onQuickAction('new-skill')}
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-2 rounded-md bg-gold px-4 py-2 text-xs font-semibold text-[#14130f] transition-colors hover:bg-gold-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Create New Skill
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mcp')}
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-2 rounded-md border border-border-strong bg-[#11110f]/75 px-4 py-2 text-xs font-medium text-sand-primary transition-colors hover:bg-surface-hover"
            >
              Explore MCP Endpoint
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Live IndexedDB & MCP Metrics Grid */}
      <section aria-labelledby="dashboard-metrics-heading">
        <div className="mb-3 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 id="dashboard-metrics-heading" className="text-xl font-semibold text-sand-primary whitespace-nowrap">
            Studio Inventory
          </h2>
          <span className="text-xs text-sand-muted">
            Live IndexedDB counts · Packaged MCP tools
          </span>
        </div>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border-subtle bg-border-subtle sm:grid-cols-4 lg:grid-cols-7">
          {statItems.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.target)}
              className={`group flex flex-col items-start justify-between bg-surface p-4 text-left transition-colors hover:bg-surface-hover ${
                idx === statItems.length - 1 ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              <span className="text-[11px] leading-snug text-sand-muted group-hover:text-sand-secondary">
                {item.label}
              </span>
              <span className="mt-3 font-mono text-2xl font-medium tabular-nums text-sand-primary">
                {item.value}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Quick Actions + Recent Changes */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="mb-3 text-xl font-semibold text-sand-primary">Quick Actions</h2>
          <div className="divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-surface">
            <button
              type="button"
              onClick={() => onQuickAction('new-skill')}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-sand-primary transition-colors hover:bg-surface-hover"
            >
              <span className="inline-flex items-center gap-2.5">
                <FilePlus2 className="h-4 w-4 text-gold" />
                Create New Skill
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-sand-muted" />
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('new-reference')}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-sand-primary transition-colors hover:bg-surface-hover"
            >
              <span className="inline-flex items-center gap-2.5">
                <Plus className="h-4 w-4 text-teal-text" />
                Add Historical Reference
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-sand-muted" />
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('new-scene')}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-sand-primary transition-colors hover:bg-surface-hover"
            >
              <span className="inline-flex items-center gap-2.5">
                <Plus className="h-4 w-4 text-gold" />
                Create Scene Template
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-sand-muted" />
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('import-skill')}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-sand-primary transition-colors hover:bg-surface-hover"
            >
              <span className="inline-flex items-center gap-2.5">
                <FolderUp className="h-4 w-4 text-sand-secondary" />
                Import Skill (SKILL.md)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-sand-muted" />
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('export-skills')}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-sand-primary transition-colors hover:bg-surface-hover"
            >
              <span className="inline-flex items-center gap-2.5">
                <Download className="h-4 w-4 text-sand-secondary" />
                Export Skill Package (ZIP)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-sand-muted" />
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('export-backup')}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm text-sand-primary transition-colors hover:bg-surface-hover"
            >
              <span className="inline-flex items-center gap-2.5">
                <Download className="h-4 w-4 text-teal-text" />
                Export Full Backup (JSON)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-sand-muted" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-xl font-semibold text-sand-primary">Recent Changes</h2>
            <span className="text-xs text-sand-muted">Ordered by last update</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface">
            {recentChanges.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-sand-muted">
                No records found in local storage yet. Create a skill or historical reference to begin.
              </div>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {recentChanges.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-sand-primary">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-xs text-sand-muted">
                        <span>{item.type}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.meta}</span>
                      </div>
                    </div>
                    <time
                      dateTime={item.updatedAt}
                      className="shrink-0 font-mono text-[11px] tabular-nums text-sand-muted"
                    >
                      {new Date(item.updatedAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Architectural Integrity Summary */}
      <section className="grid grid-cols-1 gap-6 border-t border-border-subtle pt-6 sm:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold text-sand-primary">Local-First Authority</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-sand-secondary">
            Your browser IndexedDB database is the sole authoritative store for personal skills,
            historical notes, scenes, and project memory. Export JSON backups or ZIP skill packages
            to transfer work to external AI clients.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-sand-primary">Historical & Respectful Standards</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-sand-secondary">
            Periods remain strictly separated—never mixing 7th-century Hijazi materials with later
            medieval styles. Prophet Muhammad ﷺ is never visually depicted, and fictional quotations
            are never attributed to him.
          </p>
        </div>
      </section>
    </div>
  );
}
