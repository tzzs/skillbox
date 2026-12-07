# Skillbox

> **Local-first、跨 Agent 的 Agent Skills Package Manager。**
> 统一管理 Claude Code、Codex 等 AI Agent 使用的 Skills —— 检测、导入、追踪、分发、可视化。

---

## What is Skillbox

AI Coding Agent 数量增加，Skills 正在成为新的开发者资产，但目前生态碎片化严重：

```
Claude Code   →  ~/.claude/skills
Codex         →  ~/.codex/skills
Cursor        →  .cursor/skills
...           →  每个 Agent 一套自己的目录
```

Skillbox 像一个 **Agent Skills Package Manager**，把散落在各 Agent 目录的 Skills 统一收编：

- 自动**检测**本机已安装的 Claude Code / Codex，扫描它们目录里的既有 Skills
- 一键 **Import** 导入外部 Skills，纳入 `skillbox.yaml`（manifest）管理
- 生成 `skillbox.lock`（lockfile），用 SHA-256 **integrity** 追踪每个 Skill 的内容
- 在 `~/.skillbox/library` 建立 **canonical library**，再按配置的 link strategy（symlink / junction / copy）分发链接给各 Agent
- 通过 **CLI**、**交互菜单**、**本地 Web UI** 三种入口管理，全部共享 `@skillbox/core` 同一套核心逻辑

> 当前版本 **V0.1 — Local Management**：专注本机单仓库管理。
> Git Sync / GitHub 集成 / Marketplace / Fork-Diff-Merge 等能力见下方 [Roadmap](#roadmap)。

---

## Quick Start

### npx 一键使用

在任意 Skill 仓库目录下执行（Node.js ≥ 20）：

```bash
npx @skillbox/cli
```

首次运行会自动执行入门引导（无需额外阅读文档）：

1. **Step 1 · Detect agents** —— 检测本机已安装的 Agent
2. **Step 2 · Scan existing skills** —— 扫描既有 Skills，并询问是否导入
3. **Step 3 · Connect GitHub** —— 可跳过，之后随时用 `skillbox connect` 连接

之后进入主菜单：`My Skills / Agents / Import Existing Skills / Create Skill / Open Web UI / Settings / Exit`。

### 命令速查表

直接使用 CLI 子命令（所有命令行为与交互菜单一致）。下表由 CLI 源码生成，
`pnpm --filter @skillbox/cli docs:sync` 重新生成；测试会阻止它漂移。

<!-- BEGIN: command-reference -->

```text
skillbox list                          List every skill in the current repository
skillbox agents                        Detect the configured agents and their skill counts
skillbox create <name>                 Scaffold a new skill and register it with the repository
skillbox remove <name>                 Remove a skill (config only by default)
skillbox enable <name>                 Enable a skill for an agent
skillbox disable <name>                Disable a skill for an agent
skillbox install                       Install/restore the repository (reconcile skills and agent links; --frozen-lockfile never touches skillbox.lock)
skillbox adopt                         Adopt existing agent skills into the personal library (<home>/personal); idempotent
skillbox status                        Show the full repository status (Repository, Skills, Agents, Git remote state)
skillbox sync                          Sync skills: Scan → Detect → Secret Scan → Pull → Resolve → Commit → Push
skillbox pull                          Fetch + merge remote changes, then reconcile and regenerate the lockfile
skillbox push                          Push local commits to the remote (requires a connected GitHub account)
skillbox connect                       Connect a GitHub account via Device Flow so Git Sync can push
skillbox disconnect                    Disconnect GitHub — removes only local credentials and connection metadata
skillbox migrate                       Migrate skillbox.yaml / skillbox.lock / config.json to the current schema versions
skillbox rollback [id]                 List recoverable backups, or restore one with `skillbox rollback <id>`
skillbox recover                       List operations interrupted mid-write that block further mutations, or resolve one
skillbox doctor                        Diagnose the environment and repository (git, node, config, manifest/lockfile, agents, links, credentials)
skillbox search [query]                Search the skill marketplace (skills.sh + GitHub); empty query shows popular skills
skillbox add <source>                  Add a skill from the marketplace: resolve → risk-pattern review → pick agent → install
skillbox outdated                      Compare installed revisions against the latest upstream (M16.1)
skillbox update [name]                 Update a managed skill to the latest upstream revision (M16.2); with no [name], updates every outdated managed skill. Agent links are preserved.
skillbox cache                         Manage the skillbox download cache
skillbox cache clean                   Remove all cached skill downloads
skillbox fork <name>                   Fork a managed skill into the repository (M17.1): copy the runtime, snapshot the base revision, keep upstream tracking
skillbox vendor <name>                 Vendor a managed or forked skill (M18): localize the runtime and clear upstream tracking
skillbox edit <name>                   Open a skill in your editor (M17.2); editing a managed skill converts it to a fork
skillbox diff <name>                   Show local changes (M19.4): managed → current vs latest; forked → base/local/upstream
skillbox merge <name>                  Merge upstream changes into a fork (M20, 3-way); --continue finishes a resolved merge, --abort restores the pre-merge state
skillbox fleet                         Orchestrate skillbox install/update/status across remote hosts over SSH
skillbox fleet list                    List the hosts configured in .skillbox/fleet.yaml
skillbox fleet host                    Add, edit, or remove hosts in .skillbox/fleet.yaml
skillbox fleet host add <name> <host>  Add a host to .skillbox/fleet.yaml
skillbox fleet host edit <name>        Edit a host in .skillbox/fleet.yaml
skillbox fleet host remove <name>      Remove a host from .skillbox/fleet.yaml
skillbox fleet install                 Run `skillbox install` on the selected fleet hosts over SSH
skillbox fleet update [name]           Run `skillbox update` on the selected fleet hosts over SSH; with [name], updates only that managed skill
skillbox fleet status                  Run `skillbox status` on the selected fleet hosts over SSH
skillbox fleet sync                    Run `skillbox sync --multi-device` on the selected fleet hosts over SSH — each host must already be `skillbox connect`-ed
skillbox fleet ping                    Probe SSH connectivity to the selected fleet hosts without running skillbox
skillbox fleet remove <name>           Remove a skill (config only by default) on the selected fleet hosts over SSH
skillbox fleet enable <name>           Enable a skill for an agent on the selected fleet hosts over SSH
skillbox fleet disable <name>          Disable a skill for an agent on the selected fleet hosts over SSH
skillbox web                           Start the Skillbox web UI (default 127.0.0.1:43821)
```

<!-- END: command-reference -->

运行 `skillbox --help` 查看参数细节。

### 多设备指南（Multi-device Restore）

Skillbox 用 Git 作为多设备间的同步通道：仓库里 `skillbox.yaml` + `skillbox.lock` 描述全部 Skills 的期望状态，`npx @skillbox/cli install` 在任何一台机器上都能把仓库内容恢复成可用的本地安装。

**首次在一台新设备上使用：**

```bash
# 1) 克隆 Skill 仓库（Git 与 GitHub 授权在 connect 时完成）
git clone https://github.com/<you>/<skills-repo>.git
cd <skills-repo>

# 2) 恢复本地安装：reconcile manifest → 重建 canonical library → 链接到各 Agent
npx @skillbox/cli install
```

`install` 会恢复（restore）以下内容：

- **Local**（`local:` source）—— 校验磁盘内容与 lockfile integrity，缺失/损坏则从仓库恢复
- **Forked / Vendored** —— 按 manifest 中的来源重新检出
- **Managed**（git/github source，0.2+）—— 从远端重新下载并锁定 integrity

**同步到远端（推）：**

```bash
skillbox connect           # 首次：GitHub Device Flow 授权并绑定 origin
skillbox sync              # 之后：扫描 → 检测 → 秘钥扫描 → pull → resolve → commit → push
```

**在仓库停滞时恢复本地一致性：**

```bash
skillbox pull              # 拉取远端他人变更，重新 reconcile 并更新 lockfile
skillbox status            # 查看 Skills / Agents / Git 三块状态
```

> `sync` 只自动提交 skillbox 管理的路径（`skillbox.yaml` / `skillbox.lock` / `skills/`），
> 不会碰你在仓库里手动添加的其他文件。推送到远端前要求 GitHub 已连接，否则命令明确报错并提示先运行 `skillbox connect`。

### 首次使用视角：一个最小例子

```bash
# 1) 进入你的 skill 仓库目录
cd ~/my-skills

# 2) 创建第一个 Skill
skillbox create my-review-skill -d "Code review skill"

# 3) 查看状态
skillbox status

# 4) 开启 Web UI 可视化（默认浏览器自动打开）
skillbox web
```

## Supported Agents

默认注册的适配器（由 `@skillbox/core` 的 registry 生成）：

<!-- BEGIN: agent-reference -->

| Agent          | Adapter ID |
| -------------- | ---------- |
| Claude         | `claude`   |
| Codex          | `codex`    |
| Cursor         | `cursor`   |
| Gemini CLI     | `gemini`   |
| OpenCode       | `opencode` |
| Windsurf       | `windsurf` |
| GitHub Copilot | `copilot`  |

<!-- END: agent-reference -->

## Features

能力清单以代码与测试为准：`packages/core/src`、`packages/cli/src`、`apps/web/src`。
每个 Skill 的状态（`ready/modified/outdated/conflict/missing/broken`）由 lockfile 与磁盘内容比对得出。

## Installation

完整安装说明（系统要求、从源码构建、本地打包安装验证）见 **[INSTALLATION.md](./INSTALLATION.md)**。

系统要求一句话版：Node.js ≥ 20、pnpm、系统 Git（`sync/pull/push/connect` 与 Reconcile 依赖）。

## Roadmap

- **0.2 — Git Sync** ✅ 已落地：Git client、GitHub App device flow、私仓 transport（Credential Bridge 注入
  `sync/pull/push`）、`skillbox sync/pull/push/connect/disconnect/status`、secret scan、multi-device。
  连接状态、remote/ahead/behind 与 connect 的仓库编排（建/选私仓、`git init`、绑定 origin）由
  `@skillbox/core/sync`（RepositorySync）提供。
- **0.3 — Marketplace / Registry** ✅ 已落地：`search`、`add`、managed cache、`git:` / GitLab / Bitbucket source、
  `outdated` / `update`、Web Explore/Install/Updates；安全预览优先复用 managed cache。
- **0.4 — Skill Lifecycle** ✅ 已落地：`fork` / `vendor` / `diff` / Restore / 3-way merge（含 `--continue` / `--abort`）、
  通用 CLI/Web rollback 与操作恢复记录。
- **安全层（P1）** ✅ 已落地：安装前 Security Scan、Web 风险展示、`.skillboxignore`。
- **Hermetic CLI E2E** ✅ 已覆盖 git-free、bare remote、connect、授权失败、私仓认证失败旅程；三平台真实环境验收仍需发布前执行。
- **Fleet — 多服务器编排** ✅ 已落地：`skillbox fleet list/install/update/status` 通过 SSH 在
  `.skillbox/fleet.yaml` 配置的（或 `--ssh [user@]host[:port]` 临时指定的）远程主机上批量运行
  `skillbox install/update/status`；单台主机失败不影响其余主机，结果按主机逐行汇总。CLI 与 Web UI
  （侧栏 Fleet 页）均已接入；远程主机需预先安装 `skillbox` 与其自身的 skill 仓库。

> 权威状态清单以 **[GAP_ANALYSIS.md](./GAP_ANALYSIS.md)** 为准，本 Roadmap 只做概览。

## Architecture Summary

```
          ┌───────────────────────────────┐
          │   skillbox CLI (Commander)     │
          │   skillbox 交互 (interactive)  │
          │   skillbox web (Hono + React)  │
          └───────────────────────────────┘
                         │  共享同一套业务逻辑
          ┌──────────────▼──────────────┐
          │      @skillbox/core         │
          └──────────────▲──────────────┘
                         │
          ┌──────────────┴──────────────┐
          │  Filesystem / Agent / Runtime│
          │  Manifest / Lockfile /      │
          │  Reconcile / Library        │
          └─────────────────────────────┘
```

- **Monorepo**：`apps/web`（前端）、`packages/core`（领域与服务）、`packages/cli`、`packages/shared`、`packages/testing`
- **Single Source of Truth**：CLI / 交互 / Web 三者只允许调用 `@skillbox/core`，禁止各自实现一套逻辑

完整架构见 **[ARCHITECTURE.md](./ARCHITECTURE.md)**。

## 项目文档索引

| 文档                                               | 说明                                                |
| -------------------------------------------------- | --------------------------------------------------- |
| [PRD.md](./PRD.md)                                 | 产品需求文档（Product Requirements Document）       |
| [SKILLBOX_SPEC.md](./SKILLBOX_SPEC.md)             | 技术规格（Specification）                           |
| [ARCHITECTURE.md](./ARCHITECTURE.md)               | 架构设计（Architecture）                            |
| [MVP_TASKS.md](./MVP_TASKS.md)                     | MVP 开发任务清单（含 0.1.0 E2E 验收、发布检查清单） |
| [GAP_ANALYSIS.md](./GAP_ANALYSIS.md)               | 代码 vs 文档的差距清单                              |
| [INSTALLATION.md](./INSTALLATION.md)               | 安装/构建文档                                       |
| [CONTRIBUTING.md](./CONTRIBUTING.md)               | 贡献指南                                            |
| [docs/e2e-acceptance.md](./docs/e2e-acceptance.md) | 0.1.0 E2E 验收分步手册                              |

## CI

Linux / macOS / Windows 三平台矩阵 CI（lint + typecheck + test + build）：

[![CI](https://github.com/tzzs/skillbox/actions/workflows/ci.yml/badge.svg)](https://github.com/tzzs/skillbox/actions/workflows/ci.yml)

> CI 状态来自 `tzzs/skillbox` GitHub Actions。

## Contributing

欢迎参与。请阅读 **[CONTRIBUTING.md](./CONTRIBUTING.md)**：工作流、commit 规范、测试要求。

## License

[MIT](./LICENSE)（PRD / idea 未指定协议，默认选用 MIT；如改用 Apache-2.0 等，替换 `LICENSE` 文件并在各 package 同步即可）
