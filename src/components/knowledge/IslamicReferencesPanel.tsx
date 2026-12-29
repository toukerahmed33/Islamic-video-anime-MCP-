import { useMemo, useState } from 'react';
import { Download, Plus, Search, ShieldAlert, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import {
  CLAIM_VERIFICATION_STATUSES,
  ISLAMIC_REPORT_CATEGORIES,
  type ClaimVerificationStatus,
  type IslamicReferenceRecord,
  type IslamicReportCategory,
} from '../../types/models';
import { islamicReferenceSchema } from '../../validators/schemas';
import { slugifyId, triggerFileDownload } from '../../services/skillMarkdown';
import {
  buildHistoricalJsonExport,
  buildHistoricalMarkdownReport,
  buildSafeCsv,
} from '../../services/historicalResearch';
import { ConfirmDialog } from '../ConfirmDialog';

interface IslamicReferencesPanelProps {
  items: IslamicReferenceRecord[];
  onDataChanged: () => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function IslamicReferencesPanel({ items, onDataChanged, notify }: IslamicReferencesPanelProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IslamicReferenceRecord | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const initial = items.find((i) => i.id === selectedId) ?? items[0];
  const [title, setTitle] = useState(initial?.title ?? '');
  const [reportCategory, setReportCategory] = useState<IslamicReportCategory>(
    initial?.reportCategory ?? 'Historical report'
  );
  const [verificationStatus, setVerificationStatus] = useState<ClaimVerificationStatus>(
    initial?.verificationStatus ?? 'Unverified'
  );
  const [surahName, setSurahName] = useState(initial?.surahName ?? '');
  const [surahNumber, setSurahNumber] = useState(initial?.surahNumber ? String(initial.surahNumber) : '');
  const [ayahRange, setAyahRange] = useState(initial?.ayahRange ?? '');
  const [hadithCollection, setHadithCollection] = useState(initial?.hadithCollection ?? '');
  const [hadithNumber, setHadithNumber] = useState(initial?.hadithNumber ?? '');
  const [narrator, setNarrator] = useState(initial?.narrator ?? '');
  const [arabicText, setArabicText] = useState(initial?.arabicText ?? '');
  const [translation, setTranslation] = useState(initial?.translation ?? '');
  const [grading, setGrading] = useState(initial?.grading ?? '');
  const [gradingScholar, setGradingScholar] = useState(initial?.gradingScholar ?? '');
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [tafsirReference, setTafsirReference] = useState(initial?.tafsirReference ?? '');
  const [scholarlyDisagreement, setScholarlyDisagreement] = useState(initial?.scholarlyDisagreement ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((r) => {
      if (catFilter !== 'all' && r.reportCategory !== catFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.reportCategory.toLowerCase().includes(q) ||
        (r.surahName ?? '').toLowerCase().includes(q) ||
        (r.hadithCollection ?? '').toLowerCase().includes(q) ||
        (r.hadithNumber ?? '').toLowerCase().includes(q) ||
        (r.narrator ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, search, catFilter]);

  const loadIntoForm = (rec: IslamicReferenceRecord) => {
    setIsCreating(false);
    setSelectedId(rec.id);
    setTitle(rec.title);
    setReportCategory(rec.reportCategory);
    setVerificationStatus(rec.verificationStatus);
    setSurahName(rec.surahName ?? '');
    setSurahNumber(rec.surahNumber ? String(rec.surahNumber) : '');
    setAyahRange(rec.ayahRange ?? '');
    setHadithCollection(rec.hadithCollection ?? '');
    setHadithNumber(rec.hadithNumber ?? '');
    setNarrator(rec.narrator ?? '');
    setArabicText(rec.arabicText ?? '');
    setTranslation(rec.translation ?? '');
    setGrading(rec.grading ?? '');
    setGradingScholar(rec.gradingScholar ?? '');
    setExplanation(rec.explanation);
    setTafsirReference(rec.tafsirReference);
    setScholarlyDisagreement(rec.scholarlyDisagreement);
    setNotes(rec.notes);
    setErrors([]);
  };

  const startCreate = () => {
    setIsCreating(true);
    setSelectedId(null);
    setTitle('');
    setReportCategory('Historical report');
    // Strictly default to Unverified until user provides source & scholar verification
    setVerificationStatus('Unverified');
    setSurahName('');
    setSurahNumber('');
    setAyahRange('');
    setHadithCollection('');
    setHadithNumber('');
    setNarrator('');
    setArabicText('');
    setTranslation('');
    setGrading('');
    setGradingScholar('');
    setExplanation('');
    setTafsirReference('');
    setScholarlyDisagreement('');
    setNotes('');
    setErrors([]);
  };

  const handleSave = async () => {
    const now = new Date().toISOString();
    const existing = !isCreating && selectedId ? items.find((i) => i.id === selectedId) : undefined;
    const parsedSurahNum = surahNumber.trim() ? Number(surahNumber.trim()) : undefined;

    const candidate: IslamicReferenceRecord = {
      id: existing?.id ?? `islam-${slugifyId(title || 'entry')}-${Date.now().toString(36).slice(-4)}`,
      title: title.trim(),
      reportCategory,
      verificationStatus,
      surahName: surahName.trim() || undefined,
      surahNumber: Number.isFinite(parsedSurahNum) ? parsedSurahNum : undefined,
      ayahRange: ayahRange.trim() || undefined,
      hadithCollection: hadithCollection.trim() || undefined,
      hadithNumber: hadithNumber.trim() || undefined,
      narrator: narrator.trim() || undefined,
      arabicText: arabicText.trim() || undefined,
      translation: translation.trim() || undefined,
      grading: grading.trim() || undefined,
      gradingScholar: gradingScholar.trim() || undefined,
      explanation: explanation.trim(),
      tafsirReference: tafsirReference.trim(),
      scholarlyDisagreement: scholarlyDisagreement.trim(),
      sourceIds: existing?.sourceIds ?? [],
      notes: notes.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const parsed = islamicReferenceSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`));
      notify('error', 'Fix validation errors before saving Islamic reference.');
      return;
    }

    try {
      await db.islamicReferences.put(parsed.data);
      setIsCreating(false);
      setSelectedId(parsed.data.id);
      setErrors([]);
      onDataChanged();
      notify('success', existing ? 'Islamic reference updated.' : 'Islamic reference saved (verify before production).');
    } catch (err) {
      notify('error', `Could not save reference: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await db.islamicReferences.delete(deleteTarget.id);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      onDataChanged();
      notify('success', 'Islamic reference deleted.');
    } catch (err) {
      notify('error', `Delete failed: ${err instanceof Error ? err.message : 'error'}`);
    }
  };

  const exportItems = (format: 'json' | 'md' | 'csv') => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      triggerFileDownload(
        buildHistoricalJsonExport('hiws-islamic-references', filtered),
        `hiws-islamic-sources-${stamp}.json`,
        'application/json'
      );
    } else if (format === 'md') {
      triggerFileDownload(
        buildHistoricalMarkdownReport(
          'Islamic Source Verification Ledger',
          'Strictly separated Quranic text, Sunnah, disputed/weak narrations, historical reports, scholarly opinions, Ijma claims, and Ijtihad',
          filtered as unknown as Array<Record<string, unknown>>
        ),
        `hiws-islamic-sources-${stamp}.md`,
        'text/markdown'
      );
    } else {
      const csv = buildSafeCsv(
        ['ID', 'Title', 'Report Category', 'Verification Status', 'Surah', 'Ayah', 'Collection', 'Hadith Number', 'Narrator', 'Grading', 'Grading Scholar'],
        filtered.map((r) => [
          r.id,
          r.title,
          r.reportCategory,
          r.verificationStatus,
          r.surahName ?? '',
          r.ayahRange ?? '',
          r.hadithCollection ?? '',
          r.hadithNumber ?? '',
          r.narrator ?? '',
          r.grading ?? '',
          r.gradingScholar ?? '',
        ])
      );
      triggerFileDownload(csv, `hiws-islamic-sources-${stamp}.csv`, 'text/csv');
    }
    notify('success', `Exported ${filtered.length} Islamic source entries as ${format.toUpperCase()}.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-lg border border-gold/40 bg-gold-soft/40 p-3.5 text-xs text-sand-secondary">
        <ShieldAlert className="h-4 w-4 text-gold shrink-0 mt-0.5" />
        <div>
          <strong className="text-gold">Strict Verification Rule:</strong> Never invent Arabic texts, Surah/Ayah numbers, Hadith numbers, narrator chains, authenticity grades, or consensus (<span className="italic">Ijma</span>) claims. Every new entry defaults to <strong className="text-sand-primary">Unverified</strong> until primary source evidence and scholar grading are supplied.
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-sand-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Surah, collection, narrator, or title"
              className="w-full rounded-md border border-border-subtle bg-surface py-2 pl-9 pr-3 text-xs text-sand-primary placeholder:text-sand-muted focus:border-gold focus:outline-none"
            />
          </div>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} aria-label="Filter by Islamic report category" className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-xs text-sand-secondary focus:border-gold focus:outline-none">
            <option value="all">All 8 Categories</option>
            {ISLAMIC_REPORT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => exportItems('json')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> JSON</button>
          <button type="button" onClick={() => exportItems('md')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> MD</button>
          <button type="button" onClick={() => exportItems('csv')} className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-sand-primary hover:bg-surface-hover"><Download className="h-3 w-3" /> CSV</button>
          <button type="button" onClick={startCreate} className="inline-flex items-center gap-1.5 rounded-md bg-gold px-3.5 py-1.5 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
            <Plus className="h-3.5 w-3.5" /> Add Islamic Source
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-4 rounded-lg border border-border-subtle bg-surface overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-sand-muted">No Islamic source entries found.</div>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {filtered.map((item) => {
                const active = !isCreating && selectedId === item.id;
                return (
                  <li key={item.id} className={active ? 'bg-surface-raised' : ''}>
                    <button type="button" onClick={() => loadIntoForm(item)} className="block w-full px-4 py-3 text-left hover:bg-surface-hover">
                      <div className={`text-sm font-medium ${active ? 'text-gold' : 'text-sand-primary'}`}>{item.title}</div>
                      <div className="mt-0.5 text-[11px] text-teal-text">{item.reportCategory}</div>
                      <div className="mt-0.5 text-[11px] text-sand-muted">Status: {item.verificationStatus}</div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="xl:col-span-8 rounded-lg border border-border-subtle bg-surface p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-border-subtle pb-3">
            <div>
              <h2 className="text-lg font-semibold text-sand-primary">
                {isCreating ? 'New Islamic Source Verification Entry' : title || 'Islamic Source Details'}
              </h2>
              <p className="text-[11px] text-sand-muted">
                Keep Qur’an, Sunnah, disputed/weak narrations, historical reports, scholarly opinions, Ijma claims, and Ijtihad strictly separated.
              </p>
            </div>
            {!isCreating && selectedId && (
              <button
                type="button"
                onClick={() => {
                  const target = items.find((i) => i.id === selectedId);
                  if (target) setDeleteTarget(target);
                }}
                aria-label={`Delete Islamic source ${title}`}
                className="inline-flex items-center gap-1 rounded-md border border-danger/40 px-2.5 py-1.5 text-xs text-danger hover:bg-danger-soft"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
          </div>

          {errors.length > 0 && (
            <div className="rounded-md border border-danger/50 bg-danger-soft px-3 py-2 text-xs text-sand-primary">
              <ul className="list-disc pl-4 space-y-0.5">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="is-title" className="block text-xs font-medium text-sand-secondary">Entry Title</label>
              <input id="is-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>

            <div>
              <label htmlFor="is-cat" className="block text-xs font-medium text-sand-secondary">Report Category (8 Separated Types)</label>
              <select id="is-cat" value={reportCategory} onChange={(e) => setReportCategory(e.target.value as IslamicReportCategory)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                {ISLAMIC_REPORT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="is-status" className="block text-xs font-medium text-sand-secondary">Verification Status (defaults Unverified)</label>
              <select id="is-status" value={verificationStatus} onChange={(e) => setVerificationStatus(e.target.value as ClaimVerificationStatus)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none">
                {CLAIM_VERIFICATION_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>

            {/* Qur'an section */}
            <div className="sm:col-span-2 border-t border-border-subtle pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-gold">Qur’an Reference (Optional)</div>
            </div>
            <div>
              <label htmlFor="is-surah" className="block text-xs font-medium text-sand-secondary">Surah Name</label>
              <input id="is-surah" type="text" value={surahName} onChange={(e) => setSurahName(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="is-surah-num" className="block text-xs font-medium text-sand-secondary">Surah # (1–114)</label>
                <input id="is-surah-num" type="number" min={1} max={114} value={surahNumber} onChange={(e) => setSurahNumber(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
              </div>
              <div>
                <label htmlFor="is-ayah" className="block text-xs font-medium text-sand-secondary">Ayah / Range</label>
                <input id="is-ayah" type="text" value={ayahRange} onChange={(e) => setAyahRange(e.target.value)} placeholder="e.g. 255 or 1–5" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
              </div>
            </div>

            {/* Hadith section */}
            <div className="sm:col-span-2 border-t border-border-subtle pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-gold">Hadith Reference (Optional — verify edition & numbering)</div>
            </div>
            <div>
              <label htmlFor="is-coll" className="block text-xs font-medium text-sand-secondary">Collection Name</label>
              <input id="is-coll" type="text" value={hadithCollection} onChange={(e) => setHadithCollection(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="is-hnum" className="block text-xs font-medium text-sand-secondary">Hadith Number (optional)</label>
              <input id="is-hnum" type="text" value={hadithNumber} onChange={(e) => setHadithNumber(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="is-narrator" className="block text-xs font-medium text-sand-secondary">Narrator / Isnad Note</label>
              <input id="is-narrator" type="text" value={narrator} onChange={(e) => setNarrator(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="is-grade" className="block text-xs font-medium text-sand-secondary">Grading</label>
                <input id="is-grade" type="text" value={grading} onChange={(e) => setGrading(e.target.value)} placeholder="Leave blank if unverified" className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
              </div>
              <div>
                <label htmlFor="is-gscholar" className="block text-xs font-medium text-sand-secondary">Grading Scholar</label>
                <input id="is-gscholar" type="text" value={gradingScholar} onChange={(e) => setGradingScholar(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="is-arabic" className="block text-xs font-medium text-sand-secondary">Original Arabic Text (paste verified text only — preserve verbatim)</label>
              <textarea id="is-arabic" dir="rtl" rows={2} value={arabicText} onChange={(e) => setArabicText(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-sm text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="is-trans" className="block text-xs font-medium text-sand-secondary">Translation (specify translator in notes)</label>
              <textarea id="is-trans" rows={2} value={translation} onChange={(e) => setTranslation(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="is-exp" className="block text-xs font-medium text-sand-secondary">Explanation & Context</label>
              <textarea id="is-exp" rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="is-tafsir" className="block text-xs font-medium text-sand-secondary">Tafsir / Commentary Reference</label>
              <textarea id="is-tafsir" rows={2} value={tafsirReference} onChange={(e) => setTafsirReference(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div>
              <label htmlFor="is-disagree" className="block text-xs font-medium text-sand-secondary">Scholarly Disagreement / Ikhtilaf Notes</label>
              <textarea id="is-disagree" rows={2} value={scholarlyDisagreement} onChange={(e) => setScholarlyDisagreement(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="is-notes" className="block text-xs font-medium text-sand-secondary">Verification Notes</label>
              <textarea id="is-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-md border border-border-subtle bg-[#12120f] px-3 py-2 text-xs text-sand-primary focus:border-gold focus:outline-none" />
            </div>
          </div>

          <div className="flex justify-end border-t border-border-subtle pt-3">
            <button type="button" onClick={() => void handleSave()} className="rounded-md bg-gold px-5 py-2 text-xs font-semibold text-[#14130f] hover:bg-gold-hover">
              {isCreating ? 'Save Islamic Source' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title ?? ''}"?`}
        description="This permanently removes the Islamic source verification record from local IndexedDB."
        confirmLabel="Delete Entry"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
