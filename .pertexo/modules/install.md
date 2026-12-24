# CLI 与安装

方向复核与其他平台技能共用受管文件指纹和备份。更新时保留原项目地图、索引、模块、PRD 和路由，不能靠替换模板处理旧约束。升级与本地冲突验证见[旧安装 CLI 用例](../../test/cli.test.mjs)。

2026-12-24 更名后入口为 bin/pertexo.mjs，调用 src/cli.mjs。planInstall 生成计划，applyPlan 执行。计划包含 writes Map、removals 数组、notes 数组。

- init 合并 AGENTS/CLAUDE 管理块、SessionStart hook，保留用户其他配置。
- map/modules/spec/research 归项目所有，重新初始化不能覆盖。
- skill/runtime 归安装器管理；manifest 保存哈希，升级遇到用户修改停止。
- 备份保存所有被替换或删除的原件；普通应用错误恢复原件，断电不保证自动恢复。
- writes 的值可以是字符串或 Buffer；预览与应用通过 contentMatches 按字节比较，避免重复写入。
- npm 发布前 prepublishOnly 执行 npm run check；包内容由 package.json files 白名单限定。GitHub CI 覆盖 Windows/Ubuntu 与 Node 20/24 的测试和打包预览。
- GitHub Release 使用简短版本标题，正文直接写变更。使用中文时在下方提供对应英文；两种语言可以共用一份升级命令。用户于 2026-11-23 修订 0.4.0 发布说明时确认了此排版要求，示例见 [v0.4.0](../../docs/releases/v0.4.0.md)。

旧平台集成只清理已知位置、清单中有记录且指纹匹配的文件。本地修改保留并提示，不能删除整个技能目录。验证见 [安装测试](../../test/install.test.mjs) 和 [CLI 测试](../../test/cli.test.mjs)。

`src/terminal.mjs` 提供人类可读摘要，`--json` 输出单个对象。重定向和 NO_COLOR 禁用颜色。CLI 版本读取 package.json。doctor 忽略 Markdown 代码示例并解析链接编码和锚点。

2026-12-24 用户确定产品名 Pertexo，npm 包和命令为 `pertexo`。升级使用同一个 `init`。见[旧项目升级](../../docs/reference.md#旧项目升级)。

- `src/upgrade.mjs` 检查旧清单和目录冲突。计划可包含一次 `move`，写入项指向新路径，预览和指纹比较从原位置读取。清理仅按受管的已知原路径执行。不要将清单内任意键当作删除目标。
- `src/storage.mjs` 先完整备份旧目录，整体改名，随后刷新集成。旧目录内只更新路由路径、显式指回原根目录的知识链接及受管文件。保留正文中的历史称谓、计划与归档证据。回滚测试模拟更名后写入清单失败。
- 根 `.gitignore` 跟随知识目录改名，保留旧备份的忽略规则。原版 Trellis 目录仍不参与安装。
