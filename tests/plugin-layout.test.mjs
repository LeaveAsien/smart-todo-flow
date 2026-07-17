import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...parts) => path.join(root, ...parts);
const readJson = (...parts) => JSON.parse(fs.readFileSync(at(...parts), 'utf8'));

test('Claude and Codex use separate plugin roots', () => {
  assert.ok(
    fs.existsSync(at('plugins', 'claude', 'smart-todo-flow', '.claude-plugin', 'plugin.json')),
    'Claude plugin manifest should exist in its package root',
  );
  assert.ok(
    fs.existsSync(at('plugins', 'codex', 'smart-todo-flow', '.codex-plugin', 'plugin.json')),
    'Codex plugin manifest should exist in its package root',
  );
  assert.equal(fs.existsSync(at('plugins', 'claude', 'smart-todo-flow', '.codex-plugin')), false);
  assert.equal(fs.existsSync(at('plugins', 'codex', 'smart-todo-flow', '.claude-plugin')), false);
});

test('repository root is a catalog root, not a plugin root', () => {
  assert.equal(fs.existsSync(at('.claude-plugin', 'plugin.json')), false);
  assert.ok(fs.existsSync(at('.claude-plugin', 'marketplace.json')));
  assert.ok(fs.existsSync(at('.agents', 'plugins', 'marketplace.json')));
  assert.equal(fs.existsSync(at('skills', 'todo')), false);
  assert.equal(fs.existsSync(at('skills', 'handoff')), false);
  assert.equal(fs.existsSync(at('hooks')), false);
  assert.equal(fs.existsSync(at('codex', 'todo')), false);
  assert.equal(fs.existsSync(at('codex', 'handoff')), false);
  assert.equal(fs.existsSync(at('claude', 'claude-md-template.md')), false);
  assert.equal(fs.existsSync(at('claude', 'claude-md-template.zh-CN.md')), false);
  assert.equal(fs.existsSync(at('codex', 'agents-md-template.md')), false);
  assert.equal(fs.existsSync(at('codex', 'agents-md-template.zh-CN.md')), false);
});

test('published documentation does not advertise manual skill installation', () => {
  for (const readme of ['README.md', 'README.zh-CN.md']) {
    const content = fs.readFileSync(at(readme), 'utf8');
    assert.doesNotMatch(content, /manual fallback|manual installation|手动 fallback|手动安装/i);
    assert.doesNotMatch(content, /\.claude\/skills|\.codex\/skills/i);
  }
});

test('marketplaces point to their isolated plugin packages', () => {
  assert.ok(
    fs.existsSync(at('.agents', 'plugins', 'marketplace.json')),
    'Codex marketplace should exist at the repository catalog root',
  );
  const claudeMarketplace = readJson('.claude-plugin', 'marketplace.json');
  const codexMarketplace = readJson('.agents', 'plugins', 'marketplace.json');

  assert.equal(claudeMarketplace.plugins.length, 1);
  assert.equal(claudeMarketplace.plugins[0].source, './plugins/claude/smart-todo-flow');

  assert.equal(codexMarketplace.plugins.length, 1);
  assert.deepEqual(codexMarketplace.plugins[0], {
    name: 'smart-todo-flow',
    source: {
      source: 'local',
      path: './plugins/codex/smart-todo-flow',
    },
    policy: {
      installation: 'AVAILABLE',
      authentication: 'ON_INSTALL',
    },
    category: 'Productivity',
  });
});
