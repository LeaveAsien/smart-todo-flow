[English](README.md) | [中文](README.zh-CN.md)

# Smart TODO Flow

Smart TODO Flow gives Claude Code and Codex a lightweight, persistent execution
memory built around **PLAN.md → TODO.md → CHANGELOG.md**. It keeps direction,
next actions, and completed changes readable across sessions without replacing
an issue tracker.

## How it works

| Document | Role | When to update |
|----------|------|----------------|
| PLAN.md | Goals, phases, and direction | When direction changes |
| TODO.md | Concrete execution checklist | Generate with /todo; mark items as they resolve |
| CHANGELOG.md | Incremental record of completed work | Append after each completed TODO item |

A typical cycle is:

~~~text
PLAN.md → /todo → TODO.md → implement items → CHANGELOG.md → next phase
~~~

The skill resumes unfinished work, tracks blocked and skipped items, supports
temporary sub-tasks, and can generate HANDOFF.md for context that does not
belong in TODO.md or CHANGELOG.md. See the
[complete walkthrough](examples/README.md).

## Distribution architecture

This repository is a catalog and source repository, not a plugin package root.
It contains two independently published plugin roots:

| Host | Plugin root | Skills |
|------|-------------|--------|
| Claude Code | [plugins/claude/smart-todo-flow](plugins/claude/smart-todo-flow/) | [todo](plugins/claude/smart-todo-flow/skills/todo/SKILL.md), [handoff](plugins/claude/smart-todo-flow/skills/handoff/SKILL.md) |
| Codex | [plugins/codex/smart-todo-flow](plugins/codex/smart-todo-flow/) | [todo](plugins/codex/smart-todo-flow/skills/todo/SKILL.md), [handoff](plugins/codex/smart-todo-flow/skills/handoff/SKILL.md) |

Each package owns its own manifest, hooks/hooks.json, hook runners, and skills.
Claude Code runs the Claude package hooks; Codex runs the Codex package hooks.
Neither package reaches into the other package at runtime. The repository root
only holds marketplace/catalog metadata plus shared sources, build scripts,
tests, examples, and manual-install templates.

## Installation

### Claude Code plugin (recommended)

Add the GitHub repository as a marketplace, then install the named plugin from
that marketplace:

~~~bash
claude plugin marketplace add LeaveAsien/smart-todo-flow
claude plugin install smart-todo-flow@smart-todo-flow
~~~

The Claude-only compatibility installer attempts to add the marketplace. If it
is already configured or the add fails, the script refreshes that marketplace
before installing; an unsuccessful refresh stops the installer:

~~~bash
curl -fsSL https://raw.githubusercontent.com/LeaveAsien/smart-todo-flow/master/install.sh | bash
~~~

Approve the Claude package's hook definitions when prompted. After installation,
use /reload-plugins where available or start a new Claude Code session, then
verify /todo and /handoff.

The local status hook requires Node.js on PATH. Its UserPromptSubmit event can
produce a local TODO snapshot when the host recognizes the status prompt; this
is a hook capability, not a guaranteed standalone UI command in every client.

### Codex plugin (recommended)

For a non-default Codex marketplace, first clone the repository to a stable
local path. Published instructions track the master branch:

~~~bash
git clone --branch master --single-branch https://github.com/LeaveAsien/smart-todo-flow.git "$HOME/.local/share/smart-todo-flow"
codex plugin marketplace add "$HOME/.local/share/smart-todo-flow"
codex plugin add smart-todo-flow@smart-todo-flow
~~~

On Windows PowerShell, the same fixed-path flow is:

~~~powershell
git clone --branch master --single-branch https://github.com/LeaveAsien/smart-todo-flow.git "$HOME\.local\share\smart-todo-flow"
codex plugin marketplace add "$HOME\.local\share\smart-todo-flow"
codex plugin add smart-todo-flow@smart-todo-flow
~~~

You may choose another stable clone path; pass the cloned **repository root** to
codex plugin marketplace add. Do not pass a Git URL to that command. Approve
the Codex package's hook definitions, start a new Codex thread, and verify
/todo or Use $todo plus /handoff or Use $handoff. The marketplace's top-level
name is smart-todo-flow, which is the name after @ in the install command.

### Manual fallback

Manual installation is available when the host plugin marketplace cannot be
used. Copy each **whole skill directory** so its support files remain beside
SKILL.md. The `todo` skill includes a host runtime adapter; `handoff` is
self-contained.

Claude Code source directories:

- [plugins/claude/smart-todo-flow/skills/todo](plugins/claude/smart-todo-flow/skills/todo/)
- [plugins/claude/smart-todo-flow/skills/handoff](plugins/claude/smart-todo-flow/skills/handoff/)

Copy them to ~/.claude/skills/todo and ~/.claude/skills/handoff. Then paste the
[Claude project-rules template](claude/claude-md-template.md) into the target
project's CLAUDE.md.

Codex source directories:

- [plugins/codex/smart-todo-flow/skills/todo](plugins/codex/smart-todo-flow/skills/todo/)
- [plugins/codex/smart-todo-flow/skills/handoff](plugins/codex/smart-todo-flow/skills/handoff/)

Copy them to ~/.codex/skills/todo and ~/.codex/skills/handoff. Copying the whole
directories preserves the TODO runtime adapter and Codex agents/openai.yaml.
Then paste the [Codex project-rules template](codex/agents-md-template.md) into
the target project's AGENTS.md or AGENT.md.

The root [claude](claude/) and [codex](codex/) templates are manual fallback
assets only. Plugin installs inject the equivalent always-on rules through
their own SessionStart hooks.

## Upgrading from the legacy layout

The next major release is a breaking publication-layout migration. Old cached
plugin copies may continue to work, but they do not switch to the isolated
packages automatically.

For Claude Code:

1. Run claude plugin marketplace update smart-todo-flow.
2. Remove the old installed copy through Claude's plugin manager and reinstall
   smart-todo-flow@smart-todo-flow.
3. Approve the Claude package hooks.
4. Run /reload-plugins or open a new session and verify /todo and /handoff.

For Codex:

1. Update or freshly clone the repository at the stable local marketplace path.
2. Refresh or re-add that local repository root as the marketplace.
3. Remove the old installed copy and run
   codex plugin add smart-todo-flow@smart-todo-flow again.
4. Approve the Codex package hooks, open a new thread, and verify /todo or
   Use $todo plus /handoff or Use $handoff.

For reproducible deployments, checkout a reviewed tag or commit in the local
clone after validating the upgrade rather than following a moving branch.

## Usage

Start with /todo. The skill detects the durable state:

- no TODO.md: propose a checklist from PLAN.md or the current request;
- unresolved items: report progress and resume;
- all items resolved: offer review, changelog, clear, commit, or a new round.

Codex users can explicitly say Use $todo or Use $handoff if natural slash
phrases are not picked up. Claude Code and Codex each ship the same local hook
events for session context, changelog reminders, and TODO-status handling, but
host UI exposure may differ.

### Task states

~~~markdown
- [ ] Not started
- [x] Done
- [-] Blocked (reason noted inline)
- [~] Skipped (reason noted inline)
~~~

### Common requests

| Request | Result |
|---------|--------|
| /todo | Generate, inspect, or resume TODO.md |
| /handoff | Generate HANDOFF.md for the next session |
| next / continue | Execute the next actionable item |
| finish all | Execute all remaining actionable items |
| do item 3 | Select a specific item |
| item 3 is blocked because... | Record a blocked item and reason |
| skip item 4 | Record a skipped item and reason |
| insert a temp task: ... | Add an indented temporary sub-task |
| clear todo | Clear TODO.md for a new round |

## Key behavior

- PLAN.md is read-only to the skill.
- TODO.md remains the durable execution source; Codex can mirror it into the
  current session plan.
- CHANGELOG.md is updated incrementally and adapts to the project's existing
  format.
- Git-aware suggestions never auto-complete TODO items.
- Archive, clear, and commit are independent actions.
- Git-dependent features are skipped gracefully outside Git repositories.

## License

MIT
