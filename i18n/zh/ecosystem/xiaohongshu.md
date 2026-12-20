---
description: "问卦在小红书：读《易经》原文、了解传统文化的 RED Skill 和小工具。"
---

# 小红书

小红书允许创作者在笔记下挂两种 AI 作品，都在创作服务平台的 Builder Hub 发布。在小红书上，问卦的定位是中国传统文化和《易经》经典阅读：按古法起一卦，读这一卦的原文。两种作品都有，放在 [`xiaohongshu/`](https://github.com/spikinglabs/wengua/tree/main/xiaohongshu)。

## RED Skill

RED Skill 是一个 `SKILL.md`，读者从笔记里复制口令，装进自己的 AI 助手（Claude Code、Codex、Cursor、OpenClaw 等）。小红书只保留 Markdown，所以这个技能不带脚本，而是告诉 AI 按顺序这样公平起卦：

1. 已经接入问卦 MCP，就用它的工具；
2. 能运行命令，就用 `npx -y wengua cast --json`，或用 Python 的 `uvx wengua`；
3. 只能联网，就用一次 `curl` 调用 `https://wengua.allo.land/mcp`（`tools/call`，不需要会话）；
4. 都不行，就如实说明，请用户自己掷铜钱。绝不编造卦象。

其余和 [Agent Skill](skill.md) 一样：先把问题问清楚，按规则引用经文（简繁随用户），解读和原文分开，最后留一个值得想的问题。技能用中文写成：[`xiaohongshu/redskill/SKILL.md`](https://github.com/spikinglabs/wengua/blob/main/xiaohongshu/redskill/SKILL.md)。

## 小工具

小工具是挂在笔记里的小网页。容器不允许任何网络请求、内联脚本和 `eval`，安卓 WebView 最低到 Chrome 61。所以问卦小工具把核心库和数据集（约 390 KB）打包成一个编译到 ES2017 的 `app.js`，完全离线运行：

- **掷铜钱：** 每次三枚，掷六次，卦从下往上一爻一爻长出来；
- **蓍草：** 一步完成大衍筮法；
- **自己掷的：** 填每次有几个正面；
- 结果里有本卦、之卦、变爻，按朱熹考变占取出的经文和取辞的理由，以及每一卦的全文，可切换简体、繁体或附理雅各英译；
- **保存卦图** 把卦图存到相册，**发一篇笔记** 带着卦图和经文打开发笔记页面。问题不会出现在卦图或笔记里。

[在浏览器里试用小工具](https://wengua.allo.land/xiaohongshu/minitool/){ .md-button } [下载 wengua-minitool.zip](https://wengua.allo.land/wengua-minitool.zip){ .md-button }

浏览器里的版本和 zip 里的文件完全一样；不在小红书里时，「保存卦图」和「发一篇笔记」两个按钮会隐藏。

起卦用 `crypto.getRandomValues`，和问卦的其他产品一样。问题只留在手机上。

构建并检查：

```bash
cd xiaohongshu/minitool
npm install
npm run check   # 生成 dist/wengua-minitool.zip，并按容器规则检查
```

zip 里是 `index.html`、`app.js` 和 `style.css`，可以直接在 Builder Hub（小工具 → 上传）上传。小工具不需要特殊权限：不用相机、麦克风、定位，也不读头像昵称。
