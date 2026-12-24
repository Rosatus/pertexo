# CLI 与安装

方向复核与其他平台技能共用受管文件指纹和备份。更新时保留原项目地图、索引、模块、PRD 和路由，不能靠替换模板处理旧约束。升级与本地冲突验证见[旧安装 CLI 用例](../../test/cli.test.mjs)。

观察于 2026-10-20：入口为 bin/neo-trellis.mjs，调用 src/cli.mjs。planInstall 生成计划，applyPlan 执行。计划包含 writes Map、removals 数组、notes 数组。

- init 合并 AGENTS/CLAUDE 管理块、SessionStart hook，保留用户其他配置。
- map/modules/spec/research 归项目所有，重新初始化不能覆盖。
- skill/runtime 归安装器管理；manifest 保存哈希，升级遇到用户修改停止。
- 备份保存所有被替换或删除的原件；普通应用错误恢复原件，断电不保证自动恢复。
- writes 的值可以是字符串或 Buffer；预览与应用通过 contentMatches 按字节比较，避免重复写入。
- npm 发布前 prepublishOnly 执行 npm run check；包内容由 package.json files 白名单限定。GitHub CI 覆盖 Windows/Ubuntu 与 Node 20/24 的测试和打包预览。
- GitHub Release 使用简短版本标题，正文直接写变更。使用中文时在下方提供对应英文；两种语言可以共用一份升级命令。用户于 2026-11-23 修订 0.4.0 发布说明时确认了此排版要求，示例见 [v0.4.0](../../docs/releases/v0.4.0.md)。

旧平台集成只清理已知位置、清单中有记录且指纹匹配的文件。本地修改保留并提示，不能删除整个技能目录。验证见 [安装测试](../../test/install.test.mjs) 和 [CLI 测试](../../test/cli.test.mjs)。

`src/terminal.mjs` 提供人类可读摘要，`--json` 输出单个对象。重定向和 NO_COLOR 禁用颜色。CLI 版本读取 package.json。doctor 忽略 Markdown 代码示例并解析链接编码和锚点。
