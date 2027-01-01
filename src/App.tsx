import { lazy, Suspense, useState } from 'react';
import { X } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { useStudioData } from './hooks/useStudioData';
import { DashboardPage } from './pages/DashboardPage';
import { db } from './db/database';
import { createFullBackupBundle } from './services/backupService';
import { exportSkillsZip, triggerFileDownload } from './services/skillMarkdown';
import type { NavSection } from './types/models';

const MotionStudioPage = lazy(() => import('./pages/MotionStudioPage').then((m) => ({ default: m.MotionStudioPage })));
const SkillsPage = lazy(() => import('./pages/SkillsPage').then((m) => ({ default: m.SkillsPage })));
const KnowledgePage = lazy(() => import('./pages/KnowledgePage').then((m) => ({ default: m.KnowledgePage })));
const TimelinePage = lazy(() => import('./pages/TimelinePage').then((m) => ({ default: m.TimelinePage })));
const CitiesPage = lazy(() => import('./pages/CitiesPage').then((m) => ({ default: m.CitiesPage })));
const CharactersPage = lazy(() => import('./pages/CharactersPage').then((m) => ({ default: m.CharactersPage })));
const VisualStudioPage = lazy(() => import('./pages/VisualStudioPage').then((m) => ({ default: m.VisualStudioPage })));
const SceneBuilderPage = lazy(() => import('./pages/SceneBuilderPage').then((m) => ({ default: m.SceneBuilderPage })));
const CinemaAudioPage = lazy(() => import('./pages/CinemaAudioPage').then((m) => ({ default: m.CinemaAudioPage })));
const ScenesPage = lazy(() => import('./pages/ScenesPage').then((m) => ({ default: m.ScenesPage })));
const TemplateLibraryPage = lazy(() => import('./pages/TemplateLibraryPage').then((m) => ({ default: m.TemplateLibraryPage })));
const MemorySystemPage = lazy(() => import('./pages/MemorySystemPage').then((m) => ({ default: m.MemorySystemPage })));
const MemoryPage = lazy(() => import('./pages/MemoryPage').then((m) => ({ default: m.MemoryPage })));
const McpServerPage = lazy(() => import('./pages/McpServerPage').then((m) => ({ default: m.McpServerPage })));
const WorkflowsPage = lazy(() => import('./pages/WorkflowsPage').then((m) => ({ default: m.WorkflowsPage })));
const SettingsBackupPage = lazy(() => import('./pages/SettingsBackupPage').then((m) => ({ default: m.SettingsBackupPage })));

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingSkillAction, setPendingSkillAction] = useState<'create' | 'import' | null>(null);
  const [pendingKnowledgeAction, setPendingKnowledgeAction] = useState<'create' | null>(null);
  const [pendingSceneAction, setPendingSceneAction] = useState<'create' | null>(null);

  const {
    ready,
    error,
    counts,
    recentChanges,
    mcpInfo,
    mcpError,
    revision,
    toasts,
    notify,
    dismissToast,
    bumpRevision,
    fetchMcpInfo,
  } = useStudioData();

  const handleQuickAction = async (
    action: 'new-skill' | 'new-reference' | 'new-scene' | 'import-skill' | 'export-skills' | 'export-backup'
  ) => {
    switch (action) {
      case 'new-skill':
        setPendingSkillAction('create');
        setActiveSection('skills');
        break;
      case 'import-skill':
        setPendingSkillAction('import');
        setActiveSection('skills');
        break;
      case 'new-reference':
        setPendingKnowledgeAction('create');
        setActiveSection('knowledge');
        break;
      case 'new-scene':
        setPendingSceneAction('create');
        setActiveSection('scenes');
        break;
      case 'export-skills': {
        const skills = await db.skills.toArray();
        if (skills.length === 0) {
          notify('info', 'No skills available to export.');
          return;
        }
        const blob = await exportSkillsZip(skills);
        triggerFileDownload(blob, `hiws-skills-${new Date().toISOString().slice(0, 10)}.zip`, 'application/zip');
        notify('success', `Exported ${skills.length} skills as ZIP package.`);
        break;
      }
      case 'export-backup': {
        const bundle = await createFullBackupBundle();
        triggerFileDownload(
          JSON.stringify(bundle, null, 2),
          `hiws-full-backup-${new Date().toISOString().slice(0, 10)}.json`,
          'application/json'
        );
        notify('success', 'Exported full IndexedDB backup JSON.');
        break;
      }
    }
  };

  const renderPage = () => {
    if (error) {
      return (
        <div className="rounded-lg border border-danger/40 bg-danger-soft p-6 text-sm text-sand-primary">
          <h2 className="text-lg font-semibold">Local Database Unavailable</h2>
          <p className="mt-2 text-sand-secondary">{error}</p>
        </div>
      );
    }

    if (!ready) {
      return (
        <div className="flex min-h-[40vh] items-center justify-center text-sm text-sand-muted">
          Initializing local IndexedDB workspace…
        </div>
      );
    }

    switch (activeSection) {
      case 'dashboard':
        return (
          <DashboardPage
            counts={counts}
            recentChanges={recentChanges}
            mcpInfo={mcpInfo}
            onNavigate={setActiveSection}
            onQuickAction={(action) => void handleQuickAction(action)}
          />
        );
      case 'motion-studio':
        return <MotionStudioPage notify={notify} />;
      case 'skills':
        return (
          <SkillsPage
            revision={revision}
            initialAction={pendingSkillAction}
            onConsumeInitialAction={() => setPendingSkillAction(null)}
            onDataChanged={bumpRevision}
            notify={notify}
          />
        );
      case 'knowledge':
        return (
          <KnowledgePage
            revision={revision}
            initialAction={pendingKnowledgeAction}
            onConsumeInitialAction={() => setPendingKnowledgeAction(null)}
            onDataChanged={bumpRevision}
            notify={notify}
          />
        );
      case 'timeline':
        return <TimelinePage revision={revision} onDataChanged={bumpRevision} notify={notify} />;
      case 'cities':
        return <CitiesPage revision={revision} onDataChanged={bumpRevision} notify={notify} />;
      case 'characters':
        return <CharactersPage revision={revision} onDataChanged={bumpRevision} notify={notify} />;
      case 'visual-studio':
        return <VisualStudioPage revision={revision} onDataChanged={bumpRevision} notify={notify} />;
      case 'scene-builder':
        return <SceneBuilderPage revision={revision} onDataChanged={bumpRevision} notify={notify} />;
      case 'cinema-audio':
        return <CinemaAudioPage revision={revision} onDataChanged={bumpRevision} notify={notify} />;
      case 'scenes':
        return (
          <ScenesPage
            revision={revision}
            initialAction={pendingSceneAction}
            onConsumeInitialAction={() => setPendingSceneAction(null)}
            onDataChanged={bumpRevision}
            notify={notify}
          />
        );
      case 'cinematography':
        return <TemplateLibraryPage mode="cinematography" revision={revision} notify={notify} />;
      case 'audio':
        return <TemplateLibraryPage mode="audio" revision={revision} notify={notify} />;
      case 'prompts':
        return <TemplateLibraryPage mode="prompts" revision={revision} notify={notify} />;
      case 'memory-system':
        return <MemorySystemPage revision={revision} onDataChanged={bumpRevision} notify={notify} />;
      case 'memory':
        return <MemoryPage revision={revision} onDataChanged={bumpRevision} notify={notify} />;
      case 'mcp':
        return (
          <McpServerPage
            mcpInfo={mcpInfo}
            mcpError={mcpError}
            onRefreshInfo={fetchMcpInfo}
            notify={notify}
          />
        );
      case 'workflows':
        return <WorkflowsPage revision={revision} onDataChanged={bumpRevision} notify={notify} />;
      case 'settings':
        return (
          <SettingsBackupPage
            mcpInfo={mcpInfo}
            onRefreshMcpInfo={fetchMcpInfo}
            onDataChanged={bumpRevision}
            notify={notify}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-sand-primary flex">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          primaryAction={
            activeSection === 'dashboard'
              ? { label: 'New Skill', onClick: () => void handleQuickAction('new-skill') }
              : undefined
          }
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="flex min-h-[30vh] items-center justify-center text-sm text-sand-muted">
                Loading studio module…
              </div>
            }
          >
            {renderPage()}
          </Suspense>
        </main>
      </div>

      {/* Transient toast notifications */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-2 sm:left-auto sm:right-4 sm:w-full sm:max-w-sm"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-start justify-between gap-3 rounded-md border px-3.5 py-2.5 text-xs shadow-xl ${
                toast.kind === 'error'
                  ? 'border-danger/60 bg-[#231614] text-sand-primary'
                  : toast.kind === 'success'
                    ? 'border-teal/60 bg-[#142220] text-sand-primary'
                    : 'border-gold/50 bg-[#211d14] text-sand-primary'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(toast.id)}
                className="text-sand-muted hover:text-sand-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
