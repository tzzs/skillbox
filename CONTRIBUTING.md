# Contributing

## 1. 提交与分支

- 从 `master`（仓库默认分支）拉出 `feat/` `fix/` `docs/` `refactor/` 之一的分支，提交 PR。
- commit 标题必须匹配 `type(scope)!: subject`，`type ∈ {feat, fix, docs, chore, refactor, test, ci, build, perf, style}`。
  该规则由 `pnpm check:commits` 在 CI 中执行（检查 PR 区间内的非 merge commit），不是文档约定。
- 一条 commit 只做一件事；描述「为什么」，不是流水账。
- 与 AI 协作时保留 `Co-Authored-By: <Agent> <email>`；脚本会拒绝格式错误的 trailer。

## 2. 质量门禁

```bash
pnpm install
pnpm check      # 等价于 lint + typecheck + test
```

- 新行为必须在改动所在的 package 内补 vitest 测试；测试框架是 vitest（`pnpm test` 递归执行）。
- 核心领域逻辑（integrity、manifest、lockfile、reconcile、sync）的改动尤其需要覆盖。
- 发布相关检查见 `docs/release-readiness.md`；README 中的命令表与 Agent 表由测试校验，
  改 CLI 后用 `pnpm --filter @skillbox/cli docs:sync` 重新生成。

## 3. 分层（由 ESLint 执行）

- 业务逻辑只写在 `@skillbox/core`。
- `packages/cli` 是 core 之上的薄入口：只能通过 `@skillbox/core` 包入口调用，不得直接解析 YAML/Zod schema。
- `apps/web` 运行在浏览器里：只能走 HTTP API，并用 `@skillbox/shared` 的类型描述契约；
  不得 import `node:*` 或 `@skillbox/core`。

`eslint.config.js` 的 `no-restricted-imports` 规则会让以上三条在 `pnpm lint` 中失败。
