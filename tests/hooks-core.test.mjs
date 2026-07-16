import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const at = (...parts) => path.join(root, ...parts);

function loadSharedModule(name) {
  const modulePath = at('shared', 'hooks', name);
  assert.ok(fs.existsSync(modulePath), `shared hook module should exist: ${name}`);
  return require(modulePath);
}

const fixture = `# TODO

<!-- phase: 2 -->

- [x] Main done：details
  - [x] [temp] Temp done: details
  - [ ] [temp] Temp pending：details
- [ ] Main pending: details
- [-] Blocked item (blocked: waiting for review)
- [~] Skipped item：later
`;

test('parseTodo separates states and prefers pending temp work', () => {
  const { parseTodo } = loadSharedModule('todo-state.js');
  const state = parseTodo(fixture);

  assert.equal(state.phase, '2');
  assert.deepEqual(state.counts, {
    done: 2,
    pending: 2,
    blocked: 1,
    skipped: 1,
    total: 6,
  });
  assert.deepEqual(
    state.items.pending.map(({ label, temporary }) => ({ label, temporary })),
    [
      { label: 'Temp pending：details', temporary: true },
      { label: 'Main pending: details', temporary: false },
    ],
  );
  assert.deepEqual(
    state.items.done.map(({ label, temporary }) => ({ label, temporary })),
    [
      { label: 'Main done：details', temporary: false },
      { label: 'Temp done: details', temporary: true },
    ],
  );
  assert.equal(state.items.blocked[0].reason, 'waiting for review');
  assert.equal(state.items.skipped[0].label, 'Skipped item：later');
  assert.deepEqual(
    { label: state.next.label, temporary: state.next.temporary },
    { label: 'Temp pending：details', temporary: true },
  );
});

test('parseTodo returns an empty normalized state for empty content', () => {
  const { parseTodo } = loadSharedModule('todo-state.js');
  assert.deepEqual(parseTodo('').counts, {
    done: 0,
    pending: 0,
    blocked: 0,
    skipped: 0,
    total: 0,
  });
  assert.equal(parseTodo('').phase, null);
  assert.equal(parseTodo('').next, null);
});

test('parseTodo recognizes an explicit temp marker without indentation', () => {
  const { parseTodo } = loadSharedModule('todo-state.js');
  const state = parseTodo('- [ ] [temp] Explicit temp task\n');

  assert.equal(state.items.pending[0].temporary, true);
  assert.equal(state.items.pending[0].label, 'Explicit temp task');
  assert.equal(state.next.temporary, true);
});

test('shortenLabel handles Chinese and ASCII colons', () => {
  const { shortenLabel } = loadSharedModule('todo-state.js');
  assert.equal(shortenLabel('任务：详细说明'), '任务');
  assert.equal(shortenLabel('Task: details'), 'Task');
  assert.equal(shortenLabel('No details'), 'No details');
});

test('session context formatters render progress, temp next, and state sections', () => {
  const { parseTodo } = loadSharedModule('todo-state.js');
  const { buildRules, formatSessionStatus, formatDetailedStatus } = loadSharedModule('session-context.js');
  const state = parseTodo(fixture);

  assert.match(buildRules(), /PLAN\.md[\s\S]*CHANGELOG\.md[\s\S]*\/todo/);

  const session = formatSessionStatus(state);
  assert.match(session, /Phase 2/);
  assert.match(session, /33%/);
  assert.match(session, /Next → ⤷ Temp pending/);

  const detailed = formatDetailedStatus(state);
  assert.match(detailed, /Pending:[\s\S]*Main pending/);
  assert.match(detailed, /Temp:[\s\S]*Temp pending/);
  assert.match(detailed, /Blocked:\n  ✕ Blocked item\n    \(blocked: waiting for review\)/);
  assert.match(detailed, /Skipped:[\s\S]*Skipped item/);
  assert.match(detailed, /Done:[\s\S]*✓ Main done[\s\S]*✓ ⤷ Temp done/);
  assert.doesNotMatch(detailed, /⤷ ⤷/);
});

test('session formatters stay silent for an empty TODO', () => {
  const { parseTodo } = loadSharedModule('todo-state.js');
  const { formatSessionStatus, formatDetailedStatus } = loadSharedModule('session-context.js');
  const state = parseTodo('');

  assert.equal(formatSessionStatus(state), '');
  assert.equal(formatDetailedStatus(state), 'TODO.md exists but has no items.');
});

test('changelog reminder detects TODO completion in normalized edit text', () => {
  const { shouldRemindChangelog } = loadSharedModule('changelog-reminder.js');

  assert.equal(shouldRemindChangelog('*** Update File: TODO.md\n- [ ] item\n+ [x] item'), true);
  assert.equal(shouldRemindChangelog('*** Update File: TODO.md\n+ [ ] item'), false);
  assert.equal(shouldRemindChangelog('*** Update File: README.md\n+ [x] example'), false);
  assert.equal(shouldRemindChangelog(''), false);
});

test('shared hook modules do not access process or filesystem state', () => {
  for (const name of ['todo-state.js', 'session-context.js', 'changelog-reminder.js']) {
    const modulePath = at('shared', 'hooks', name);
    assert.ok(fs.existsSync(modulePath), `shared hook module should exist: ${name}`);
    const source = fs.readFileSync(modulePath, 'utf8');
    assert.doesNotMatch(source, /process\.(?:env|cwd|stdin|exit|exitCode)/);
    assert.doesNotMatch(source, /require\(['"](?:node:)?fs['"]\)/);
  }
});
