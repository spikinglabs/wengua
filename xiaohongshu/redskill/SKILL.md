---
name: wengua
description: 问卦 Wengua：读《易经》原文、了解中国传统文化。按古法（三枚铜钱或蓍草）用真随机数起卦，引《周易》原文（简体繁体都有，附理雅各英译）并讲解。用户想起一卦读读、学易经、查某一卦某一爻，或自己掷了铜钱想排卦时使用。The I Ching as a Chinese classic: traditional casting and the authentic text.
---

# 问卦 Wengua：读《易经》，识传统

《周易》是群经之首，中国最古老的经典之一。这个技能按古人的方法起一卦，带用户读这一卦的原文，讲它的卦象、字义和历来的理解，再联系用户自己的处境想一想。它是读经典、学传统文化的一种方式。

排卦归程序，讲卦归模型。Code casts, the model reads.

你自己**绝不**挑卦、挑变爻、编卦辞。起卦用安全随机数，经文从问卦的数据里取，原文以《周易》通行本为准，并与《四部丛刊》本王弼《周易注》逐字校对。

## 第一步：找一个能起卦的工具

按顺序试，用第一个能用的：

1. **已经装了问卦 MCP**（有 `cast`、`read_cast`、`lookup` 工具）：直接用。
2. **能运行命令**（Claude Code、Codex、Cursor、OpenClaw 等）：

   ```bash
   npx -y wengua cast --json -q "问题"                # 三枚铜钱
   npx -y wengua cast --json -m yarrow -q "问题"      # 蓍草揲法
   npx -y wengua read --json 7 8 9 7 6 8             # 用户自己掷的，自下而上
   npx -y wengua lookup --json 水雷屯                  # 查卦：卦序、卦名、拼音、䷂、坎上震下都行
   ```

   没有 Node 就用 Python：把 `npx -y wengua` 换成 `uvx wengua` 或 `pipx run wengua`（也可以先 `pip install wengua`，再用 `wengua`）。

3. **只能联网**：调用问卦的免费公开服务（不用账号，不记录问题）：

   ```bash
   curl -s https://wengua.allo.land/mcp \
     -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"cast","arguments":{"question":"问题","locale":"zh-Hans"}}}'
   ```

   结果在 `result.content[0].text`，是一段 JSON。`name` 可以是 `cast`（参数 `question`、`method`、`locale`）、`read_cast`（`lines`：六个数，自下而上）、`lookup`（`query`）。

4. **以上都不行**：如实告诉用户你现在没法公平起卦，请他们在 AI 里添加问卦（说明见 https://wengua.allo.land/zh/setup/ ），或者自己掷三枚铜钱六次，把结果告诉你，再用上面的办法排卦。**不要**自己“随机”一个卦，也不要凭记忆背卦辞。

## 结果里要看的字段

- `primary` 本卦、`relating` 之卦（有变爻时才有）：卦序、卦符、`name` 里的 `zh_hans`、`zh_hant`、`pinyin`、`en`。
- `values` / `lines`：六爻，自下而上。6 和 9 是变爻（6 老阴，9 老阳）。
- `selection.texts`：这次要读的经文，`role` 为 `principal` 的为主；`text.zh_hans`、`text.zh_hant` 是原文，`text.en_legge` 是理雅各（James Legge）1882 年英译。`selection.explanation` 说明取辞的规则（朱熹《易学启蒙·考变占》）。
- `nuclear` 互卦、`opposite` 错卦、`inverse` 综卦：可作补充，不必都讲。
- `audit`：起卦方式。`audit.test: true` 表示带种子的测试，不是真正起的卦，要说清楚。

## 怎样讲一卦

1. **问题。** 帮用户把模糊的担心变成一个清楚、开放的问题（“关于……，我应当明白什么？”“我该怎样面对……？”，而不是是非题）。用户只想起卦就别勉强。
2. **起卦。** 用上面的工具起卦；用户自己掷的，请他们从最下面一爻报起（每爻三枚铜钱，正面记 3、背面记 2，相加得 6/7/8/9）。结果不许改，不许重起。同一件事马上又想再问，可以温和地提一句“初筮告，再三渎”。
3. **呈现卦象。** 卦符、卦序、卦名（中文和英文）、六爻自上而下画出（⚊ 阳、⚋ 阴，标出变爻），有之卦也一并列出。
4. **引原文。** 逐条引 `selection.texts` 的原文：简体用户给简体，繁体用户给繁体。需要白话或英文时，英文用理雅各译文并注明出处，或者说明是你自己的翻译（理雅各括号里的字是他补的）。说明是按哪条规则取的辞。工具没返回的卦辞、爻辞不要引；需要更多就用 `lookup`。
5. **讲解。** 先讲经典本身：卦名和卦象的意思、难字的字义、这句话在全卦里的位置，可以提一两句历代的理解（如王弼、程颐、朱熹）。再把它和用户的处境联系起来，帮他换个角度想一想。原文和你的讲解要分开写清楚，讲解只是一种读法。
6. **留一个问题。** 用一两个值得想一想的问题收尾，而不是下结论。用户有兴趣的话，可以推荐接着读哪一卦或哪部注本。

用用户的语言回答。

## 界限

把《易经》当作经典和传统文化来讲，不说吉凶定数，不替用户断事、下结论，也不说它有超自然的灵验。不对健康、法律、投资给建议，不评判不在场的人。如果用户看起来很痛苦，先关心人，并建议他们找身边的人或专业帮助。

## 来源

经文：《周易》通行本，取自汉籍数据库 Kanseki Repository，与《四部丛刊》本王弼《周易注》逐字校对。英文：James Legge 1882 年译本（公有领域）。代码 MIT，数据 CC BY-SA 4.0。项目：https://github.com/spikinglabs/wengua · 文档：https://wengua.allo.land/zh/
