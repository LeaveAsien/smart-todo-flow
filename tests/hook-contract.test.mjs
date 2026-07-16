import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...parts) => path.join(root, ...parts);

function makeProject() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'smart-todo-flow-hooks-'));
  fs.writeFileSync(path.join(directory, 'PLAN.md'), '# Plan\n\nShip the isolated plugins.\n', 'utf8');
  fs.writeFileSync(
    path.join(directory, 'TODO.md'),
    '# TODO\n\n<!-- phase: 2 -->\n\n- [x] Build shared core\n- [ ] [temp] Wire platform runner\n- [-] Review (blocked: waiting for approval)\n',
    'utf8',
  );
  return directory;
}

function makeProjectWithUnreadableTodo() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'smart-todo-flow-hooks-'));
  fs.mkdirSync(path.join(directory, 'TODO.md'));
  return directory;
}

function runRunner(platform, runner, input, options = {}) {
  const runnerPath = at('plugins', platform, 'smart-todo-flow', 'hooks', 'runners', `${runner}.js`);
  assert.ok(fs.existsSync(runnerPath), `${platform} runner should exist: ${runner}`);

  const result = spawnSync(process.execPath, [runnerPath], {
    cwd: options.processCwd || root,
    input: JSON.stringify(input),
    encoding: 'utf8',
    env: {
      ...process.env,
      ...options.env,
    },
  });

  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  return result.stdout.trim();
}

function parseOutput(stdout) {
  assert.notEqual(stdout, '', 'runner should emit JSON');
  return JSON.parse(stdout);
}

function readHooks(platform) {
  const file = at('plugins', platform, 'smart-todo-flow', 'hooks', 'hooks.json');
  assert.ok(fs.existsSync(file), `${platform} hooks config should exist`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

test('Claude SessionStart uses CLAUDE_PROJECT_DIR and preserves Claude output shape', () => {
  const project = makeProject();
  const output = parseOutput(runRunner('claude', 'session-start', {}, {
    env: { CLAUDE_PROJECT_DIR: project },
  }));

  assert.equal(output.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(output.hookSpecificOutput.additionalContext, /PLAN\.md[\s\S]*CHANGELOG\.md/);
  assert.match(output.hookSpecificOutput.additionalContext, /Phase 2/);
  assert.match(output.systemMessage, /Next → ⤷ Wire platform runner/);
});

test('Claude todo-status blocks todo-status and ignores unrelated prompts', () => {
  const project = makeProject();
  const options = { env: { CLAUDE_PROJECT_DIR: project } };
  const status = parseOutput(runRunner('claude', 'todo-status', { prompt: 'todo-status' }, options));

  assert.equal(status.decision, 'block');
  assert.match(status.reason, /TODO Progress \(Phase 2\)/);
  assert.match(status.reason, /Blocked:[\s\S]*waiting for approval/);
  assert.equal(runRunner('claude', 'todo-status', { prompt: 'continue' }, options), '');
});

test('Claude changelog reminder emits only for TODO completion edits', () => {
  const project = makeProject();
  const options = { env: { CLAUDE_PROJECT_DIR: project } };
  const completed = {
    tool_name: 'Edit',
    tool_input: {
      file_path: path.join(project, 'TODO.md'),
      old_string: '- [ ] item',
      new_string: '- [x] item',
    },
  };

  assert.match(runRunner('claude', 'changelog-remind', completed, options), /CHANGELOG\.md/);
  assert.equal(runRunner('claude', 'changelog-remind', {
    tool_name: 'Edit',
    tool_input: { file_path: path.join(project, 'README.md'), new_string: '- [x] example' },
  }, options), '');
});

test('Claude hooks config uses Node runners rooted at CLAUDE_PLUGIN_ROOT', () => {
  const config = readHooks('claude');
  const expected = {
    SessionStart: 'session-start.js',
    PostToolUse: 'changelog-remind.js',
    UserPromptSubmit: 'todo-status.js',
  };

  for (const [event, runner] of Object.entries(expected)) {
    const hook = config.hooks[event][0].hooks[0];
    assert.equal(hook.type, 'command');
    assert.equal(hook.command, 'node');
    assert.deepEqual(hook.args, [`\${CLAUDE_PLUGIN_ROOT}/hooks/runners/${runner}`]);
  }
  assert.equal(config.hooks.PostToolUse[0].matcher, 'Edit|Write');
});

test('Codex SessionStart obtains the project from stdin cwd without Claude environment', () => {
  const project = makeProject();
  const output = parseOutput(runRunner('codex', 'session-start', { cwd: project }, {
    env: { CLAUDE_PROJECT_DIR: '' },
  }));

  assert.match(output.additionalContext, /PLAN\.md[\s\S]*CHANGELOG\.md/);
  assert.match(output.additionalContext, /Phase 2/);
  assert.match(output.status, /Next → ⤷ Wire platform runner/);
  assert.equal(output.hookSpecificOutput, undefined);
});

test('Codex todo-status and changelog reminder normalize Codex hook input', () => {
  const project = makeProject();
  const status = parseOutput(runRunner('codex', 'todo-status', {
    cwd: project,
    prompt: 'todo-status',
  }, { env: { CLAUDE_PROJECT_DIR: '' } }));

  assert.equal(status.decision, 'block');
  assert.match(status.reason, /TODO Progress \(Phase 2\)/);
  assert.equal(runRunner('codex', 'todo-status', { cwd: project, prompt: 'continue' }, {
    env: { CLAUDE_PROJECT_DIR: '' },
  }), '');

  const reminder = runRunner('codex', 'changelog-remind', {
    cwd: project,
    tool_name: 'apply_patch',
    tool_input: { patch: '*** Update File: TODO.md\n- [ ] item\n+ [x] item' },
  }, { env: { CLAUDE_PROJECT_DIR: '' } });
  assert.match(reminder, /CHANGELOG\.md/);
  assert.equal(runRunner('codex', 'changelog-remind', {
    cwd: project,
    tool_name: 'apply_patch',
    tool_input: { patch: '*** Update File: README.md\n+ [x] example' },
  }, { env: { CLAUDE_PROJECT_DIR: '' } }), '');
});

test('Codex runners fall back to process.cwd when stdin cwd is absent', () => {
  const project = makeProject();
  const output = parseOutput(runRunner('codex', 'session-start', {}, {
    processCwd: project,
    env: { CLAUDE_PROJECT_DIR: '' },
  }));

  assert.match(output.status, /Phase 2/);
});

test('Codex hooks config uses Node runners rooted at PLUGIN_ROOT', () => {
  const config = readHooks('codex');
  const expected = {
    SessionStart: 'session-start.js',
    PostToolUse: 'changelog-remind.js',
    UserPromptSubmit: 'todo-status.js',
  };

  for (const [event, runner] of Object.entries(expected)) {
    const hook = config.hooks[event][0].hooks[0];
    assert.equal(hook.type, 'command');
    assert.equal(hook.command, 'node');
    assert.deepEqual(hook.args, [`\${PLUGIN_ROOT}/hooks/runners/${runner}`]);
  }
  assert.equal(config.hooks.PostToolUse[0].matcher, 'apply_patch|write_file');
});

test('session-start runners fail open when TODO.md cannot be read as a file', () => {
  for (const platform of ['claude', 'codex']) {
    const project = makeProjectWithUnreadableTodo();
    const input = platform === 'codex' ? { cwd: project } : {};
    const env = platform === 'claude'
      ? { CLAUDE_PROJECT_DIR: project }
      : { CLAUDE_PROJECT_DIR: '' };

    assert.equal(runRunner(platform, 'session-start', input, { env }), '');
  }
});

test('todo-status runners fail open when TODO.md cannot be read as a file', () => {
  for (const platform of ['claude', 'codex']) {
    const project = makeProjectWithUnreadableTodo();
    const input = platform === 'codex'
      ? { cwd: project, prompt: 'todo-status' }
      : { prompt: 'todo-status' };
    const env = platform === 'claude'
      ? { CLAUDE_PROJECT_DIR: project }
      : { CLAUDE_PROJECT_DIR: '' };

    assert.equal(runRunner(platform, 'todo-status', input, { env }), '');
  }
});

test('changelog runners ignore completion-like text outside the actual edit input', () => {
  const project = makeProject();
  const cases = [
    {
      platform: 'claude',
      input: {
        tool_name: 'Edit',
        tool_input: {
          file_path: path.join(project, 'README.md'),
          old_string: 'old',
          new_string: '- [ ] example',
        },
        tool_response: 'Unrelated metadata mentions TODO.md and [x].',
      },
      env: { CLAUDE_PROJECT_DIR: project },
    },
    {
      platform: 'codex',
      input: {
        cwd: project,
        tool_name: 'apply_patch',
        tool_input: { patch: '*** Update File: README.md\n- old\n+ [ ] example' },
        metadata: { note: 'Unrelated metadata mentions TODO.md and [x].' },
      },
      env: { CLAUDE_PROJECT_DIR: '' },
    },
  ];

  for (const { platform, input, env } of cases) {
    assert.equal(runRunner(platform, 'changelog-remind', input, { env }), '');
  }
});
