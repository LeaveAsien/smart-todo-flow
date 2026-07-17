import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (relativePath) => path.join(root, ...relativePath.split('/'));

const mappings = [
  ['shared/skills/todo/SKILL.md', 'plugins/claude/smart-todo-flow/skills/todo/SKILL.md'],
  ['shared/skills/todo/SKILL.md', 'plugins/codex/smart-todo-flow/skills/todo/SKILL.md'],
  ['shared/skills/handoff/SKILL.md', 'plugins/claude/smart-todo-flow/skills/handoff/SKILL.md'],
  ['shared/skills/handoff/SKILL.md', 'plugins/codex/smart-todo-flow/skills/handoff/SKILL.md'],
];

const hookMappings = [
  ['shared/hooks/todo-state.js', 'plugins/claude/smart-todo-flow/hooks/lib/todo-state.js'],
  ['shared/hooks/todo-state.js', 'plugins/codex/smart-todo-flow/hooks/lib/todo-state.js'],
  ['shared/hooks/session-context.js', 'plugins/claude/smart-todo-flow/hooks/lib/session-context.js'],
  ['shared/hooks/session-context.js', 'plugins/codex/smart-todo-flow/hooks/lib/session-context.js'],
  ['shared/hooks/changelog-reminder.js', 'plugins/claude/smart-todo-flow/hooks/lib/changelog-reminder.js'],
  ['shared/hooks/changelog-reminder.js', 'plugins/codex/smart-todo-flow/hooks/lib/changelog-reminder.js'],
];

const forbiddenSharedTerms = [
  'Claude',
  'Codex',
  'TaskCreate',
  'TaskUpdate',
  'update_plan',
  'CLAUDE_PLUGIN_ROOT',
  'PLUGIN_ROOT',
];

const requiredSemantics = {
  'shared/skills/todo/SKILL.md': [
    '# State Detection',
    '# Task States',
    '# Resume Mode',
    '## Dependency Check',
    '## Temporary Tasks',
    '# Changelog Rules',
    '# Completion Pending',
    '# Git Commit',
    '## Runtime Integration',
    'references/runtime.md',
    'Conventional Commits',
    '(depends: N)',
    '[temp]',
    '[-]',
    '[~]',
    'Never generate or modify it',
    'Show the PLAN update reminder only when',
    '2-8 Chinese characters or 3-5 English words',
    'one line per change',
    'do not reread the full changelog',
  ],
  'shared/skills/handoff/SKILL.md': [
    'HANDOFF.md',
    '# Information Source',
    'conversation context only',
    '### 本次完成',
    '### 进行中 / 未完成',
    '### 待决定',
    '### 关键上下文',
    '### 备注',
    '### 下一步',
    '# User Interaction',
    'only after the user confirms',
    'current session',
    'next session',
  ],
};

const runtimeAdapters = [
  'plugins/claude/smart-todo-flow/skills/todo/references/runtime.md',
  'plugins/codex/smart-todo-flow/skills/todo/references/runtime.md',
];

test('generated skills match their canonical shared sources', () => {
  for (const [source, generated] of mappings) {
    assert.ok(fs.existsSync(at(source)), `canonical skill should exist: ${source}`);
    assert.ok(fs.existsSync(at(generated)), `generated skill should exist: ${generated}`);
    assert.equal(fs.readFileSync(at(generated), 'utf8'), fs.readFileSync(at(source), 'utf8'));
  }
});

test('generated hook libraries match their canonical shared sources', () => {
  for (const [source, generated] of hookMappings) {
    assert.ok(fs.existsSync(at(source)), `canonical hook should exist: ${source}`);
    assert.ok(fs.existsSync(at(generated)), `generated hook should exist: ${generated}`);
    assert.equal(fs.readFileSync(at(generated)).equals(fs.readFileSync(at(source))), true);
  }
});

test('canonical skills remain platform neutral', () => {
  for (const source of new Set(mappings.map(([canonical]) => canonical))) {
    assert.ok(fs.existsSync(at(source)), `canonical skill should exist: ${source}`);
    const content = fs.readFileSync(at(source), 'utf8');

    for (const term of forbiddenSharedTerms) {
      assert.equal(content.includes(term), false, `${source} should not contain ${term}`);
    }

    assert.equal(
      content.includes('unless the user explicitly asks'),
      false,
      `${source} should not weaken durable-file ownership rules`,
    );
  }
});

test('canonical skills preserve required workflow semantics', () => {
  for (const [source, phrases] of Object.entries(requiredSemantics)) {
    assert.ok(fs.existsSync(at(source)), `canonical skill should exist: ${source}`);
    const content = fs.readFileSync(at(source), 'utf8');

    for (const phrase of phrases) {
      assert.ok(content.includes(phrase), `${source} should preserve: ${phrase}`);
    }
  }
});

test('canonical todo skill reuses injected project instructions before rereading files', () => {
  const content = fs.readFileSync(at('shared/skills/todo/SKILL.md'), 'utf8');

  assert.match(
    content,
    /Use project instructions already available in the current context\./,
  );
  assert.match(
    content,
    /Read the relevant instruction files only when that context is missing or insufficient\./,
  );
  assert.doesNotMatch(content, /Read context in this order:/);
});

test('canonical handoff skill offers ordered optional context recovery in one review', () => {
  const content = fs.readFileSync(at('shared/skills/handoff/SKILL.md'), 'utf8');

  assert.match(content, /^### 上下文恢复（可选）$/m);
  assert.match(content, /^## 上下文恢复$/m);
  assert.doesNotMatch(content, /^## 上下文恢复（可选）$/m);
  assert.match(content, /Do not impose a fixed item limit/);
  assert.match(content, /following them from top to bottom restores the working context/);
  assert.match(content, /references cannot preserve the necessary implicit context/);
  assert.match(content, /确认（标准版） \/ 确认并加恢复 \/ 修改草稿/);
  assert.match(content, /确认（标准版） \/ 修改草稿/);
  assert.match(content, /确认（带恢复版） \/ 修改草稿/);
  assert.match(content, /without a valid recovery preview[^.\n]*recovery option/i);
  assert.match(content, /same unchanged draft/);
  assert.match(content, /modified draft[\s\S]{0,160}new confirmation round/i);
  assert.match(content, /Do not show the full draft a second time/);
});

test('canonical skill frontmatter contains only name and description', () => {
  for (const source of Object.keys(requiredSemantics)) {
    assert.ok(fs.existsSync(at(source)), `canonical skill should exist: ${source}`);
    const content = fs.readFileSync(at(source), 'utf8');
    const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    assert.ok(frontmatter, `${source} should have YAML frontmatter`);

    const keys = [...frontmatter[1].matchAll(/^([a-zA-Z0-9_-]+):/gm)].map((match) => match[1]);
    assert.deepEqual(keys, ['name', 'description']);
  }
});

test('platform packages provide isolated runtime adapters', () => {
  for (const adapter of runtimeAdapters) {
    assert.ok(fs.existsSync(at(adapter)), `runtime adapter should exist: ${adapter}`);
  }

  const claudeTodoRuntime = fs.readFileSync(at(runtimeAdapters[0]), 'utf8');
  const createIndex = claudeTodoRuntime.indexOf('TaskCreate');
  const inProgressIndex = claudeTodoRuntime.indexOf('TaskUpdate` with status `in_progress`');
  const completedIndex = claudeTodoRuntime.indexOf('TaskUpdate` with status `completed`');

  assert.ok(createIndex >= 0, 'Claude runtime should create a task');
  assert.ok(inProgressIndex > createIndex, 'Claude runtime should mark the task in progress after creation');
  assert.ok(completedIndex > inProgressIndex, 'Claude runtime should complete the task after durable updates');
  assert.match(fs.readFileSync(at(runtimeAdapters[1]), 'utf8'), /update_plan/);
});

test('handoff skills are self-contained without runtime adapters', () => {
  const canonical = fs.readFileSync(at('shared/skills/handoff/SKILL.md'), 'utf8');
  assert.doesNotMatch(canonical, /references\/runtime\.md/);

  for (const host of ['claude', 'codex']) {
    assert.equal(
      fs.existsSync(at(`plugins/${host}/smart-todo-flow/skills/handoff/references/runtime.md`)),
      false,
      `${host} handoff should not carry a redundant runtime adapter`,
    );
  }
});

test('Codex agent metadata lives only in the Codex package', () => {
  for (const skill of ['todo', 'handoff']) {
    assert.ok(
      fs.existsSync(at(`plugins/codex/smart-todo-flow/skills/${skill}/agents/openai.yaml`)),
      `Codex agent metadata should exist for ${skill}`,
    );
    assert.equal(fs.existsSync(at(`codex/${skill}/agents/openai.yaml`)), false);
    assert.equal(
      fs.existsSync(at(`plugins/claude/smart-todo-flow/skills/${skill}/agents/openai.yaml`)),
      false,
      `Claude package should not contain Codex agent metadata for ${skill}`,
    );
  }
});

test('deterministic sync check reports no drift', () => {
  const script = at('scripts/sync-plugin-assets.mjs');
  assert.ok(fs.existsSync(script), 'sync script should exist');
  const result = spawnSync(process.execPath, [script, '--check'], {
    cwd: root,
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr || result.stdout);
});
