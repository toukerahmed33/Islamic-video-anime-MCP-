/**
 * Pure line-based diff utility for comparing Skill and Project Memory versions.
 */

export type DiffLineType = 'unchanged' | 'added' | 'removed';

export interface DiffLine {
  type: DiffLineType;
  text: string;
  oldLine?: number;
  newLine?: number;
}

export interface DiffSummary {
  lines: DiffLine[];
  added: number;
  removed: number;
  unchanged: number;
}

/**
 * Computes a deterministic LCS-based line diff between `previousText` and `currentText`.
 * Falls back cleanly to a simple linear comparison for very large documents (> 600 lines each).
 */
export function computeLineDiff(previousText: string, currentText: string): DiffSummary {
  const a = previousText.replace(/\r\n/g, '\n').split('\n');
  const b = currentText.replace(/\r\n/g, '\n').split('\n');

  if (a.length * b.length > 360_000) {
    const lines: DiffLine[] = [];
    const maxLen = Math.max(a.length, b.length);
    let added = 0;
    let removed = 0;
    let unchanged = 0;

    for (let i = 0; i < maxLen; i += 1) {
      if (i < a.length && i < b.length && a[i] === b[i]) {
        lines.push({ type: 'unchanged', text: a[i], oldLine: i + 1, newLine: i + 1 });
        unchanged += 1;
      } else {
        if (i < a.length) {
          lines.push({ type: 'removed', text: a[i], oldLine: i + 1 });
          removed += 1;
        }
        if (i < b.length) {
          lines.push({ type: 'added', text: b[i], newLine: i + 1 });
          added += 1;
        }
      }
    }
    return { lines, added, removed, unchanged };
  }

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;
  let unchanged = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      lines.push({ type: 'unchanged', text: a[i], oldLine: i + 1, newLine: j + 1 });
      unchanged += 1;
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ type: 'removed', text: a[i], oldLine: i + 1 });
      removed += 1;
      i += 1;
    } else {
      lines.push({ type: 'added', text: b[j], newLine: j + 1 });
      added += 1;
      j += 1;
    }
  }

  while (i < m) {
    lines.push({ type: 'removed', text: a[i], oldLine: i + 1 });
    removed += 1;
    i += 1;
  }

  while (j < n) {
    lines.push({ type: 'added', text: b[j], newLine: j + 1 });
    added += 1;
    j += 1;
  }

  return { lines, added, removed, unchanged };
}
