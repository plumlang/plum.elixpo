// "Open in CodePen": the playground's program as a runnable pen, sent with
// CodePen's prefill API (a form POST to /pen/define; nothing is stored here).
// The pen loads plum from the npm package on jsDelivr, version 2.x, so it
// keeps working as Plumlang releases; plum.js finds plum.wasm next to itself.

const PLUM_JS = "https://cdn.jsdelivr.net/npm/@plumlang/plumlang@2/plum.js";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The prefill data for a pen that edits and runs `source`. */
export function codepenData(source: string) {
  const html = `<!-- Plumlang (https://plum.elixpo.com), running in your browser as WebAssembly. -->
<main>
  <textarea id="source" spellcheck="false">${escapeHtml(source)}</textarea>
  <button id="run">Run</button>
  <pre id="output">Loading plum…</pre>
</main>

<script type="module">
  import createPlum from "${PLUM_JS}";

  const plum = await createPlum();
  const source = document.getElementById("source");
  const output = document.getElementById("output");

  function run() {
    const result = plum.run(source.value);
    output.textContent = (result.stdout + result.stderr) || "(no output)";
    output.classList.toggle("error", result.exitCode !== 0);
  }

  document.getElementById("run").addEventListener("click", run);
  source.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
  });
  output.textContent = \`plum \${plum.version}: press Run (Ctrl+Enter)\`;
</script>`;
  const css = `body { margin: 0; font: 14px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; background: #faf8fc; color: #24143a; }
main { display: grid; gap: 8px; padding: 12px; }
textarea { min-height: 16em; padding: 10px; font: inherit; border: 1px solid #d9cfe6; border-radius: 6px; resize: vertical; }
button { justify-self: start; padding: 6px 16px; font: inherit; color: #fff; background: #6b2fa3; border: 0; border-radius: 6px; cursor: pointer; }
pre { margin: 0; padding: 10px; min-height: 4em; white-space: pre-wrap; background: #fff; border: 1px solid #d9cfe6; border-radius: 6px; }
pre.error { color: #a1192f; }
@media (prefers-color-scheme: dark) {
  body { background: #17101f; color: #eee6f7; }
  textarea, pre { background: #221830; color: inherit; border-color: #3a2c4d; }
}`;
  return {
    title: "Plumlang program",
    description: "A Plumlang program, running in the browser with WebAssembly. https://plum.elixpo.com",
    tags: ["plumlang", "webassembly"],
    html,
    css,
    js: "",
    editors: "100",
  };
}

/** Open `source` in a new CodePen pen (a POST to CodePen in a new tab). */
export function openInCodepen(source: string) {
  const form = document.createElement("form");
  form.action = "https://codepen.io/pen/define";
  form.method = "POST";
  form.target = "_blank";
  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "data";
  input.value = JSON.stringify(codepenData(source));
  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
  form.remove();
}
