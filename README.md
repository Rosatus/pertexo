<div align="center">

# neo-trellis

**让 AI agent 继承可靠经验，在结果不理想时重新检验过去的选择。**

面向 Codex、Claude Code、Pi 和 Antigravity 的项目知识、多功能规划与 PRD 工作流。

[![npm](https://img.shields.io/npm/v/neo-trellis)](https://www.npmjs.com/package/neo-trellis)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-339933)](https://nodejs.org/)
[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-blue)](https://github.com/Rosatus/neo-trellis/blob/main/LICENSE)

[快速开始](#快速开始) · [工作方式](#工作方式) · [PRD 工作流](#从想法到交付) · [详细参考](https://github.com/Rosatus/neo-trellis/blob/main/docs/reference.md)

</div>

## 为什么需要 neo-trellis

代码能告诉 agent 当前系统怎样运行。为什么承诺兼容旧档、哪个方案在真实设备上失败过、用户确认了哪一版需求，往往只能从项目留下的记录中得知。

neo-trellis 用仓库里的 Markdown 和路径索引保存这些依据。只补充跨会话、跨宿主仍然需要的项目知识和交付记录。模型负责判断，宿主负责任务执行、工具调用和上下文管理。

- 普通开发按代码范围查找相关约定和易错点。
- 反复优化仍然无效时，先看实际结果，再核对旧决策。
- 需要规划或记录产品需求时，保留确认范围、依赖和验收证据。

## 快速开始

需要 **Node.js 20+**。无第三方运行依赖。

在目标项目目录执行，选择你使用的平台：

```sh
npx neo-trellis init --codex
```

也可以一次安装多个平台：

```sh
npx neo-trellis init --codex --claude --pi --antigravity
```

如果经常使用 CLI，可以全局安装：

```sh
npm install -g neo-trellis
neo-trellis init --codex
```

初始化后重新开启 agent 会话，按宿主提示启用或批准集成，然后直接开始工作：

> 先基于实际入口和目录建立项目地图，再帮我修改支付模块的退款逻辑。

初始化只创建知识骨架，项目事实由 agent 在实际工作中逐步确认。

## 工作方式

### 什么时候重新评估方向

> 这个界面改了三轮，检查都通过了，用户仍然找不到入口。先看实际操作录像，再评估现有布局是否值得保留。

这类请求会引导 agent 使用 `neo-trellis-review`。它先依据当前目标、必要约束和原始样本给出初评，再读相关模块、规范与测试，说明哪些证据改变了判断。只有文档时，会标出还缺什么实测。普通修复继续按范围开发。

单独评审保持只读。如果同时要求实施，agent 会先核对适用契约、代码和授权范围。已经接触历史结论时需要说明，单会话复核不能保证隔离。只有用户明确授权、宿主支持时才使用独立评审者。

| 知识性质 | 同一个拾取界面的例子 | 如何使用 |
|---|---|---|
| 目标 Goal | 战斗中能判断掉落物是否值得拾取 | 用实际场景验证 |
| 契约 Contract | 不可越距拾取，手柄能查看详情 | 按约定的来源与范围保障 |
| 决策 Decision | 在物品上方自动展开卡片 | 记录依据、局限和复核条件 |
| 事实 Fact | 某段回放里两张卡片重叠 | 注明版本与证据 |
| 假设 Hypothesis | 缩略预览能减轻遮挡 | 同场比较，检查是否仍能查看详情 |

用户明确指定的做法在约定范围内仍然有效。示例中的卡片位置只有在确有此要求时才受约束。旧测试多次通过只能说明受测行为符合原断言，体验是否达标还要另行验证。日常记录用自然语言即可。

### 一张地图，按需展开

`AGENTS.md` 保存通用路由，项目地图放在 `.neo-trellis/map.md`，范围映射放在 `routes.json`。普通开发进入一个模块时，agent 先读取其知识入口，再查看相关代码。

```text
.neo-trellis/
├── map.md             项目地图：模块、职责与入口
├── routes.json        代码路径 → 知识文件
├── modules/           模块事实、局部约束、决策和经验教训
├── spec/              有来源与适用范围的跨模块契约
├── research/          调研、实验及决策依据
├── plans/             跨功能计划，每个计划保存在 <id>/plan.md
└── prds/              需求与交付记录，按需创建
    ├── drafts/        可选的澄清草稿
    ├── active/        已确认、尚未完成的 PRD
    └── archive/       已完成或明确终止的历史 PRD
```

地图只做导航，长篇版本历史和方案评价放到链接中。代码能说明当前实现。遇到新旧约束混写的 spec，追溯来源和适用范围。未核实前保留现有行为，明确指出冲突。

### 按工作范围选择 skill

| Skill | 何时使用 | 负责什么 |
|---|---|---|
| `neo-trellis` | 进入项目或新代码范围、修改相关实现时 | 按范围加载知识，维护事实与契约，记录有证据的纠正 |
| `neo-trellis-review` | 第三方评价、开放重构、多轮优化无效或复核旧规则时 | 先看产物，再对照历史，提出保留理由、替代方案和验证方法 |
| `neo-trellis-plan` | 拆分较大目标，查询、调整或继续已有计划时 | 澄清功能切片和依赖，关联 PRD，跟踪交付与成品验收 |
| `neo-trellis-prd` | 接收产品需求、继续或完成某个 PRD 时 | grill 澄清、用户确认、正式落盘、验收归档 |

日常小修复不必创建 PRD，也不需要手动调用 remember 或 recall。

### 轻量入口，不批量注入文档

| 平台 | Skill 位置 | 会话入口 |
|---|---|---|
| Codex | `.agents/skills/` | SessionStart hook + AGENTS.md |
| Claude Code | `.claude/skills/` | CLAUDE.md |
| Pi | `.pi/skills/` | AGENTS.md |
| Antigravity (App / CLI) | `.agents/skills/` | AGENTS.md |

Codex 仅在 `compact` 后通过 `SessionStart` hook 提醒恢复当前阶段。评审中保留初评，开发中重读相关模块。Claude Code 通过根目录 `CLAUDE.md` 加载项目导航，并在压缩后重读。Pi 与 Antigravity（App 与 CLI 共用工作区配置）均原生自动加载 `AGENTS.md`，因此不安装多余的静态 hook 或扩展。已安装 `--codex` 的项目可直接用于 Antigravity，无需重复安装。

宿主的信任设置、hook 开关和版本会影响实际加载。`doctor` 能检查静态安装状态，不能代替真实会话验证。

## 从想法到交付

较大目标可以先拆成功能，在项目计划中约定依赖和一条真实的成品验收路径。可以直接这样说：

> 把知识管理 CLI 拆成几个可验收的功能。先展开初始化和录入这两项，查询功能稍后再定。

> 完整规划这个 CLI，提前澄清所有功能 PRD。整组确认后连续开发，直到用户能录入一条知识、重新打开程序并查到它。

默认渐进规划，完整模式支持分批审阅、整组确认。两种模式都可以只规划、开发指定几项，或在授权范围内连续交付。换会话后可以说“查看知识管理 CLI 计划的进度”或“继续该计划”。agent 按稳定 ID 核对已归档的 PRD，只为当前功能载入所需材料。

直接把产品需求交给 agent：

> 我想给管理后台增加批量导入用户。请先 grill 澄清需求，确认 PRD 后再开发。

```text
需求 → grill 澄清 → 用户确认 → PRD 落盘 → 开发与验收 → 归档
```

1. **澄清关键决定。** agent 自行查证代码事实，按依赖关系分轮提问，给出建议，等待你的决定。
2. **确认完整 PRD。** 明确目标、范围、非目标、行为、约束和可验证的验收标准。长讨论可以保存草稿，但草稿不是开发依据。
3. **按约定开发。** 确认后写入 `prds/active/<id>/prd.md`。已授权开发就继续；只要求编写 PRD 则交付文件后结束。实质需求变更重新确认。
4. **凭证据归档。** 逐项记录验收结果，全部满足后归档。待验证、待用户验收的需求保持 active；取消与替代明确标记。

**项目计划记录跨功能目标、依赖和整体验收，PRD 记录单项需求与交付证据。** 执行步骤与分工交给宿主，长期规则进入模块知识或 spec。

如果后续大批工作依赖一个尚未验证的判断，先约定一份代表性样本及扩大、调整或停止的条件。整组可以提前确认。样本未通过时，受影响的工作保持待验，其余已授权工作可以继续。PRD 分开写用户要求的结果、明确指定的做法和仍可替换的建议。

## CLI

| 命令 | 用途 |
|---|---|
| `init --codex --claude --pi --antigravity` | 首次选择至少一个平台，更新时可沿用已有平台 |
| `doctor` | 检查知识链接、路由和安装状态 |
| `route src/payments/service.ts` | 查询代码路径对应的知识 |
| `status` | 将 Git 工作区的变化匹配到知识范围 |

用 `--cwd <目录>` 指定项目，`--help` 和 `--version` 查看帮助及版本。安装前可用 `--dry-run` 预览，`--verbose` 展开文件与提示清单。自动化脚本可用 `--json` 读取单个结果对象。

更新 CLI 后，在项目中刷新集成。

```sh
npm install -g neo-trellis@latest
neo-trellis init --codex --claude --pi --dry-run
neo-trellis init --codex --claude --pi
```

已有项目知识会保留。安装器备份要替换的集成，遇到本地修改会报告冲突。对于已下线的技能，只清理指纹吻合的受管文件，保留并提示本地修改。

升级后可以要求 agent 只读检查某个范围。无需先改写旧地图或批量重新分类。

> 复核订单列表的历史规范和回归测试。逐条指出哪些源自用户承诺，哪些只描述旧做法，哪些还缺证据。先不要改文件。

## 设计边界

知识维护和 PRD 归档由 agent 执行，CLI 不监视每次文件写入，也不保证文档实时正确。技能的确认流程是行为约定，不是程序强制审批门禁。

`status` 用于定位受影响的知识，`doctor` 用于静态检查；它们都不能证明知识内容或验收结论正确。neo-trellis 不读取私人对话、不自动 Git commit、不代替宿主恢复完整会话状态。

## 开发与贡献

```sh
git clone https://github.com/Rosatus/neo-trellis.git
cd neo-trellis
npm ci
npm run check
npm pack --dry-run
```

实现使用 Node.js ESM。测试覆盖初始化、升级、文件保留、备份回滚、范围路由和宿主 hook 协议。欢迎通过 [Issues](https://github.com/Rosatus/neo-trellis/issues) 提交可复现的问题和使用反馈。

仓库内的[对照走查](docs/review-scenarios.md)提供三组可复跑样例和判定标准。自动测试检查材料隔离与安装流程，模型判断需要单独观察。

## 致谢与许可

设计借鉴 Trellis 的持久规范与范围上下文、mini-trellis 的短入口与按需知识，以及 [Matt Pocock 的 grill-me / grilling](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling) 的需求澄清方法。

采用 **AGPL-3.0-only**。详见 [LICENSE](https://github.com/Rosatus/neo-trellis/blob/main/LICENSE) 和 [NOTICE](https://github.com/Rosatus/neo-trellis/blob/main/NOTICE)。
