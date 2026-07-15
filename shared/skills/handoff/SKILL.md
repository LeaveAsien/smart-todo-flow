---
name: handoff
description: >-
  Use when capturing decisions, implicit knowledge, in-progress work, and
  references to TODO or git that would otherwise be lost between sessions.
---

# Handoff

Generate `HANDOFF.md` with the context that would be lost between the current session and the next session. Do not duplicate content already in `TODO.md`, `CHANGELOG.md`, or git history; reference those sources instead.

# Information Source

Default to **conversation context only**: what was discussed, committed, decided, and left open during the current session.

Only read external sources such as `git log`, `TODO.md`, `PLAN.md`, and `git status` when conversation context is insufficient. For example, read them when handoff is requested at the start of a session to capture prior state.

## Runtime Integration

Read `references/runtime.md` when it exists for session-specific context guidance. Use it only to interpret the current session; the written `HANDOFF.md` remains the durable handoff artifact.

# Generating HANDOFF.md

## Sections

### 本次完成

List commit hashes only, one per line, without re-summarizing:

```markdown
## 本次完成

- f64cc21 fix(plugin): 修正安装命令路径
- c450434 docs: 安装文档更新
```

If there are uncommitted staged changes, note them as `(uncommitted)`.

### 进行中 / 未完成

List only work that is actually in progress: partially done, blocked, or represented by uncommitted changes. Do not list TODO items that have not started; they are already in `TODO.md`.

```markdown
## 进行中 / 未完成

- dev 分支 6 个 commit 未推远程，未合并 master
- git status: HANDOFF.md 未提交
```

### 待决定

This is the most important section. Capture only decisions genuinely discussed but not finalized. Do not invent hypothetical decisions or list topics that were never raised.

- Options considered and why no conclusion was reached
- Trade-offs the user is still weighing
- Questions raised but not answered

```markdown
## 待决定

- 插件发布节奏：用户想先本地验证再推远程，但完整安装流程仍待真实环境确认
```

If nothing was discussed but left open, write `无`. Never pad this section.

### 关键上下文

This is the second most important section. Capture ideas, design rationale, and decision context that informed choices but are not recorded in code or docs:

- Brainstorming ideas that were not implemented
- Why one option was chosen over another
- User preferences or constraints expressed in conversation
- Strategic thinking about project direction

```markdown
## 关键上下文

- Commit 规范选 Conventional Commits 而非自定义格式，主要为了可读性；自动 changelog/版本号工具链暂不作为当前目标
- Handoff 设计原则：引用不重复，重点写盲区；本次完成用 git hash，进行中引用 TODO 项号
```

If there is no such context, write `无`.

### 备注

Capture technical gotchas, runtime quirks, and workarounds discovered during the session. These are reference notes for future debugging, not project-direction context.

```markdown
## 备注

- PowerShell 默认编码可能影响中文输出，读取 markdown 时优先显式使用 UTF-8
```

This section is optional; omit it when there is nothing to note.

### 下一步

Provide one to three brief, actionable bullets:

```markdown
## 下一步

- 本地测试插件安装路径
- 同步安装和升级说明
```

# User Interaction

1. Gather the minimum context needed
2. Draft the full `HANDOFF.md` content in the conversation
3. Ask the user to review it, especially pending decisions or implicit knowledge that may be missing
4. Write `HANDOFF.md` only after the user confirms

# Rules

- Always overwrite `HANDOFF.md`; never append, because it represents the current session state
- Keep it short and reference `TODO.md`, `CHANGELOG.md`, or git instead of repeating them
- Prioritize `待决定` and `关键上下文`; if both are empty, prompt the user to consider what the next session should know
- Add the session date and topic below the heading: `> 本次会话：YYYY-MM-DD · topic`
- Keep session-specific behavior in `references/runtime.md`, not in the canonical skill
