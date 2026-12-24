# 项目知识

通用入口和知识技能共用 `src/knowledge.mjs` 中的 `READING_ORDER`。普通开发先查地图与全部适用范围。方向复核先看实际结果，再加载历史解释。若同时要求开发，必须先核实契约和代码。地图只提供中性导航，旧项目升级保留原文件。

根据[产品范围](../spec/index.md)，入口只保留分流和授权边界。复核细节按需读，示例放 README。评估新指令可以先问，去掉这句话会丢失什么仅项目知道的事实、承诺或证据？

维护时区分目标、契约、决策、事实和假设。约定中指定的做法在原范围内有效。旧任务设计、导入路径与重复引用不会自动生成新的长效契约。核对来源前保留行为。见 [知识层测试](../../test/knowledge.test.mjs)。

观察于 2026-10-20：src/knowledge.mjs 导出 ROUTER、KNOWLEDGE_SKILL、scaffoldKnowledge、inspectKnowledge 和 routeKnowledge。

- AGENTS.md 不能放项目地图；范围映射在 routes.json，职责说明在 map.md。
- 路由采用路径前缀，不是 glob；全部匹配规则取并集。
- 易错点：最长前缀独占会让子模块覆盖父模块契约。必须保留父级和全局规则。证据：test/knowledge.test.mjs 全局/嵌套路由用例。
- 用户纠正不得扩大适用范围；测试结果、用户确认、推断必须区分。
- 新鲜度需要语义复核，路径存在和 hash 相同不能证明契约仍适用。

骨架不能编造模块事实；agent 有界探索入口后逐步填写。公共 skill 与平台 skill 从同一源文本生成。

2026-11-18（路径已更新）：通用入口、知识 skill 在多功能规划或处理已关联 PRD 时指向 `.pertexo/skills/plan.md`。按用户指定的计划读取；plan 目录不作为启动时批量加载的知识层。
