[English](README.md) | [中文](README.zh-CN.md)

# Smart TODO Flow

Smart TODO Flow 用三份普通 Markdown 文件，帮助 Claude Code 和 Codex 持续管理跨会话工作：

**PLAN.md → TODO.md → CHANGELOG.md**

它记录项目方向、下一步行动和已完成变更；另提供 handoff skill，保存不适合写进任务清单的决定与上下文。

## 工作原理

| 文件 | 用途 |
|------|------|
| PLAN.md | 目标、阶段和方向 |
| TODO.md | 当前执行清单 |
| CHANGELOG.md | 已完成工作的增量记录 |

典型流程：

~~~text
PLAN.md → /todo → 逐项执行 TODO.md → 更新 CHANGELOG.md → 下一阶段
~~~

工作流支持阻塞、跳过、依赖关系、临时子任务、git 完成建议和跨会话交接。参见[完整示例](examples/README.zh-CN.md)。

## 安装

Smart TODO Flow 通过 marketplace 插件安装。一个插件同时包含 todo、handoff 以及注入常驻工作流上下文所需的 hooks。

### Claude Code

~~~bash
claude plugin marketplace add LeaveAsien/smart-todo-flow
claude plugin install smart-todo-flow@smart-todo-flow
~~~

出现提示时批准插件 hooks。reload plugins 或新建 Claude Code 会话，然后尝试 /todo 和 /handoff。

### Codex

~~~bash
codex plugin marketplace add LeaveAsien/smart-todo-flow --ref master
codex plugin add smart-todo-flow@smart-todo-flow
~~~

使用当前环境已有的 Codex CLI；Codex Desktop 用户无需额外安装 CLI。批准插件 hooks，新建 Codex thread，然后尝试 $todo 和 $handoff。

> 本地 hooks 需要 PATH 中存在 Node.js。

## 可复制给 Agent 的安装 Prompt

~~~text
请在当前 Claude Code 或 Codex 环境中安装 Smart TODO Flow：https://github.com/LeaveAsien/smart-todo-flow

只使用仓库 README 中的 marketplace 插件安装方式，复用当前环境已有的 CLI。不要安装独立 skills，也不要修改项目的 CLAUDE.md、AGENTS.md 或 AGENT.md。

如果发现旧版 Smart TODO Flow，先列出准备删除的插件、marketplace 或旧 skill 条目及其准确路径，等待我确认。不要改动无关插件或 skills。

安装后让我批准插件 hooks，新建会话或 thread，并验证 todo 和 handoff。
~~~

## 使用方法

| 请求 | 结果 |
|------|------|
| /todo 或 $todo | 生成、查看或续接 TODO.md |
| 下一个 / 继续 | 执行下一项可行动任务 |
| 全部做完 | 连续执行所有剩余可行动任务 |
| 做第 3 项 | 选择指定任务 |
| 第 3 项阻塞了，因为…… | 记录阻塞任务及原因 |
| 跳过第 4 项 | 记录跳过任务 |
| 插入临时任务：…… | 添加临时子任务，不打断主线 |
| /handoff 或 $handoff | 为下一会话准备 HANDOFF.md，可选加入引用式上下文恢复路径 |
| 清空 todo | 用户确认本轮结束后清空 TODO.md |

任务状态：

~~~markdown
- [ ] 待处理
- [x] 已完成
- [-] 已阻塞
- [~] 已跳过
~~~

## 关键行为

- skill 只读 PLAN.md。
- TODO.md 是持久执行状态。
- 每完成一个 TODO 项，立即记录到 CHANGELOG.md。
- git 完成建议不会在未确认时自动勾选任务。
- 归档、清空和提交是相互独立的用户操作。
- 临时任务保持缩进，放在当前主线任务下面。

## 许可证

MIT
