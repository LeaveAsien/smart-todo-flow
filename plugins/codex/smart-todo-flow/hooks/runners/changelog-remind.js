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

if (shouldRemindChangelog(JSON.stringify(input))) {
  process.stdout.write('[smart-todo-flow] TODO item completed — ensure CHANGELOG.md is updated.');
}
