/**
 * Builds the Xiaohongshu mini tool into dist/ and dist/wengua-minitool.zip.
 * The mini tool sandbox allows no network requests and no inline scripts, and
 * Android WebViews go back to Chrome 61, so everything is bundled into one
 * external app.js compiled down to ES2017.
 */
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "dist");
const pkg = join(out, "wengua-minitool");
rmSync(out, { recursive: true, force: true });
mkdirSync(pkg, { recursive: true });

// The tool only needs the texts: drop source records and variant notes (and the URLs in them).
const pruneData = {
  name: "prune-data",
  setup(b) {
    b.onLoad({ filter: /iching\.json$/ }, (args) => {
      const d = JSON.parse(readFileSync(args.path, "utf8"));
      for (const h of d.hexagrams) { delete h.source; delete h.variants; delete h.wenyan; }
      return { contents: JSON.stringify(d), loader: "json" };
    });
  },
};

const version = JSON.parse(readFileSync(join(here, "../../js/package.json"), "utf8")).version;
await build({
  entryPoints: [join(here, "src/app.ts")],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2017", "chrome61", "safari15"],
  charset: "utf8",
  legalComments: "none",
  banner: { js: `/* Wengua 问卦 mini tool ${version}. Code MIT; classical texts public domain; dataset CC BY-SA 4.0. https://github.com/spikinglabs/wengua */` },
  plugins: [pruneData],
  outfile: join(pkg, "app.js"),
});
copyFileSync(join(here, "src/index.html"), join(pkg, "index.html"));
copyFileSync(join(here, "src/style.css"), join(pkg, "style.css"));

const zip = join(out, "wengua-minitool.zip");
execFileSync("python3", ["-I", "-c",
  "import sys,zipfile,os\n" +
  "src,dst=sys.argv[1],sys.argv[2]\n" +
  "with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as z:\n" +
  "  for n in sorted(os.listdir(src)): z.write(os.path.join(src,n),n)\n",
  pkg, zip]);
console.log(`built ${zip}`);
