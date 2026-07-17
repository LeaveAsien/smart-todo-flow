## 项目管理

> 仅用于手动安装 fallback。通过 Claude Code 插件安装时，Claude 包自己的
> SessionStart hook 会注入等价的常驻规则，因此不要把本模板作为额外插件
> 安装步骤重复粘贴。

本项目用三份文档管理任务流程：

| 文档 | 定位 | 更新时机 |
|------|------|----------|
| `PLAN.md` | 全局规划：目标、阶段、方向 | 方向变化时更新 |
| `TODO.md` | 执行清单：当前要做的具体步骤 | `/todo` 生成；做完一项打 `[x]` |
| `CHANGELOG.md` | 变更记录：每次改动的记录 | 每完成一项 TODO 立即追加 |

### 工作流规则

- 讨论中产出**方向性/规划性内容**（多个方向、阶段划分、目标愿景）→ 先写 PLAN.md，再从中挑选生成 TODO
- 每完成一个 TODO 项 → 立即在 CHANGELOG.md 追加记录，同一批改动归在同一个标题下
- CHANGELOG 格式：`## YYYY-MM-DD (批次摘要)` + `- <动词> <描述>`
- 详细的 TODO 状态管理（生成、续接、阶段流转）见 `/todo`
- 会话交接使用 `/handoff` 生成 `HANDOFF.md`，记录待决定事项、设计理由和
  跨会话会丢失的上下文

手动 fallback 不包含 hooks。请从
`plugins/claude/smart-todo-flow/skills/` 复制完整的 `todo` 和 `handoff`
skill 目录；`todo` 目录包含自己的 `references/runtime.md`，`handoff` 则是
自包含的。并把这些规则保留在目标项目的 `CLAUDE.md` 中。
