'use strict';

function buildRules() {
  return [
    '[smart-todo-flow] Project management rules:',
    '- Planning/directional content → write to PLAN.md first, then generate TODO',
    '- After completing a TODO item → immediately append to CHANGELOG.md',
    '- CHANGELOG format: ## YYYY-MM-DD (batch summary) + - <verb> <description>',
    '- Use /todo for task management (generate, resume, phase flow)',
  ].join('\n');
}

function progressBar(done, total, width) {
  const percent = total > 0 ? Math.round((done * 100) / total) : 0;
  const filled = Math.round((percent * width) / 100);
  return {
    percent,
    bar: '█'.repeat(filled) + '░'.repeat(width - filled),
  };
}

function stateSummary(counts) {
  const parts = [];
  if (counts.done > 0) parts.push(`✓ ${counts.done} done`);
  if (counts.pending > 0) parts.push(`○ ${counts.pending} pending`);
  if (counts.blocked > 0) parts.push(`✕ ${counts.blocked} blocked`);
  if (counts.skipped > 0) parts.push(`⊘ ${counts.skipped} skipped`);
  return parts.join('  ');
}

function formatSessionStatus(state) {
  if (!state || state.counts.total === 0) return '';

  const { percent, bar } = progressBar(state.counts.done, state.counts.total, 15);
  const header = state.phase ? `Phase ${state.phase}` : 'TODO';
  const lines = [
    '─── smart-todo-flow ───',
    `📋 ${header}  ${bar} ${percent}%  (${state.counts.done}/${state.counts.total})`,
    stateSummary(state.counts),
  ];

  if (state.next) {
    lines.push(`Next → ${state.next.temporary ? '⤷ ' : ''}${state.next.shortLabel}`);
  }

  return lines.join('\n');
}

function appendItems(lines, title, items, marker) {
  if (items.length === 0) return;
  lines.push('', `${title}:`);
  for (const item of items) {
    const temporaryMarker = item.temporary && marker !== '⤷ ' ? '⤷ ' : '';
    lines.push(`  ${marker}${temporaryMarker}${item.shortLabel}`);
    if (item.reason) lines.push(`    (blocked: ${item.reason})`);
  }
}

function formatDetailedStatus(state) {
  if (!state || state.counts.total === 0) return 'TODO.md exists but has no items.';

  const { percent, bar } = progressBar(state.counts.done, state.counts.total, 20);
  const title = state.phase ? `TODO Progress (Phase ${state.phase})` : 'TODO Progress';
  const lines = [
    `── ${title} ──`,
    '',
    `${bar}  ${percent}%  (${state.counts.done}/${state.counts.total})`,
    '',
    stateSummary(state.counts),
  ];

  appendItems(lines, 'Pending', state.items.pending.filter((item) => !item.temporary), '○ ');
  appendItems(lines, 'Temp', state.items.pending.filter((item) => item.temporary), '⤷ ');
  appendItems(lines, 'Blocked', state.items.blocked, '✕ ');
  appendItems(lines, 'Skipped', state.items.skipped, '⊘ ');
  appendItems(lines, 'Done', state.items.done, '✓ ');

  if (state.next) {
    lines.push('', `Next → ${state.next.temporary ? '⤷ ' : ''}${state.next.shortLabel}`);
  }
  lines.push('', '──────────────────────────────');

  return lines.join('\n');
}

module.exports = { buildRules, formatSessionStatus, formatDetailedStatus };
