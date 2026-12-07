# GAP analysis

本文件只记录**尚未被代码与测试表达**的决定。功能现状、测试数量、命令与路由清单都从
代码生成，不再手工维护（README 的命令表与 Agent 表由测试校验）。

## Open decisions

- **本地即最新**：`source.type === 'local'` 时，写操作会把磁盘现状写入 lockfile 作为新
  基线（`LOCKFILE_BASELINE_UPDATED`），`modified` 随之消失。这是定义，不是缺陷。
  验收时要在任何写操作之前读取 integrity。
- **冲突解决只在 Web**：CLI 的 `sync` 只报告冲突；解决入口是 `skillbox web` 的
  Sync 页面。不新增 `skillbox conflicts` 命令。
- **`packages/shared` 保持 workspace 私有**：它是 Web API 的 types-only 契约，
  不发布；发布顺序是 core → cli。
- **不拆分 `@skillbox/web-server`**：Hono server 继续随 `@skillbox/cli` 发布。
- **快照恢复的已知缺口**：snapshot 先 `rm` 再 `cp`，复制失败会留下不完整目标。
  在修复前不要把它当作原子操作依赖。

## 明确非近期范围

自建中心化 Registry、SaaS 云盘 / Remote Dashboard、Team / Billing / RBAC / Cloud Database、
强制桌面客户端、新 Skill 标准、MCP / Rules / Prompts / Hooks 统一管理、AI 自动生成 Skill、
Plugin marketplace。

## 仍需人工验收

真实 credential store（macOS Keychain / Windows Credential Manager / Secret Service）、
真实 Agent 安装目录、Windows / Linux 的 junction 与 copy 策略。自动化覆盖见
`docs/e2e-acceptance.md`。
