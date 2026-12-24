# 宿主集成

`src/review.mjs` 提供 `neo-trellis-review` 和 `.neo-trellis/skills/review.md`。四平台使用同一正文。仅评审时只读，先给基于原始证据的初评，再核对历史。独立上下文须用户明确授权且宿主支持。本会话已经接触的结论需披露。Codex compact 提醒恢复阶段与初评，仅开发分支要求恢复模块知识。该顺序取代下文早期无条件恢复说明。

`src/plan.mjs` 与 `src/prd.mjs` 支持高风险假设的样板验证及受影响依赖复核。工程通过、实际观察与用户签收分别记录。现有整组确认与执行边界保持。验证入口见[平台测试](../../test/platforms.test.mjs)和[评审对照](../../docs/review-scenarios.md)。

以下为 2026-10-20 的记录，旧 Pi 扩展与无条件恢复模块的说明已由后续条目取代。src/platforms.mjs 生成自包含 Node SessionStart runtime 和平台 skill。安装后运行不依赖全局 CLI。

- Codex skill 在 .agents/skills/neo-trellis/；Claude 在 .claude/skills/neo-trellis/；Pi 在 .pi/skills/neo-trellis/。
- 三平台的同级 neo-trellis-prd/ 安装 PRD skill；正文源为 src/prd.mjs，通用路由回退入口为 .neo-trellis/skills/prd.md。先 grill、完整 PRD 确认，再正式落盘与执行；满足验收后归档。草稿可选，不等于开发授权。
- PRD 保存在 prds/drafts、active、archive 下，是用户内容，不纳入受管理文件指纹；初始化不覆盖它们。归档是 agent 的语义责任，没有新增 hook 或 CLI 状态机。
- hook 输入 source 才是 startup/compact/clear/resume；hook_event_name 是 SessionStart，不能混用。
- 输出 hookSpecificOutput.additionalContext，只提供入口，不内联知识正文。
- Pi 回调通过 ctx.cwd 找项目，不缓存初始目录，不累加相同入口。（superseded on 2026-11-24：Pi 扩展已移除，见下文）
- clear 不自动续接旧任务。compact 恢复项目入口，不等于恢复全部工作状态。

2026-10-21 触发边界补充：知识 skill 覆盖新模块、首次建图、纠正和收尾；PRD skill 用于需求沉淀意图或已识别 PRD 的生命周期，普通功能实现不自动进入采访。description、正文和通用路由保持一致。hook 只注入导航入口，不调用 skill。

验证：test/platforms.test.mjs 用真实 Node 子进程模拟宿主输入。实际宿主加载、信任与批准状态仍需实际会话验证。

2026-11-18 项目计划：`src/plan.mjs` 提供 `neo-trellis-plan` 及内部回退入口 `.neo-trellis/skills/plan.md`。计划在 `plans/<id>/plan.md`，属于用户内容。渐进/完整决定澄清深度，实施边界由用户授权单独决定。PRD 以父计划 ID 和条目 ID 反向关联，计划用稳定 PRD ID 核对 active/archive 中的证据并修复中断回写。单项交付后仍需产品场景通过才能完成计划。独立 PRD 沿用原流程。安装升级验证见 `test/install.test.mjs`。

2026-11-24 更新：仅 Codex 安装 `.neo-trellis/runtime/session.mjs`，`SessionStart` 只匹配 `compact`。Claude 使用根 `CLAUDE.md`；Pi 与 Antigravity 使用 `AGENTS.md` 和平台 skill。Antigravity 与 Codex 共用 `.agents/skills/`。升级移除旧 Claude 命令并保留同组其他 hook。旧 Pi 扩展和无 Codex 安装时的 runtime 按历史指纹清理，本地修改的文件保留并提示。
