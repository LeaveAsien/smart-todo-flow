#!/usr/bin/env bash
set -e

# Claude Code compatibility installer only. This is not a cross-platform
# installer and does not install the independent Codex plugin package.
REPO="LeaveAsien/smart-todo-flow"
PLUGIN="smart-todo-flow"
MARKETPLACE="smart-todo-flow"

echo "Installing Smart TODO Flow for Claude Code only..."
if ! claude plugin marketplace add "$REPO"; then
  echo "Marketplace add failed; attempting to refresh the existing marketplace..."
  claude plugin marketplace update "$MARKETPLACE"
fi
claude plugin install "$PLUGIN@$MARKETPLACE"
echo "Approve the Claude hooks, then run /reload-plugins or start a new session."
