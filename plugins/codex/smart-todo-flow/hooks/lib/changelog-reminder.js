'use strict';

function shouldRemindChangelog(normalizedEditText) {
  const text = String(normalizedEditText || '');
  return /TODO\.md/i.test(text) && /\[x\]/i.test(text);
}

module.exports = { shouldRemindChangelog };
