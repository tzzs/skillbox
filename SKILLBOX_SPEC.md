# Specification

规范主要由类型和测试表达：manifest / lockfile 的 Zod schema、integrity、reconcile、sync
状态机都在 `packages/core/src`，对应的 `*.test.ts` 是行为断言。这里只保留无法从代码
推导的规范判断。

## Identity

`name` 不能作为全局唯一标识。同一 slug 可能来自不同 source（Source Identity 不同）
而内容相同（Content Identity 相同）；同一 source 的不同 revision 内容不同
（Content Identity 不同）。因此 identity 分三层：Alias / Source / Content。

## Fork is first-class

用户极有可能直接编辑第三方 Skill，所以 Fork、Ownership、Upstream、Merge 是一等公民，
而不是包管理器的边角能力。

## Base content

只记录 `baseRevision` 未必足够：force push、删除提交、仓库消失都会让 base 内容不可再取。
策略是保留可恢复的本地 base 快照，而不是只存 revision。三种 base 策略的取舍
（只记 revision / 本地快照 / 重新下载）在实现里选了本地快照，因为它是唯一在
upstream 消失后仍能 merge 的方案。

## Spec philosophy

借鉴 `package.json` + lockfile + Git 的经验，但不复制传统包管理器的全部复杂度：
Skills 不是 npm package，用户会直接编辑它们。
