import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mappings = [
  ['shared/skills/todo/SKILL.md', 'plugins/claude/smart-todo-flow/skills/todo/SKILL.md'],
  ['shared/skills/todo/SKILL.md', 'plugins/codex/smart-todo-flow/skills/todo/SKILL.md'],
  ['shared/skills/handoff/SKILL.md', 'plugins/claude/smart-todo-flow/skills/handoff/SKILL.md'],
  ['shared/skills/handoff/SKILL.md', 'plugins/codex/smart-todo-flow/skills/handoff/SKILL.md'],
  ['shared/hooks/todo-state.js', 'plugins/claude/smart-todo-flow/hooks/lib/todo-state.js'],
  ['shared/hooks/todo-state.js', 'plugins/codex/smart-todo-flow/hooks/lib/todo-state.js'],
  ['shared/hooks/session-context.js', 'plugins/claude/smart-todo-flow/hooks/lib/session-context.js'],
  ['shared/hooks/session-context.js', 'plugins/codex/smart-todo-flow/hooks/lib/session-context.js'],
  ['shared/hooks/changelog-reminder.js', 'plugins/claude/smart-todo-flow/hooks/lib/changelog-reminder.js'],
  ['shared/hooks/changelog-reminder.js', 'plugins/codex/smart-todo-flow/hooks/lib/changelog-reminder.js'],
];

const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--check') || args.length > 1) {
  console.error('Usage: node scripts/sync-plugin-assets.mjs [--check]');
  process.exit(2);
}

const checkOnly = args[0] === '--check';
let drift = false;

for (const [sourceRelative, destinationRelative] of mappings) {
  const source = path.join(root, ...sourceRelative.split('/'));
  const destination = path.join(root, ...destinationRelative.split('/'));

  if (!fs.existsSync(source)) {
    console.error(`Missing canonical source: ${sourceRelative}`);
    drift = true;
    continue;
  }

  if (checkOnly) {
    if (!fs.existsSync(destination)) {
      console.error(`Missing generated file: ${destinationRelative}`);
      drift = true;
      continue;
    }

    if (!fs.readFileSync(source).equals(fs.readFileSync(destination))) {
      console.error(`Generated file is out of sync: ${destinationRelative}`);
      drift = true;
    }
    continue;
  }

  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
  console.log(`Synced ${sourceRelative} -> ${destinationRelative}`);
}

if (drift) {
  process.exitCode = 1;
} else if (checkOnly) {
  console.log(`Plugin assets are in sync (${mappings.length} mappings).`);
}
