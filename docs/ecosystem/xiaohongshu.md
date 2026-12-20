---
description: "Wengua on Xiaohongshu (小红书): a RED Skill for AI assistants and an offline mini tool (小工具) that casts and shows the original text inside a note."
---

# Xiaohongshu (小红书)

Xiaohongshu lets creators attach two kinds of AI work to a note, both published through the creator platform's Builder Hub. Wengua ships both. On Xiaohongshu, Wengua is presented as Chinese traditional culture and reading the classic: cast a hexagram the traditional way and read its original text. They live in [`xiaohongshu/`](https://github.com/spikinglabs/wengua/tree/main/xiaohongshu).

## RED Skill

A RED Skill is a `SKILL.md` that readers install into their own AI assistant (Claude Code, Codex, Cursor, OpenClaw and others) by copying a command from the note. Xiaohongshu keeps only the Markdown, so this skill has no bundled script. Instead it tells the assistant how to get a fair cast, in this order:

1. the Wengua MCP tools, if they are already connected;
2. the CLI: `npx -y wengua cast --json`, or `uvx wengua` with Python;
3. the hosted server: one `curl` call to `https://wengua.allo.land/mcp` (`tools/call`, no session needed);
4. otherwise, it says so and asks the person to cast coins themselves. It never makes up a hexagram.

The rest follows the [Agent Skill](skill.md): one clear question, the texts the rules select in the reader's script, interpretation kept apart from the text, and a reflective question at the end. The skill is written in Chinese: [`xiaohongshu/redskill/SKILL.md`](https://github.com/spikinglabs/wengua/blob/main/xiaohongshu/redskill/SKILL.md).

## Mini tool (小工具)

A mini tool is a small web app that runs inside a note. The container allows no network requests, no inline scripts and no `eval`, and Android WebViews go back to Chrome 61. So the Wengua mini tool bundles the core library and the dataset (about 390 KB) into one `app.js` compiled to ES2017, and works fully offline:

- **掷铜钱 (coins):** six tosses of three coins, revealed one toss at a time as the hexagram builds from the bottom up;
- **蓍草 (yarrow):** the yarrow-stalk method in one step;
- **自己掷的 (your own cast):** enter how many heads each toss showed;
- the result shows the primary and relating hexagrams, the changing lines, the texts Zhu Xi's rule selects and why, and the full text of each hexagram, in simplified or traditional Chinese, or with Legge's English;
- **保存卦图** saves a card image to the photo album and **发一篇笔记** opens the note editor with that image and the texts. The question is never put on the card or in the note.

[Try the mini tool in your browser](https://wengua.allo.land/xiaohongshu/minitool/){ .md-button } [Download wengua-minitool.zip](https://wengua.allo.land/wengua-minitool.zip){ .md-button }

The browser copy runs the same files as the zip; outside Xiaohongshu the save-image and post-note buttons are hidden.

The cast uses `crypto.getRandomValues`, like every other Wengua surface. The question stays on the phone.

Build and check it:

```bash
cd xiaohongshu/minitool
npm install
npm run check   # builds dist/wengua-minitool.zip and checks it against the container rules
```

The zip holds `index.html`, `app.js` and `style.css`, ready to upload in Builder Hub (小工具 → 上传). The tool asks for no special permissions: it uses no camera, microphone, location or profile data.
