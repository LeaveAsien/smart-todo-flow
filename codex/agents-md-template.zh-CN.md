## 项目管理

> 仅用于手动安装 fallback。通过 Codex 插件安装时，Codex 包自己的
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
- 会话交接使用 `/handoff` 生成 `HANDOFF.md`，记录待决定事项、设计理由和跨 Codex 会话会丢失的上下文

### Codex 注意事项

- 手动 fallback 不包含 hooks，因此需要把这些常驻规则保留在
  `AGENTS.md` / `AGENT.md`。
- 从 `plugins/codex/smart-todo-flow/skills/` 复制两个完整 skill 目录：
  `todo` 负责任务状态，`handoff` 负责会话交接。保留 TODO 的
  `references/runtime.md` 和两个 `agents/openai.yaml`；`handoff` 的正文
  规则是自包含的。
- Codex 插件包拥有自己的 hooks。插件安装时批准这些定义，并新建 thread，
  以可靠加载已安装的 skills 和 hooks。
