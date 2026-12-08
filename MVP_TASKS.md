# MVP tasks

M0–M21 已全部实现并在 `packages/core`、`packages/cli`、`apps/web` 及
`packages/testing` 的测试中覆盖。里程碑的完成记录是代码与测试，而不是本文件里的清单。

## 仍然有效的约束

- 每个里程碑的验收以 `pnpm check` + `pnpm test:e2e` + `pnpm pack:verify` 为准。
- 任何新能力都必须同时有：core 实现、CLI（或 Web）接线、测试。
- 非 MVP 能力维持 `GAP_ANALYSIS.md` 的“明确非近期范围”。

## 已知延期项

- 把 Hono server 从 `@skillbox/cli` 拆成独立 package。
- 全屏 TUI。
