<div align="center">

<p><img src="docs/art/pertexo.svg" width="100%" alt="Pertexo — Pertexe modo quod exorsus es."></p>

**既已起头，便织到底。**<br>
<em>Weave to the end what you have begun.</em>

[起步](#起步) · [升级](#从-neo-trellis-升级) · [示例](#换个会话接着做) · [技术参考](docs/reference.md) · [译注](#题辞译注)

</div>

**Pertexo 把项目经验留在仓库里，让下一次会话知道哪些承诺要守，哪些做法可以改。**

读代码能看出物品卡片画在角色头顶。光看代码却很难知道，玩家当初要求的是能用手柄查看详情。把这段缘由写下来，下一位接手的编程助手就能放心调整卡片位置，同时保住手柄操作。

适用于 **Codex、Claude Code、Pi 和 Antigravity**。项目知识用 Markdown 保存，路径用 JSON 索引。需要 **Node.js 20+**，无第三方运行依赖。

## 起步

在项目根目录选择你用的工具。首次安装至少选一个，多个选项可以连用。

```sh
npx pertexo init --codex
```

| 工具 | 选项 | 会话入口 |
| --- | --- | --- |
| Codex | `--codex` | `AGENTS.md` 和压缩后提醒 |
| Claude Code | `--claude` | `CLAUDE.md` |
| Pi | `--pi` | `AGENTS.md` |
| Antigravity | `--antigravity` | `AGENTS.md` |

重新开启会话，按宿主提示批准需要的集成。安装器只搭好目录，第一份地图可以从手上的任务开始。

> 找到战利品生成、拾取和展示的代码入口，在项目地图上标出来。先修手柄无法查看详情的问题。

助手会把查证过的入口写进 [`.pertexo/map.md`](./.pertexo/map.md)，再用 [`routes.json`](./.pertexo/routes.json) 将代码范围关联到模块说明和相关约定。下次改同一处，就有了起点。

## 从 Neo-Trellis 升级

在**每个旧项目的根目录**运行。沿用原先的平台选择，无需重新建图。

```sh
npx pertexo@latest init --dry-run --verbose
npx pertexo@latest init
npx pertexo@latest doctor
```

预览确认后，`init` 先备份，再把 `.neo-trellis/` 更名为 `.pertexo/`，更新路径索引、技能、指令块和 hook。原有地图、模块、计划、PRD 和附件随目录保留。两套目录并存或在用的受管文件有本地修改时，安装器会停下来说明冲突。

重启宿主，把脚本中的旧命令改为 `pertexo`。用过全局安装的用户可以执行 `npm install -g pertexo`。旧备份仍在原处。[升级范围与恢复方法](docs/reference.md#旧项目升级)

## 换个会话，接着做

### 先找回承诺

> 玩家说战利品卡片挡住了敌人。上次为什么把它放在这里？

`pertexo` 会从相关模块和共享约定查起。例如，同一份拾取界面记录里有三条不同性质的信息。

| 项目留下的记录 | 下一位开发者能据此做什么 |
| --- | --- |
| 玩家要在战斗中判断一件装备值不值得捡 | 用实际战斗场景验收 |
| 已确认手柄能查看详情，不能越距拾取 | 换布局时保留这两项能力 |
| 第一版将完整卡片悬在物品上方 | 查当时的理由，必要时换个位置 |

### 再看眼前的结果

> 已经改过三次了。先看这段战斗录像，告诉我哪里妨碍判断，再核对以前的设计。暂时不要改代码。

`pertexo-review` 先看目标和原始样本，写下初评，再对照历史记录和测试。如果录像里两张卡片遮住了攻击预警，可以先在同一段战斗中比较常驻卡片与按键展开。手柄能否看详情、玩家能否看清攻击，分别验证。

单独复核保持只读。已经读过的历史会影响判断，助手应说明这一点。日常修复直接按范围工作。[查看可复跑的三组对照](docs/review-scenarios.md)

### 需要计划时，再展开

> 把拾取界面改版拆成可验收的几项。先做一段手柄战斗样例，确认看得清再扩到全套装备。

- `pertexo-plan` 把整体目标、依赖、授权范围和成品验收写进 `plans/`。下次可以直接问“拾取界面改版做到哪了？”
- `pertexo-prd` 负责单项需求。澄清后展示完整版本，确认后写入 `prds/active/`，按授权开发，逐项验收后归档。普通修复无需 PRD。

## 命令速查

| 命令 | 用途 |
| --- | --- |
| `npx pertexo init` | 刷新已有安装，也能加选平台 |
| `npx pertexo route src/loot/drop.ts` | 找到该路径命中的全部模块和共享约定 |
| `npx pertexo status` | 从 Git 工作区改动查找可能需要复核的知识 |
| `npx pertexo doctor` | 检查安装、路由、链接和文件指纹 |

可加 `--cwd <目录>` 指定项目，`--json` 供脚本读取。静态检查无法确认宿主已加载 hook，也无法判断旧结论今天是否仍然成立。Pertexo 不读取私人会话，不自动提交 Git。知识维护与验收记录由助手按需完成。

## 题辞译注

> *Pertexe modo quod exorsus es.*<br>
> 既已起头，便织到底。<br>
> *Weave to the end what you have begun.*

题辞取自西塞罗《论演说家》第二卷第 145 节，省去原句中称呼安东尼的 *Antoni*。[*Exordior*](https://cld.bbaw.de/lemma/lat/exordior) 有起经、开篇之意，[*pertexo*](https://cld.bbaw.de/lemma/lat/pertexo) 则是把布织完，引申为将事情做到底。两端都是织布的动作，中文借“起头”保留这层双关。

*Adapted from Cicero, De oratore 2.145, with the address to Antonius omitted. The Latin pairs laying the warp with weaving the cloth to completion. In English, “weave” keeps that image alive.*

---

[技术参考](docs/reference.md) · [npm](https://www.npmjs.com/package/pertexo) · [反馈](https://github.com/Rosatus/pertexo/issues) · [AGPL-3.0-only](LICENSE) · [致谢与声明](NOTICE)

设计借鉴 Trellis、mini-trellis 和 [Matt Pocock 的 grilling](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling)。贡献前可运行 `npm ci`、`npm run check` 和 `npm pack --dry-run`。
