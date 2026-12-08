# 0.1.0 End-to-End Acceptance

10 步验收里的非交互部分已由 `packages/testing/src/e2e-acceptance.test.ts` 自动执行
（detect → create → manifest → lockfile → library → enable 两个 Agent → edit →
`status` 报 `modified`）。运行：

```bash
pnpm build
pnpm test:e2e
```

其余旅程（git、connect、fleet、auth）同样在 `packages/testing/src/e2e-*.test.ts`。

## 仍需人工确认

这些取决于真实机器或外部账号，仓库无法自动断言：

1. **真实 Agent 目录**：用真实 Claude Code / Codex / Cursor 安装目录验收 detect / import / link。
2. **Credential store**：`skillbox doctor` 的 credentials 探针需在真实登录会话中通过
   （macOS Keychain、Windows Credential Manager、Secret Service）。
3. **GitHub Device Flow 与真实推送**：连接真实账号、创建私仓、push，再 fresh clone + pull。
4. **Windows / Linux**：junction / copy 链接策略与路径分隔符分支。

## 验收口径

- 交互步骤需要一个真实 TTY（`@clack/prompts`）。
- 如果先修改了 Skill 文件再看 integrity，要在下一次写操作（enable/disable/install/sync）之前读取；
  写操作会把 local 源的新内容记为基线（见 `GAP_ANALYSIS.md`）。
