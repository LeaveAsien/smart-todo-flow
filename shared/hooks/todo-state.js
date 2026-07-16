'use strict';

function shortenLabel(text) {
  const value = String(text || '').trim();
  const chinese = value.indexOf('：');
  const ascii = value.indexOf(':');
  let boundary = -1;

  if (chinese >= 0 && ascii >= 0) boundary = Math.min(chinese, ascii);
  else if (chinese >= 0) boundary = chinese;
  else boundary = ascii;

  return boundary >= 0 ? value.slice(0, boundary).trim() : value;
}

function parseReason(label) {
  const match = label.match(/\(blocked:\s*(.*?)\)/i) || label.match(/（blocked:\s*(.*?)）/i);
  return match ? match[1].trim() : null;
}

function parseTodo(content) {
  const text = String(content || '');
  const phaseMatch = text.match(/<!--\s*phase:\s*(\S+)\s*-->/i);
  const items = {
    done: [],
    pending: [],
    blocked: [],
    skipped: [],
  };
  const stateByToken = {
    x: 'done',
    ' ': 'pending',
    '-': 'blocked',
    '~': 'skipped',
  };

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^(\s*)- \[([xX \-~])\] (.*)$/);
    if (!match) continue;

    const state = stateByToken[match[2].toLowerCase()];
    if (!state) continue;

    const explicitTemp = /^\[temp\]\s*/i.test(match[3]);
    const temporary = explicitTemp || match[1].length >= 2;
    const label = match[3].replace(/^\[temp\]\s*/i, '').trim();
    const reason = state === 'blocked' ? parseReason(label) : null;
    const displayLabel = reason ? label.replace(/\s*[（(]blocked:.*$/i, '').trim() : label;
    items[state].push({
      label,
      shortLabel: shortenLabel(displayLabel),
      temporary,
      reason,
    });
  }

  const counts = {
    done: items.done.length,
    pending: items.pending.length,
    blocked: items.blocked.length,
    skipped: items.skipped.length,
    total: 0,
  };
  counts.total = counts.done + counts.pending + counts.blocked + counts.skipped;

  const next = items.pending.find((item) => item.temporary)
    || items.pending.find((item) => !item.temporary)
    || null;

  return {
    phase: phaseMatch ? phaseMatch[1] : null,
    counts,
    items,
    next,
  };
}

module.exports = { parseTodo, shortenLabel };
