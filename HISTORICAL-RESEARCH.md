# HIWS Historical Research & Evidence System (Phase 3)

## Purpose
The Phase 3 Historical Knowledge & Evidence Management System turns HIWS into a disciplined local-first historical research workbench for Islamic history, civilization, geography, and documentary reconstruction.

All personal research data resides strictly in your browser **IndexedDB** (`hiws-studio-db`, schema **v3**, 22 tables). HIWS never performs live internet fact-checking and never calls paid AI APIs.

## Modules
1. **Knowledge Dashboard** — Live KPI counts across all historical tables: Total Records, Historical Periods, Historical Events, Historical Figures, Cities & Locations, Sources & References, Verified Claims, Disputed Claims, and Unverified Claims.
2. **Historical Period Library** (`historicalPeriods`) — Supports BCE, CE, centuries, and approximate/overlapping date ranges without forcing false precision.
3. **Historical Event Database** (`historicalEvents`) — Links periods, locations, sources, participants, causes, consequences, related events, confidence levels, and uncertainty notes.
4. **Historical Figure Database** (`historicalFigures`) — Biographies with optional/approximate birth & death dates, roles, locations, relationships, references, and explicit uncertainty notes.
5. **Historical Source Management** (`historicalSources`) — Extended non-destructively from Phase 1 with 12 source types (`Primary historical sources`, `Archaeological evidence`, `Manuscripts`, `Inscriptions`, `Academic books`, `Peer-reviewed research`, `Encyclopedias`, `Classical chronicles`, `Qur'an`, `Hadith collections`, `Tafsir`, `Fiqh references`), author/compiler, publication details, original language, page/chapter, optional `http(s)` URL, citation, and evidence-backed reliability assessment.
6. **Claim Verification System** (`historicalClaims`) — Separates **supporting** and **contradicting** sources, distinguishes **missing evidence** from **contradictory evidence**, tracks 7 verification statuses (`Supported`, `Strongly Supported`, `Disputed`, `Weakly Supported`, `Unverified`, `Refuted`, `Unknown`), and classifies 6 epistemic types (`Established historical fact`, `Scholarly interpretation`, `Traditional narrative`, `Religious report`, `Speculation`, `Artistic reconstruction`).
7. **Islamic Source Verification** (`islamicReferences`) — Strictly separates 8 categories:
   - `Quranic text`
   - `Authentic Sunnah`
   - `Hadith with disputed grading`
   - `Weak narration`
   - `Historical report`
   - `Scholarly opinion`
   - `Ijma claim`
   - `Qiyas and Ijtihad`
   
   Supports Qur'an Surah/Ayah references, Hadith collection/number/narrator/RTL Arabic text/translation/grading/grading scholar, Tafsir, and scholarly disagreement notes. Every new entry defaults to **Unverified** until evidence is supplied.
8. **Timeline Engine** (`TimelinePage`) — 5 modes (`Chronological`, `Period-based`, `Event-based`, `Person-based`, `Regional`) with overlapping periods and explicit `Approx / Uncertain` markers, preserving Phase 1 Era Guardrails.
9. **Historical Geography** (`historicalLocations`) — Historical/modern names, region, political control, related events, linked sources, and optional validated coordinates (left blank if unverified).
10. **Cross-Search & Relationships** (`historicalRelationships`) — Search across all 7 entity types simultaneously and create typed links between any two records.
11. **Export & Backup** — Filtered JSON, Markdown, and formula-neutralized CSV exports per module, plus full 22-table backup & restore compatible with Phase 1 and Phase 2 backup bundles.

## Research Integrity & Security Controls
- Never fabricate historical facts, citations, page numbers, coordinates, Arabic texts, hadith numbers, authenticity grades, or consensus (`Ijma`) claims.
- Never visually depict Prophet Muhammad ﷺ.
- Optional source URLs validated strictly to `http://` or `https://`.
- CSV exports neutralize formula-injection prefixes (`=`, `+`, `-`, `@`, tab, CR).
- Latitude (`-90..90`), longitude (`-180..180`), and Surah number (`1..114`) strictly validated via Zod 4.
- All UI rendering uses safe React bindings with zero `dangerouslySetInnerHTML`.

## Limitations
- No live web/archive research or remote database sync (local browser IndexedDB only).
- Does not auto-verify authenticity grades of Qur'an/Hadith texts; verification requires human-supplied scholarly citations.
- Maps/GIS rendering is intentionally omitted to avoid inventing or geocoding unverified coordinates.
