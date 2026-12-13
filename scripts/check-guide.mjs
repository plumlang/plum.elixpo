// Checks the code in the guide, the cookbook and the Python page against a
// real plum, so every example on those pages runs and prints what the page
// says it prints.
//
//   node scripts/check-guide.mjs path/to/plum [--work DIR] [files...]
//
// With no files it checks content/learn/, content/cookbook/ and
// content/site/python.md. In each page, in order:
//
//   ```plum                 checked with `plum check`; when the next block
//                           is ```text output, run, and its output (standard
//                           output and error together) must match exactly
//   ```plum norun           only checked (a server that runs until stopped)
//   ```plum nocheck         left alone (a fragment, or a mistake on purpose)
//   ```plum fails           run like ```plum, but it must exit with an error
//                           (a compile error or one thrown while it runs)
//   ```LANG file=NAME       written to NAME in the page's folder first, so
//                           later blocks can `seed ./NAME` or read it
//   ```console              each `$ plum ...` line is run in the page's
//                           folder, and the lines after it, up to the next
//                           `$`, are its output (```console norun: skipped)
//
// Each page gets a folder of its own, under --work (default: a new folder
// in the system's temporary directory), and its blocks run in it. Node's
// standard library only.
//
// CI runs it with the release the site documents (.github/workflows/guide.yml).

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";

const DEFAULT_PATHS = ["content/learn", "content/cookbook", "content/site/python.md"];

function usage() {
  console.error("usage: node scripts/check-guide.mjs path/to/plum [--work DIR] [files...]");
  process.exit(2);
}

const args = process.argv.slice(2);
if (args.length === 0) usage();
const plum = resolve(args.shift());
let work;
let ownWork = false;
const paths = [];
while (args.length > 0) {
  const arg = args.shift();
  if (arg === "--work") work = resolve(args.shift() ?? usage());
  else paths.push(arg);
}
if (!work) {
  work = mkdtempSync(join(tmpdir(), "plum-guide-"));
  ownWork = true;
}

function markdownFiles(path) {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => join(path, name));
}

/** The fenced blocks of a page: info string, text and line number. */
function blocks(markdown) {
  const found = [];
  const lines = markdown.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const open = /^(`{3,})(.*)$/.exec(lines[i]);
    if (!open) continue;
    const body = [];
    let j = i + 1;
    while (j < lines.length && !lines[j].startsWith(open[1])) body.push(lines[j++]);
    const info = open[2].trim().split(/\s+/).filter(Boolean);
    found.push({ lang: info[0] ?? "", flags: info.slice(1), text: `${body.join("\n")}\n`, line: i + 1 });
    i = j;
  }
  return found;
}

function run(cwd, command, input) {
  const done = spawnSync(plum, command, { cwd, encoding: "utf8", timeout: 60_000, input: input ?? "" });
  return { code: done.status, output: (done.stdout ?? "") + (done.stderr ?? "") + (done.error ? String(done.error) : "") };
}

/** "a b 'c d'" -> ["a", "b", "c d"]: enough shell for the console blocks. */
function words(line) {
  return [...line.matchAll(/'([^']*)'|"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
}

function diff(expected, actual) {
  return `--- expected\n${expected}--- got\n${actual}`;
}

const problems = [];
let checked = 0;
let ran = 0;
const files = (paths.length > 0 ? paths : DEFAULT_PATHS).flatMap(markdownFiles);

for (const file of files) {
  const page = relative(process.cwd(), file);
  const dir = join(work, page.replace(/[\\/]/g, "_").replace(/\.md$/, ""));
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const list = blocks(readFileSync(file, "utf8"));
  const where = (block) => `${page}:${block.line}`;

  list.forEach((block, i) => {
    const fileFlag = block.flags.find((f) => f.startsWith("file="));
    const name = fileFlag ? fileFlag.slice(5) : `block-${block.line}.plum`;
    if (fileFlag || block.lang === "plum") {
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), block.text);
    }

    if (block.lang === "console" && !block.flags.includes("norun")) {
      const lines = block.text.replace(/\n$/, "").split("\n");
      for (let k = 0; k < lines.length; k++) {
        if (!lines[k].startsWith("$ ")) continue;
        const command = words(lines[k].slice(2));
        const expected = [];
        while (k + 1 < lines.length && !lines[k + 1].startsWith("$ ")) expected.push(lines[++k]);
        if (command[0] !== "plum") {
          problems.push(`${where(block)}: only plum commands can run in a console block: ${lines[k]}`);
          continue;
        }
        const want = expected.length > 0 ? `${expected.join("\n")}\n` : "";
        const { output } = run(dir, command.slice(1));
        ran++;
        if (output !== want) problems.push(`${where(block)}: \`${command.join(" ")}\` printed something else\n${diff(want, output)}`);
      }
      return;
    }

    if (block.lang !== "plum" || block.flags.includes("nocheck")) return;
    checked++;
    const fails = block.flags.includes("fails");
    const check = run(dir, ["check", name]);
    if (check.code !== 0 && !fails) {
      problems.push(`${where(block)}: plum check failed\n${check.output}`);
      return;
    }
    const next = list[i + 1];
    const hasOutput = next && next.lang === "text" && next.flags.includes("output");
    if (block.flags.includes("norun") || !hasOutput) return;
    const result = run(dir, ["run", name]);
    ran++;
    if (fails && result.code === 0) problems.push(`${where(block)}: expected the program to fail, but it exited with 0`);
    if (!fails && result.code !== 0) problems.push(`${where(block)}: exited with ${result.code}\n${result.output}`);
    // A failing program's trace names its file: the page shows it as main.plum.
    const output = result.output.replaceAll(basename(name), fileFlag ? basename(name) : "main.plum");
    if (output !== next.text) problems.push(`${where(block)}: the output differs\n${diff(next.text, output)}`);
  });
}

for (const problem of problems) console.error(`${problem}\n`);
const version = run(work, ["version"]).output.trim();
if (ownWork) rmSync(work, { recursive: true, force: true });
if (problems.length > 0) {
  console.error(`guide: ${problems.length} problem(s) in ${files.length} pages (${version})`);
  process.exit(1);
}
console.log(`guide: ${files.length} pages, ${checked} programs checked, ${ran} runs matched their output (${version})`);
