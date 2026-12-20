"""Build src/plain.json from plain/plain-*.txt.

The plain-language notes are Wengua's own short modern readings of each
hexagram and line (简体, with 繁體 made by OpenCC and a short English note
per hexagram). They are a reading aid, not a translation; the original text
is always shown next to them.

    pip install opencc-python-reimplemented
    python plain/make_plain.py
"""
import json
from pathlib import Path

from opencc import OpenCC

HERE = Path(__file__).parent
s2t = OpenCC("s2t").convert
out = {}
cur = None
for f in sorted(HERE.glob("plain-*.txt")):
    for raw in f.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("@"):
            n, key, plain, ekey, eplain = line[1:].split("|")
            cur = {"key": key, "plain": plain, "en_key": ekey, "en_plain": eplain, "lines": []}
            out[int(n)] = cur
        else:
            cur["lines"].append(line)

assert sorted(out) == list(range(1, 65)), sorted(set(range(1, 65)) - set(out))
data = []
for n in range(1, 65):
    h = out[n]
    want = 7 if n in (1, 2) else 6
    assert len(h["lines"]) == want, (n, len(h["lines"]))
    data.append({
        "n": n,
        "key": [h["key"], s2t(h["key"])],
        "plain": [h["plain"], s2t(h["plain"])],
        "en": [h["en_key"], h["en_plain"]],
        "lines": [[l, s2t(l)] for l in h["lines"]],
    })
(HERE.parent / "src" / "plain.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print("wrote", len(data), "hexagrams")
