#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseTodo } = require('../lib/todo-state');
const { formatDetailedStatus } = require('../lib/session-context');

let input;
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}

if (!/todo-status/i.test(String(input.prompt || ''))) {
  process.exit(0);
}

const projectDir = typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd();
const todoFile = path.join(projectDir, 'TODO.md');
const reason = fs.existsSync(todoFile)
  ? formatDetailedStatus(parseTodo(fs.readFileSync(todoFile, 'utf8')))
  : 'No active TODO.';

process.stdout.write(JSON.stringify({ decision: 'block', reason }));
