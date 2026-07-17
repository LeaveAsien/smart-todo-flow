[English](README.md) | [中文](README.zh-CN.md)

# Smart TODO Flow

Smart TODO Flow 为 Claude Code 和 Codex 提供围绕
**PLAN.md → TODO.md → CHANGELOG.md** 构建的轻量持久执行记忆。它让方向、
下一步行动和已完成变更能跨会话阅读，同时不取代 issue tracker。

## 工作原理

| 文档 | 定位 | 更新时机 |
|------|------|----------|
| PLAN.md | 目标、阶段和方向 | 方向变化时 |
| TODO.md | 具体执行清单 | 用 /todo 生成；事项处理后更新状态 |
| CHANGELOG.md | 已完成工作的增量记录 | 每完成一个 TODO 项后立即追加 |

典型流程：

~~~text
PLAN.md → /todo → TODO.md → 逐项实施 → CHANGELOG.md → 下一阶段
~~~

skill 会续接未完成工作、记录阻塞和跳过事项、支持临时子任务，并可生成
HANDOFF.md，保存不适合写入 TODO.md 或 CHANGELOG.md 的会话上下文。参见
[完整示例](examples/README.zh-CN.md)。

## 发布架构

本仓库是 catalog 和源码仓库，不再是插件包根目录。仓库包含两个独立发布的
插件根：

| 宿主 | 插件根 | Skills |
|------|--------|--------|
| Claude Code | [plugins/claude/smart-todo-flow](plugins/claude/smart-todo-flow/) | [todo](plugins/claude/smart-todo-flow/skills/todo/SKILL.md)、[handoff](plugins/claude/smart-todo-flow/skills/handoff/SKILL.md) |
| Codex | [plugins/codex/smart-todo-flow](plugins/codex/smart-todo-flow/) | [todo](plugins/codex/smart-todo-flow/skills/todo/SKILL.md)、[handoff](plugins/codex/smart-todo-flow/skills/handoff/SKILL.md) |

每个包都拥有自己的 manifest、hooks/hooks.json、hook runners 和 skills。
Claude Code 运行 Claude 包的 hooks；Codex 运行 Codex 包的 hooks。运行时，
任何一包都不会引用另一包。仓库根目录只保存 marketplace/catalog 元数据、
共享源码、构建脚本、测试、示例和手动安装模板。

## 安装

### Claude Code 插件（推荐）

先把 GitHub 仓库添加为 marketplace，再从该 marketplace 安装指定插件：

~~~bash
claude plugin marketplace add LeaveAsien/smart-todo-flow
claude plugin install smart-todo-flow@smart-todo-flow
~~~

仅面向 Claude 的兼容安装脚本会先尝试添加 marketplace。若它已配置或添加
失败，脚本会先刷新该 marketplace 再安装；刷新失败会停止安装：

~~~bash
curl -fsSL https://raw.githubusercontent.com/LeaveAsien/smart-todo-flow/master/install.sh | bash
~~~

出现提示时，批准 Claude 包自己的 hook 定义。安装后，在支持的环境中运行
/reload-plugins，或新建 Claude Code 会话，再验证 /todo 和 /handoff。

本地状态 hook 需要 PATH 中存在 Node.js。它的 UserPromptSubmit 事件可在宿主
识别状态提示时生成本地 TODO 快照；这是 hook 能力，不保证每个客户端都提供
同名的独立 UI 命令。

### Codex 插件（推荐）

非默认 Codex marketplace 需要先把仓库 clone 到稳定的本地路径。发布文档
跟踪 master 分支：

~~~bash
git clone --branch master --single-branch https://github.com/LeaveAsien/smart-todo-flow.git "$HOME/.local/share/smart-todo-flow"
codex plugin marketplace add "$HOME/.local/share/smart-todo-flow"
codex plugin add smart-todo-flow@smart-todo-flow
~~~

Windows PowerShell 使用同样的固定路径流程：

~~~powershell
git clone --branch master --single-branch https://github.com/LeaveAsien/smart-todo-flow.git "$HOME\.local\share\smart-todo-flow"
codex plugin marketplace add "$HOME\.local\share\smart-todo-flow"
codex plugin add smart-todo-flow@smart-todo-flow
~~~

你也可以选择其他稳定的 clone 路径；传给 codex plugin marketplace add 的
必须是 clone 后的**仓库根目录**，不要传 Git URL。批准 Codex 包自己的 hook
定义，新建 Codex thread，然后验证 /todo 或 使用 $todo，以及 /handoff 或
使用 $handoff。marketplace 顶层 name 是 smart-todo-flow，因此安装命令中
@ 后也使用这个名称。

### 手动 fallback

宿主无法使用 plugin marketplace 时，可以手动安装。必须复制每个
**完整 skill 目录**，让支持文件与 SKILL.md 保持在一起。`todo` skill 包含
宿主 runtime adapter；`handoff` 是自包含的。

Claude Code 源目录：

- [plugins/claude/smart-todo-flow/skills/todo](plugins/claude/smart-todo-flow/skills/todo/)
- [plugins/claude/smart-todo-flow/skills/handoff](plugins/claude/smart-todo-flow/skills/handoff/)

将它们分别复制到 ~/.claude/skills/todo 和 ~/.claude/skills/handoff，然后把
[Claude 项目规则模板](claude/claude-md-template.zh-CN.md) 粘贴到目标项目的
CLAUDE.md。

Codex 源目录：

- [plugins/codex/smart-todo-flow/skills/todo](plugins/codex/smart-todo-flow/skills/todo/)
- [plugins/codex/smart-todo-flow/skills/handoff](plugins/codex/smart-todo-flow/skills/handoff/)

将它们分别复制到 ~/.codex/skills/todo 和 ~/.codex/skills/handoff。复制完整
目录会同时保留 TODO runtime adapter 和 Codex agents/openai.yaml。然后把
[Codex 项目规则模板](codex/agents-md-template.zh-CN.md) 粘贴到目标项目的
AGENTS.md 或 AGENT.md。

仓库根部的 [claude](claude/) 和 [codex](codex/) 模板仅用于手动 fallback。
插件安装时，由各自的 SessionStart hook 注入等价的常驻规则。

## 从旧发布布局升级

下一个 major 版本会进行破坏性的发布布局迁移。旧缓存中的插件副本可能继续
工作，但不会自动切换到隔离后的插件包。

Claude Code：

1. 运行 claude plugin marketplace update smart-todo-flow。
2. 通过 Claude 插件管理器移除旧安装，再安装
   smart-todo-flow@smart-todo-flow。
3. 批准 Claude 包的 hooks。
4. 运行 /reload-plugins 或新建会话，验证 /todo 和 /handoff。

Codex：

1. 更新稳定 marketplace 路径中的仓库，或重新 clone。
2. 刷新或重新添加该本地仓库根目录作为 marketplace。
3. 移除旧安装，再运行 codex plugin add smart-todo-flow@smart-todo-flow。
4. 批准 Codex 包的 hooks，新建 thread，验证 /todo 或 使用 $todo，以及
   /handoff 或 使用 $handoff。

需要可复现部署时，在完成升级验证后，把本地 clone checkout 到已审阅的 tag
或 commit，不要长期跟随移动分支。

## 使用方法

从 /todo 开始。skill 会检测持久状态：

- 没有 TODO.md：根据 PLAN.md 或当前请求提议执行清单；
- 存在未处理事项：报告进度并续接；
- 所有事项已处理：提供检查、changelog、清空、提交或新一轮选项。

如果自然的 slash 短语未触发，Codex 用户可以明确说 使用 $todo 或
使用 $handoff。Claude Code 与 Codex 都提供会话上下文、changelog 提醒和
TODO 状态处理的同类本地 hook 事件，但宿主 UI 的暴露方式可能不同。

### 任务状态

~~~markdown
- [ ] 未开始
- [x] 已完成
- [-] 阻塞（原因写在行内）
- [~] 跳过（原因写在行内）
~~~

### 常用请求

| 请求 | 结果 |
|------|------|
| /todo | 生成、检查或续接 TODO.md |
| /handoff | 为下一会话生成 HANDOFF.md |
| 下一个 / 继续 | 执行下一个可行动事项 |
| 全部做完 | 执行所有剩余的可行动事项 |
| 做第 3 项 | 选择指定事项 |
| 第 3 项阻塞了，因为…… | 记录阻塞事项及原因 |
| 跳过第 4 项 | 记录跳过事项及原因 |
| 插入临时任务：…… | 添加缩进的临时子任务 |
| 清空 todo | 清空 TODO.md，开始新一轮 |

## 关键行为

- skill 只读 PLAN.md。
- TODO.md 始终是持久执行状态源；Codex 可将其镜像到当前会话 plan。
- CHANGELOG.md 增量更新，并适配项目已有格式。
- git 感知建议绝不会自动完成 TODO 项。
- 归档、清空和提交是相互独立的操作。
- 不在 git 仓库时，会安全跳过依赖 git 的功能。

## 许可证

MIT
