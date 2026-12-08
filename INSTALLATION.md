# Installation

本文档只覆盖使用者无法从仓库自动得知的部分。质量门禁、打包验证与发布形态
由脚本执行：`pnpm check`、`pnpm pack:verify`、`pnpm release:smoke`。

## 1. 系统要求

| 要求    | 说明                                                                   |
| ------- | ---------------------------------------------------------------------- |
| Node.js | ≥ 20（见根 `package.json` 的 `engines.node`）                          |
| pnpm    | 仓库锁定的版本（见 `package.json` 的 `packageManager`）                |
| Git     | `connect/sync/pull/push` 与 git 来源的 reconcile 依赖系统 `git` 二进制 |
| Agent   | 任意一个受支持的 Agent；没有也可用 `skillbox create` 从零开始          |

## 2. 从源码构建

```bash
pnpm install
pnpm build
pnpm check          # lint + typecheck + test，与 CI 的 quality job 相同
```

`pnpm build` 会把前端静态资源打进 `packages/cli/dist/web`，因此构建后
`skillbox web` 无需单独安装前端。从工作区直接运行：

```bash
node packages/cli/bin/skillbox.mjs --help
```

## 3. 发布形态验证

发布前用打包产物验证「用户拿到的是什么」：

```bash
pnpm pack:verify    # 断言 tarball 含 bin / dist / dist/web，且不含私有 workspace 引用
pnpm release:smoke  # 打包 core + cli，在空目录安装并运行 skillbox --help
```

这两个脚本就是发布边界的定义：`@skillbox/shared` 是 workspace 私有的类型契约，
`@skillbox/cli` 不发布 `.d.ts`，发布顺序是 core → cli。脚本失败即代表边界被破坏。

## 4. 升级

| 场景       | 命令                                                           |
| ---------- | -------------------------------------------------------------- |
| 从源码升级 | `git pull && pnpm install && pnpm build`                       |
| 已发布版本 | `npm update -g @skillbox/cli`                                  |
| 数据兼容   | `~/.skillbox`、`skillbox.yaml`、`skillbox.lock` 跨版本保持兼容 |

## 5. 常见问题

| 现象                          | 处理                                                            |
| ----------------------------- | --------------------------------------------------------------- |
| `npx @skillbox/cli` 找不到    | 未构建；先在仓库内 `pnpm build`                                 |
| `skillbox web` 打开但没有界面 | `dist/web` 缺前端产物，重新 `pnpm build`                        |
| 端口被占用                    | `skillbox web --port 0`（随机端口）                             |
| 检测不到 Agent                | 确认 Agent 可执行文件在 `PATH`，或设置了对应的 `*_BIN` 环境变量 |
