# Release readiness

## Automated gates

`pnpm check`（lint + typecheck + test）、`pnpm build`、`pnpm pack:verify`、
`pnpm release:smoke` 与 `pnpm check:versions` 全部由 CI 执行。脚本定义了发布形态：
可发布的是 `@skillbox/core` 与 `@skillbox/cli`；`@skillbox/shared` 是 workspace 私有的
类型契约；CLI 不发布 `.d.ts`。发布顺序是 core → cli。`docs/e2e-acceptance.md`
保留无法自动化的真实机器验收部分。

## Owner-controlled gates

这些决定需要凭证或仓库外确认，仓库无法检查：

1. 确认 `@skillbox` npm scope 与包名的所有权。
2. 选择发布版本，并同步所有 workspace 包的版本（`pnpm check:versions` 会验证一致性）。
3. 发布（CI 在 `v*` tag 上执行；`workflow_dispatch` 可 dry-run）。
4. 在真实机器上完成 `docs/e2e-acceptance.md` 里剩余的跨平台人工验收。

如果将来需要带类型的 CLI 编程式 API，那是一个需要在此记录的决定，
不是偷偷改一行 `package.json`。发布决定与 tarball smoke test 是两件事：
后者只证明消费者能装上候选包。
