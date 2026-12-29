import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLineDiff } from './diff';

test('computeLineDiff marks identical content as unchanged', () => {
  const result = computeLineDiff('line 1\nline 2', 'line 1\nline 2');
  assert.equal(result.added, 0);
  assert.equal(result.removed, 0);
  assert.equal(result.unchanged, 2);
});

test('computeLineDiff detects added and removed lines accurately', () => {
  const result = computeLineDiff('alpha\nbeta\ngamma', 'alpha\nbeta updated\ngamma\ndelta');
  assert.equal(result.unchanged, 2);
  assert.equal(result.removed, 1);
  assert.equal(result.added, 2);
  assert.ok(result.lines.some((l) => l.type === 'removed' && l.text === 'beta'));
  assert.ok(result.lines.some((l) => l.type === 'added' && l.text === 'beta updated'));
  assert.ok(result.lines.some((l) => l.type === 'added' && l.text === 'delta'));
});
