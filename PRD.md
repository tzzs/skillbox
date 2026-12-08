# PRD

## Definition

Skillbox 是 local-first、跨 Agent 的 Agent Skills Package Manager：检测、导入、追踪、
分发、可视化 Claude Code / Codex / Cursor 等 Agent 使用的 Skills。

## Principles

- **Local First**：没有网络时，本地 Skills、library 与链接仍然可用。
- **User Ownership**：用户拥有 Skills 与仓库，没有 vendor lock-in。
- **Git Native**：Git 是同步协议；GitHub 只是默认云端 Provider，不是模型的一部分。
- **Reproducible**：同一个仓库在另一台设备上 `install` 后能恢复一致的 Skills 环境。
- **Agent Agnostic**：不属于任何一个 Agent，差异由 Adapter 层解决。
- **Registry/Provider Agnostic**：不绑定单一 Marketplace 或单一托管平台。
- **CLI First**：所有核心能力都能通过 CLI 使用，Web UI 不是必须依赖。

## Non-goals（第一阶段）

- 不自建中心化 Registry（优先 skills.sh / GitHub）。
- 不做 SaaS 云盘、Team / Billing / RBAC / Cloud Dashboard。
- 不定义新的 Skill 标准。
- 不强制桌面客户端。
- 不管理所有 Agent 配置（只管理 Skills）。
- 不做 Plugin marketplace、AI 自动生成 Skill、MCP/Rules/Prompts/Hooks 统一管理。

## UX stance

- Safe by default：破坏性操作需要确认，失败要可恢复。
- Explain state：`status` 说清楚每个 Skill 为什么是当前状态。
- Avoid Git complexity：默认流程不要求用户理解 Git；高级用户可以绕过（直接连 SSH/HTTPS remote）。
- 不把当前设备的绝对路径写进共享的 manifest/lockfile。
