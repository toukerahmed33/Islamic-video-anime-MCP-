# Advanced Skills Engine — HIWS Phase 2

The Phase 2 **Advanced Skills Engine** upgrades the existing HIWS Skills Library into a modular, categorized, dependency-checked, and locally testable Agent Skills workspace without changing Phase 1 features or sending data to paid AI APIs.

## Core Capabilities
1. **Skills Dashboard**: Live IndexedDB counts for **Total**, **Active**, **Draft**, and **Disabled** skills, **Skills by Category** distribution bars, and **Recently Updated** quick-open list.
2. **Structured Skill Editor**:
   - Metadata: Name, unique kebab-case ID/slug, description, category, tags, semver version, status (`draft` / `active` / `disabled`).
   - 9 Instruction Sections: *Role and Expertise*, *Primary Objective*, *Required Inputs*, *Step-by-Step Workflow*, *Rules and Constraints*, *Research Requirements*, *Output Format*, *Quality Checklist*, and *Failure Handling Instructions*.
   - Bi-directional sync between Structured Form and standard `SKILL.md` Markdown editor + safe `react-markdown` preview.
3. **Categories (13 Predefined + Custom)**:
   - Historical Research, Islamic Source Verification, Historical Geography, Cultural Reconstruction, Architecture Design, Character Design, Costume Design, 2.5D / 3D Visual Production, Cinematography, Historical Storytelling, Audio Production, Video Editing, Historical Quality Control.
   - Predefined categories are locked against deletion; users may create and delete custom categories (skills in deleted custom categories safely move to `historical-research`).
4. **Version Control (Non-Destructive)**:
   - Every save archives the previous snapshot into `skillVersions`.
   - Compare **any two saved versions** (or any snapshot vs current draft) via the unified LCS line diff viewer (`VersionDiffModal`).
   - Restoring an older version loads it with a bumped patch version and never overwrites historical snapshots.
5. **Dependencies & Cycle Prevention**:
   - Skills can reference prerequisite skills (e.g., `scene-25d-parallax-spec` → `historical-period-guardrails`).
   - Graph DFS prevents self-loops, direct cycles, and transitive circular dependencies before saving, displaying the exact cycle path.
   - Warnings highlight missing, `draft`, or `disabled` prerequisites.
6. **Local Execution Simulator**:
   - Explicitly **not** an AI model and invokes **zero** external APIs or arbitrary Skill code.
   - Parses `# Required Inputs` into dynamic fields, validates missing required inputs, resolves dependency warnings, displays `# Output Format`, and generates a copyable/downloadable instruction package stored in `skillTestRuns`.

## `SKILL.md` Format
```markdown
---
name: skill-name
description: Short description
version: 1.0.0
category: historical-research
status: active
tags:
  - research
---

# Role
# Objective
# Required Inputs
# Workflow
# Rules
# Research Requirements
# Output Format
# Quality Checklist
# Failure Handling
```

Imported `SKILL.md` metadata is sanitized (stripping ASCII control and dangerous bidi/zero-width characters while keeping legitimate Unicode such as `ﷺ`, Arabic, and Bengali) and validated strictly with **Zod 4**. Original Markdown bodies are preserved verbatim on import.

## Database Migration (Dexie v1 → v2)
- Adds `skillCategories`, `skillDependencies`, and `skillTestRuns`.
- Non-destructively backfills existing `skills` with `status`, `categoryId`, and parsed `sections`.
- Preserves 100% compatibility with Phase 1 `hiws-backup` JSON files.
