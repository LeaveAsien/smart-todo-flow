#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseTodo } = require('../lib/todo-state');
const { buildRules, formatSessionStatus } = require('../lib/session-context');

let input = {};
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  // SessionStart can fall back to the runner working directory.
}

const projectDir = typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd();
const todoFile = path.join(projectDir, 'TODO.md');
const planFile = path.join(projectDir, 'PLAN.md');

if (!fs.existsSync(todoFile) && !fs.existsSync(planFile)) {
  process.exit(0);
}

let status = '';
if (fs.existsSync(todoFile)) {
  try {
    status = formatSessionStatus(parseTodo(fs.readFileSync(todoFile, 'utf8')));
  } catch {
    process.exit(0);
  }
}

const rules = buildRules();
const output = {
  additionalContext: status ? `${rules}\n${status}` : rules,
};
if (status) output.status = status;

process.stdout.write(JSON.stringify(output));
