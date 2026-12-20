"""Build the Xiaohongshu mini tool and put a web copy in the site.

Usage: python scripts/add_minitool.py [SITE_DIR]

The same files that go into wengua-minitool.zip are served at
/xiaohongshu/minitool/, so the tool can be tried in any phone browser. Outside
Xiaohongshu the save-image and post-note buttons are hidden. The copy is marked
noindex: it is a test page, not a second home for the tool.
"""
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOL = ROOT / "xiaohongshu" / "minitool"


def main(site: str = "site") -> None:
    subprocess.run(["npm", "ci", "--no-audit", "--no-fund"], cwd=TOOL, check=True)
    subprocess.run(["npm", "run", "check"], cwd=TOOL, check=True)
    out = ROOT / site / "xiaohongshu" / "minitool"
    shutil.rmtree(out, ignore_errors=True)
    shutil.copytree(TOOL / "dist" / "wengua-minitool", out)
    shutil.copy(TOOL / "dist" / "wengua-minitool.zip", ROOT / site / "wengua-minitool.zip")
    index = out / "index.html"
    html = index.read_text(encoding="utf-8")
    html = html.replace("<meta charset=\"utf-8\">", "<meta charset=\"utf-8\">\n<meta name=\"robots\" content=\"noindex\">", 1)
    index.write_text(html, encoding="utf-8")
    print(f"Mini tool copied to {out.relative_to(ROOT)}/")


if __name__ == "__main__":
    main(*sys.argv[1:])
