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

test('published installation uses plugin marketplaces and includes agent prompts', () => {
  const english = fs.readFileSync(at('README.md'), 'utf8');
  const chinese = fs.readFileSync(at('README.zh-CN.md'), 'utf8');

  for (const content of [english, chinese]) {
    assert.match(content, /claude plugin install smart-todo-flow@smart-todo-flow/);
    assert.match(
      content,
      /codex plugin marketplace add LeaveAsien\/smart-todo-flow --ref master/,
    );
    assert.match(content, /codex plugin add smart-todo-flow@smart-todo-flow/);
    assert.doesNotMatch(content, /git clone/);
  }

  assert.match(english, /Copyable agent prompt/);
  assert.match(chinese, /可复制给 Agent 的安装 Prompt/);
  assert.equal((english.match(/Copyable agent prompt/g) || []).length, 1);
  assert.equal((chinese.match(/可复制给 Agent 的安装 Prompt/g) || []).length, 1);
  assert.doesNotMatch(english, /Upgrading from the legacy layout|For contributors/);
  assert.doesNotMatch(chinese, /从旧布局升级|参与开发/);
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

test('published packages use the 3.0.0 isolation release version', () => {
  const claudeMarketplace = readJson('.claude-plugin', 'marketplace.json');
  const claudeManifest = readJson(
    'plugins',
    'claude',
    'smart-todo-flow',
    '.claude-plugin',
    'plugin.json',
  );
  const codexManifest = readJson(
    'plugins',
    'codex',
    'smart-todo-flow',
    '.codex-plugin',
    'plugin.json',
  );

  assert.equal(claudeMarketplace.plugins[0].version, '3.0.0');
  assert.equal(claudeManifest.version, '3.0.0');
  assert.equal(codexManifest.version, '3.0.0');
});
