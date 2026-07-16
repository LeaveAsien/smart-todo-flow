#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const { shouldRemindChangelog } = require('../lib/changelog-reminder');

let input;
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}

const toolInput = input && typeof input.tool_input === 'object' && input.tool_input
  ? input.tool_input
  : {};
const normalizedEditText = [
  toolInput.file_path,
  toolInput.path,
  toolInput.patch,
  toolInput.content,
]
  .filter((value) => typeof value === 'string')
  .join('\n');

if (shouldRemindChangelog(normalizedEditText)) {
  process.stdout.write('[smart-todo-flow] TODO item completed — ensure CHANGELOG.md is updated.');
}
