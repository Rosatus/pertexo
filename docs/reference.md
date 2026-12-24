# Pertexo 技术参考

安装和产品介绍见 [README](../README.md)。本文说明路由、知识维护、安装与恢复的详细规则。

初始化只创建知识骨架，不凭空生成项目事实。重新开启宿主后，让 agent 正常工作，例如：“先基于实际入口和目录建立项目地图，再处理支付模块的问题。”内部 skill 要求逐步建图、按范围读取，而不是扫描整个仓库。

```text
AGENTS.md                         通用路由，不含项目专有地图
CLAUDE.md                         Claude 的同源通用路由（选择 Claude 时）
.pertexo/
  map.md                          项目职责导航、共享约束链接
  routes.json                     代码路径前缀到知识的机器可读映射
  modules/                        模块职责、关键路径、局部规则与易错点
  spec/                           跨模块契约
  research/                       可选的证据、实验、决策理由
  skills/review.md                方向复核的通用入口
  plans/<id>/plan.md              项目计划、授权范围、条目顺序与成品验收
  runtime/session.mjs             Codex 专用的压缩后导航 hook
  manifest.json                   安装平台与受管理文件指纹
```

`map.md` 用于解释结构，`routes.json` 是路径匹配的权威来源。路由更新时同步地图的职责导航，不在 AGENTS.md 复制它们。

```json
{
  "version": 1,
  "routes": [
    {
      "paths": ["src/payments/", "test/payments/"],
      "knowledge": [
        ".pertexo/modules/payments.md",
        ".pertexo/spec/monetary-values.md"
      ]
    }
  ]
}
```

路径相对项目根目录，使用文件路径或带 `/` 的目录前缀；不使用 glob。全部匹配规则取并集，子模块不会遮蔽父范围约束。知识正文按需读取，不通过 hook 批量注入。

## 两种阅读顺序

- 普通开发从地图和范围知识进入，核对所有命中的父子范围和契约，再检查代码。常规代码审查不额外触发方向评审。
- 方向评估、开放重构、持续出现相同反馈、旧前提变化或检查结果与用户体验冲突时，先用 `pertexo-review`。从用户目标、必要边界和实际产物出发，先说出初评和证据缺口。需要定位样本时只看路由或导航行。随后核对历史资料，报告哪些依据值得保留、哪些假设值得试验。用户只要盲评时止于初评。
- 单独复核不写项目。评估后还要实施时，先核对范围、适用契约与现有测试。技术做法可以比较，涉及用户明确承诺的变化按既有授权处理。旧断言若要替换，应保留能力覆盖，并用负例证明能暴露回归。
- 压缩后优先恢复当前阶段、初评和已接触的结论。初评丢失时需说明局限并重新看原始样本。单会话无法消除已读内容，只有用户明确授权且宿主支持时才使用独立上下文。

复跑步骤见[三组对照](review-scenarios.md)。

## 知识如何维护

同一份内部 skill 安装到各支持平台各自的 skill 目录。进入新代码范围、用户给出明确纠正、验证暴露反直觉边界，以及一轮逻辑修改结束时按范围维护。

把目标和实现手段分开。重要决策在所属模块写清目标、来源、范围、依据、未知项与复核条件。较长的比较和反证放在 `research/`。尚待验证的因果判断保留为假设，重复引用同一判断不会增加证据。现有项目无需转换文件格式。

- **事实跟随实现：** 路径、职责、依赖变化时更新相关文档。
- **契约约束实现：** 代码与兼容承诺、外部约定冲突时，不能静默改规范迎合代码。
- **教训需要证据：** 记录常见误判、正确行为、适用条件、用户纠正或验证依据。临时命令失败、拼写错误和未经确认的推断不升级成规则。
- **修改后回读：** 核对真实文件与链接，不用“计划更新”或日志代替更新成功。
- **历史不是当前事实：** 研究材料说明当时发生了什么；使用前核对当前适用性。替代旧规则时在旧记录注明已替代及新规则路径。

CLI 不自动运行模型，也不监视每一次文件写入。语义维护由 agent 执行，以下命令提供可核对的辅助信息：

```sh
pertexo route src/payments/service.ts
pertexo status
pertexo doctor
```

`status` 汇总 Git 暂存、未暂存与未跟踪路径并匹配知识。它不是知识新鲜度证明：已提交的变化不在当前 diff 中，路径匹配也不能判定语义是否失效。`doctor` 检查文档链接、路由、安装文件及配置，不能证明知识内容正确。

`doctor`、`route`、`status` 会向上寻找最近的 Pertexo 项目；`route` 的路径参数始终相对项目根目录。`init` 只作用于当前目录或 `--cwd` 指定的位置。

## 平台集成

| 平台 | 安装内容 | 行为 |
|---|---|---|
| Codex | `.agents/skills/pertexo/`、`.codex/hooks.json` | SessionStart 短导航；遵循宿主的 hook 信任和开关 |
| Claude Code | `.claude/skills/pertexo/`、`CLAUDE.md` | 宿主加载项目导航 |
| Pi | `.pi/skills/pertexo/`、`AGENTS.md` | 依赖宿主自动加载 `AGENTS.md` 与 skill，不安装重复的静态扩展 |
| Antigravity | `.agents/skills/pertexo/`、`AGENTS.md` | App 与 CLI 共用工作区配置；依赖宿主自动加载 `AGENTS.md` 与 skill，不安装重复的静态 hook |

Codex 仅匹配 `SessionStart` 的 `compact` 来源，启动导航由 `AGENTS.md` 提供。Claude Code 使用根目录 `CLAUDE.md`；升级时清理旧的 Neo-Trellis `SessionStart` 命令（若 `.claude/settings.json` 因此变空则一并移除）。Pi 与 Antigravity 宿主本身已自动加载 `AGENTS.md`，因此不安装重复的开局 hook/扩展；升级旧版 Pi 安装时会自动备份并清理未手工修改的 `.pi/extensions/neo-trellis.ts`。已安装 `--codex` 的项目可直接用于 Antigravity，无需重复安装。

Codex 可能需要在用户配置启用 hooks、信任项目并在 `/hooks` 批准 hook。CLI 不改用户级配置。`doctor` 仅检查静态配置，不能确认真实宿主已加载或批准。自动加载方式也受宿主版本影响。

任务执行状态、工具结果、会话恢复由 harness 负责；必要的工作交接可以使用宿主持久任务或单独短文档，不能塞进长期 spec。

## PRD skill

PRD 区分预期结果、用户明确指定的手段与可替换的建议。对会影响后续交付的高风险假设，约定最小代表性试验和扩大、调整、停止的条件，优先复用计划中的现有切片。前提被反证时，保留历史记录，复核受影响的依赖和产品验收，按原授权继续其他独立项。自动检查、实际体验观察与用户签收分别记录。

多功能目标先由 `pertexo-plan` 按成果拆分。渐进规划列出全局轮廓并展开选中项，完整规划在实施前澄清整组 PRD。每个切片使用稳定 ID 和直接依赖。完整模式可一次确认整组明确版本，实施范围单独依据用户指令记录。单个功能可直接进入 PRD。

计划文档属于项目。用“列出项目计划”“查看某计划进度”“继续某计划的某项”按需读取。PRD 记录父计划与条目 ID，计划保留 PRD ID。以同一 ID 核对 active/archive 中的正文状态和验收证据，可修复归档与回写之间的中断。整组交付还要通过从真实入口执行的计划级验收。会话压缩后可按计划接手，宿主关闭后再次启动或调度仍由宿主负责。

各支持平台均安装 `pertexo-prd`，AGENTS.md 的通用路由也指向
`.pertexo/skills/prd.md`。收到 PRD、用户要求澄清并记录产品范围，或处理已有 PRD 时使用。普通开发和修复不强制走此流程。

1. **先 grill：** 自行查证项目事实，按决策依赖分轮询问关键问题，提供建议，等待用户回答。复用已确认的信息，不反复询问。
2. **用户确认：** 展示完整 PRD，包含范围、非目标、行为、约束、可验证的验收标准和未决项。确认之前不把草稿当作开发依据。
3. **正式落盘与开发：** 确认后保存 `.pertexo/prds/active/<id>/prd.md`；已有开发授权就继续，仅要求写 PRD 则交付文件后结束。实质需求变更再次澄清确认。
4. **验收后归档：** 逐项记录验收证据，全部满足后将整个目录移动至 `.pertexo/prds/archive/<id>/`，保留附件并核对链接。待用户验收或尚未验证时保持 active；取消与替代不冒充完成。

长讨论可选用 `prds/drafts/<id>/prd.md` 保存明确标记的草稿；目录按需创建。
PRD 是需求约定及交付记录，长期规则仍进入 modules/spec。没有独立索引或任务状态机，也不使用 stop hook 猜测需求是否完成。
自动触发依靠宿主 skill 选择及 AGENTS/CLAUDE 路由，实际提问、确认和归档由 agent 执行，不能视为程序强制的审批门禁。

访谈方法参考 [Matt Pocock 的 grill-me](https://github.com/mattpocock/skills/tree/main/skills/productivity/grill-me)
及其目前调用的 [grilling](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling)：依赖有序的决策轮次、建议答案、自行查证事实、最终确认。
本实现独立编写并保持自包含，不需要安装上游 skill；不采用其强制子代理或整轮列出所有可问问题的要求。

## 旧项目升级

从 Neo-Trellis 0.x 升级时，在项目根目录执行。新版沿用旧清单中的平台，可以在同一条命令上增加 `--antigravity` 等选项。

```sh
npx pertexo@latest init --dry-run --verbose
npx pertexo@latest init
npx pertexo@latest doctor
```

- 检查预览中的 `Rename`、文件清单和提示。自动化可用 `--json` 读取 `move.from`、`move.to`、`write`、`remove`。移动目录中的原样保留文件不会逐一计入写入量。
- 应用前将旧知识库整体备份到 `.pertexo-backups/<id>/files/.neo-trellis/`。确认磁盘有足够空间保存附件。已有 `.neo-trellis-backups/`、原版 Trellis 的 `.trellis/` 和旧归档留在原位。
- 整体更名为 `.pertexo/`，保留计划、PRD、研究记录和附件。更新 `routes.json` 的路径字段、知识库内明确指回旧根目录的相对 Markdown 链接，以及项目根 `.gitignore` 中以旧目录开头的规则。原有相对位置不变。
- 替换受管导航块和 Codex 命令，保留其他指令与同组 hook。原 `neo-trellis`、`-review`、`-plan`、`-prd` 技能改用 `pertexo` 前缀。旧版导入功能已下线，不再提供 `migrate`。只有已知且指纹符合的旧集成会被清理。
- 不批量改写正文、代码示例或仓库外部引用。手工检查脚本、CI、定制指令、其他文档链接和忽略规则。把命令换成 `pertexo`，将 `NEO_TRELLIS_ASCII` 换成 `PERTEXO_ASCII`。如有旧的全局 CLI，可等所有项目更新完再执行 `npm uninstall -g neo-trellis`。不要再对已升级项目运行旧版初始化。
- 旧清单缺失时从版本库或备份找回。两个知识目录同时存在时先单独备份和核对，以一份完整安装为起点再升级。若在用的受管技能有修改，先保留差异，恢复与清单匹配的版本，再初始化并按需重新应用定制。遇到符号链接，先确认指向和归属再处理。
- 重启宿主，按提示批准新的 hook。运行 `npx pertexo route <项目内的路径>` 抽查索引，再用 `npx pertexo init --dry-run` 确认重复安装无变更。

## 安装与恢复

`init --dry-run` 只预览，不写盘。正式应用前，安装器将要替换或删除的原文件备份到 `.pertexo-backups/<id>/files/`。备份清单 `manifest.json` 的 `existing` 列出原件，`paths` 列出本次涉及的全部路径。应用出错会尝试回滚，进程意外中断后可根据清单核实和恢复。恢复前检查后来新增的内容，避免覆盖用户工作。

已经下线的集成只按已知路径和原指纹清理。本地修改会保留并提示，未受管理的文件不参与清理。备份与项目已有知识由用户保管。

默认 CLI 输出面向人阅读；自动化脚本应增加 `--json`，读取单个结果对象。`--verbose` 展开文件及提示清单。重定向、`NO_COLOR` 和 `TERM=dumb` 不输出颜色；`TERM=dumb` 或 `PERTEXO_ASCII=1` 使用纯 ASCII 符号。输出按 PLAN、PROGRESS 和 RESULT 分节。

## 更新与验证

重复运行 `init` 可补装平台、刷新未被修改的受管理集成；已有地图和知识不覆盖。受管理文件被本地修改时停止并报告冲突，不提供静默强制覆盖。JSON 配置保留其他字段，AGENTS/CLAUDE 仅替换 Pertexo 管理块。

```sh
pertexo init --codex --dry-run
pertexo init --codex
npm test
npm pack --dry-run
```

测试覆盖 CLI 初始化及升级、配置保留、备份、路由和路径边界，以及真实子进程中的 hook 协议。宿主应用内的交付仍需在实际 Codex、Claude Code、Pi 会话中验证。

## 设计来源与许可

借鉴 Trellis 的持久规范、范围上下文和保留用户配置实践，以及 mini-trellis 的短入口、按需知识、事实/推断区分和写入回读原则。删除阶段状态机、固定代理链、自动日志提交和私人会话解析；实现独立的 Node 运行链。采用 AGPL-3.0-only，见 LICENSE 和 NOTICE。
