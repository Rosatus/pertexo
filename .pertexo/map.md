# Pertexo 项目地图

无第三方运行依赖的 Node.js CLI，为 Codex、Claude Code、Pi 和 Antigravity 安装通用知识路由、外置项目地图、范围知识和按需技能。

Node.js >= 20，ESM。使用 `npm test` 验证。共享约束见[产品范围](spec/index.md)与[安装与知识契约](spec/safety.md)。

## 模块导航

| 模块 | 职责 | 代码范围 | 知识入口 |
|---|---|---|---|
| CLI 与安装 | 参数、终端展示、配置合并、指纹保护、备份回滚 | bin/、src/cli.mjs、src/terminal.mjs、src/install.mjs、src/upgrade.mjs、src/storage.mjs | [安装](modules/install.md) |
| 项目知识 | 通用路由、维护规则、地图骨架、路径匹配与校验 | src/knowledge.mjs、src/markdown.mjs | [知识](modules/knowledge.md) |
| 宿主集成 | Codex compact hook、四平台知识、方向复核、规划与 PRD skill | src/platforms.mjs、src/review.mjs、src/plan.mjs、src/prd.mjs | [平台](modules/platforms.md) |

路径匹配以 [routes.json](routes.json) 为准。测试在 test/，方向评审样例位于 test/fixtures/review/。
