# Architecture

本文只保留无法从代码推断的架构判断。模块、类型与行为以
`packages/core/src`、`packages/cli/src`、`apps/web/src` 及对应测试为准。

## North Star

所有新功能都应该问三个问题：

1. 这项逻辑是否应该进入 Core？
2. 这项功能是否会破坏跨 Agent / 跨平台抽象？
3. 这项状态是否可以被 Repository 完整描述和恢复？

最终目标：`Repository + Skillbox = Reproducible Agent Skills Environment`。

## Seams

- 业务逻辑只在 `@skillbox/core`；CLI 与 Web 是入口。`eslint.config.js` 的
  `no-restricted-imports` 规则执行这条边界。
- Git Repository 与 Runtime Library 不应强绑定为同一个目录：仓库描述期望状态，
  library 是本机物化结果。
- Copy 模式与 Symlink 模式不同：copy 必须维护 sync metadata 并支持 reconcile，
  不要假装两者相同。
- `AgentAdapter` / `RegistryProvider` / `SecurityScanner` 设计成可注册，但第一版不做 Plugin System。
- 不要为未来的 MCP / Rules / Prompts / Hooks 提前抽象；抽象到支持 Skills 足够。
