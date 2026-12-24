// app.js - Quantum Lab page: lesson list, lesson text, circuit bench, results.
import createQsim from "./qsim.mjs";
import { layoutCircuit } from "./diagram.mjs";
import { circuitToDaitai, daitaiToJsonText } from "./daitai.mjs";
import { verifyIonqPayload, verifyPassed } from "./verify.mjs";
import { circuitToOpenQasm } from "./openqasm.mjs";
import { prefixCircuit, gateCount } from "./step.mjs";
import { circuitSpecs, expectationZ } from "./specs.mjs";
import { optimize } from "./variational.mjs";
import { adjointCircuit, controlledCircuit, simplifyCircuit } from "./transform.mjs";
import { parseAmplitudes, pauliTable, blochVectors } from "./pauli.mjs";

const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// Small Markdown subset for lesson.md: headings, paragraphs, lists, code blocks, `code`, **bold**.
function renderMarkdown(md) {
  const inline = (t) => escapeHtml(t)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const out = [];
  let inCode = false, code = [];
  for (const line of md.replace(/\r/g, "").split("\n")) {
    if (line.startsWith("```")) {
      if (inCode) { out.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`); code = []; }
      inCode = !inCode;
      continue;
    }
    if (inCode) { code.push(line); continue; }
    let m;
    if ((m = line.match(/^(#{1,3})\s+(.*)$/))) out.push(`<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`);
    else if ((m = line.match(/^\s*(\d+\.|[-*])\s+(.*)$/))) {
      const tag = /\d/.test(m[1]) ? "ol" : "ul";
      if (out.length && out[out.length - 1] === `</${tag}>`) out.pop(); else out.push(`<${tag}>`);
      out.push(`<li>${inline(m[2])}</li>`, `</${tag}>`);
    } else if (line.trim() === "") out.push("");
    else if (out.length && out[out.length - 1].startsWith("<p>") && !out[out.length - 1].endsWith("</p>"))
      out[out.length - 1] += " " + inline(line);
    else out.push("<p>" + inline(line));
  }
  return out.map((s) => (s.startsWith("<p>") && !s.endsWith("</p>") ? s + "</p>" : s)).join("\n");
}


// Circuit diagram: layout from diagram.mjs, drawn as plain SVG.
// Qubit 0 is the top wire; classical bits are double wires below
// the qubits (c0 first). A measure is a meter box with a double
// line down to its classical row; a conditioned gate has a double
// line from its classical row, labelled with the value that lets
// it fire (c0=1). Channels are dashed labelled boxes (DEP 0.01).
// While the JSON doesn't parse (or isn't a valid circuit), the
// last good diagram stays and a note says so.
function renderDiagram(layout, highlightColumn = -1) {
  const gutter = 36, colW = 54, rowH = 34, pad = 12;
  const rows = layout.qubits + layout.clbits;
  const width = gutter + Math.max(layout.columnCount, 1) * colW + pad;
  const height = rows * rowH + pad;
  const x = (column) => gutter + column * colW + colW / 2;
  const y = (row) => pad / 2 + row * rowH + rowH / 2;
  const out = [`<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">`];

  for (let q = 0; q < layout.qubits; q++) {
    out.push(`<text class="qubit-label" x="${gutter - 6}" y="${y(q)}">q${q}</text>`);
    out.push(`<line class="wire" x1="${gutter}" y1="${y(q)}" x2="${width - pad / 2}" y2="${y(q)}"/>`);
  }
  for (const row of layout.classicalRows) {
    out.push(`<text class="qubit-label" x="${gutter - 6}" y="${y(row.row)}">${row.label}</text>`);
    for (const dy of [-2, 2]) {
      out.push(`<line class="classical-wire" x1="${gutter}" y1="${y(row.row) + dy}" x2="${width - pad / 2}" y2="${y(row.row) + dy}"/>`);
    }
  }

  const box = (cx, cy, label, h = 24, cls = "") =>
    `<rect class="gate-box ${cls}" x="${cx - 23}" y="${cy - h / 2}" width="46" height="${h}" rx="4"/>` +
    `<text class="gate-label" x="${cx}" y="${cy}"` +
    (label.length > 6 ? ` style="font-size:9px"` : "") +
    `>${escapeHtml(label)}</text>`;

  if (highlightColumn >= 0) {
    out.push(`<rect class="step-highlight" x="${x(highlightColumn) - colW / 2}" y="0" width="${colW}" height="${height}"/>`);
  }

  // Classical double lines first, so gate boxes draw over their
  // tops. Each runs from the bottom of its gate to the classical
  // row; a condition is labelled c<i>=<value> at the row.
  for (const link of layout.classicalConnections) {
    const gate = layout.gates[link.gateIndex];
    const cx = x(link.column);
    const bottom = Math.max(...gate.qubits.map(y)) +
      (gate.kind === "swap" ? 8
        : gate.kind === "controlled" &&
          (gate.label === "⊕" || gate.label === "●") ? 9 : 12);
    for (const dx of [-2, 2]) {
      out.push(`<line class="classical-link" x1="${cx + dx}" y1="${bottom}" x2="${cx + dx}" y2="${y(link.row)}"/>`);
    }
    out.push(`<circle class="control-dot" cx="${cx}" cy="${y(link.row)}" r="3"/>`);
    if (link.type === "condition") {
      out.push(`<text class="classical-label" x="${cx + 6}" y="${y(link.row) - 7}">c${link.clbit}=${link.value}</text>`);
    }
  }

  for (const gate of layout.gates) {
    const cx = x(gate.column);
    if (gate.kind === "measure") {
      const cy = y(gate.target);
      out.push(`<rect class="gate-box" x="${cx - 23}" y="${cy - 12}" width="46" height="24" rx="4"/>`);
      // Meter: a semicircular scale with a needle.
      out.push(`<path class="meter" d="M ${cx - 11} ${cy + 7} A 11 11 0 0 1 ${cx + 11} ${cy + 7}"/>`);
      out.push(`<line class="meter" x1="${cx}" y1="${cy + 7}" x2="${cx + 8}" y2="${cy - 5}"/>`);
      out.push(`<circle class="control-dot" cx="${cx}" cy="${cy + 7}" r="2"/>`);
    } else if (gate.kind === "reset" || gate.kind === "channel") {
      out.push(box(cx, y(gate.target), gate.label, 24,
                   gate.kind === "channel" ? "channel-box" : ""));
    } else if (gate.kind === "single") {
      out.push(box(cx, y(gate.target), gate.label));
    } else if (gate.kind === "ms") {
      const [a, b] = gate.targets;
      const top = Math.min(y(a), y(b)), bottom = Math.max(y(a), y(b));
      out.push(box(cx, (top + bottom) / 2, gate.label, bottom - top + 24));
    } else if (gate.kind === "swap") {
      const [a, b] = gate.targets;
      out.push(`<line class="link" x1="${cx}" y1="${y(a)}" x2="${cx}" y2="${y(b)}"/>`);
      for (const q of gate.targets) {
        out.push(`<text class="gate-label" x="${cx}" y="${y(q)}" style="font-size:16px">×</text>`);
      }
    } else { // controlled
      const gateRows = [...gate.controls, gate.target];
      const top = Math.min(...gateRows.map(y)), bottom = Math.max(...gateRows.map(y));
      out.push(`<line class="link" x1="${cx}" y1="${top}" x2="${cx}" y2="${bottom}"/>`);
      for (const q of gate.controls) {
        out.push(`<circle class="control-dot" cx="${cx}" cy="${y(q)}" r="4"/>`);
      }
      const ty = y(gate.target);
      if (gate.label === "⊕") {
        out.push(`<circle class="target-ring" cx="${cx}" cy="${ty}" r="9"/>`);
        out.push(`<line class="link" x1="${cx - 9}" y1="${ty}" x2="${cx + 9}" y2="${ty}"/>`);
        out.push(`<line class="link" x1="${cx}" y1="${ty - 9}" x2="${cx}" y2="${ty + 9}"/>`);
      } else if (gate.label === "●") {
        out.push(`<circle class="control-dot" cx="${cx}" cy="${ty}" r="5"/>`);
      } else {
        out.push(box(cx, ty, gate.label));
      }
    }
  }
  out.push("</svg>");
  return out.join("");
}

// Why this job must not run as asked, or null. Checked before the
// engine is called so the message is the lab's own, in the page:
// a mixed circuit over the density-matrix limit, or amplitudes
// asked of a mixed state. An invalid circuit returns null here
// and the engine (or the diagram note) reports what is wrong.
function runGuard(job, amplitudes = false) {
  let layout;
  try {
    layout = layoutCircuit(job);
  } catch {
    return null;
  }
  if (layout.overDensityLimit) {
    return `circuit has ${layout.qubits} qubits but noise / ` +
      "mid-circuit measurement (lab extensions) use a density " +
      `matrix limited to ${layout.qubitLimit} qubits; pure ` +
      "circuits run to 16 — refusing rather than sampling";
  }
  if (amplitudes && layout.mixed) {
    return "state is mixed; amplitudes are not defined for " +
      "noise / mid-circuit measurement circuits (lab extensions)";
  }
  return null;
}

function isMixed(job) {
  try {
    return layoutCircuit(job).mixed;
  } catch {
    return false;
  }
}

let editorMode = "traditional";   // or "daitai"

// The editor text as IonQ JSON, lowering daitai-lang source if needed.
function currentJsonText() {
  return editorMode === "daitai"
    ? daitaiToJsonText($("circuit").value)
    : $("circuit").value;
}

function setEditorMode(mode) {
  if (mode === editorMode) { syncModeCheckboxes(); return; }
  try {
    $("circuit").value = mode === "daitai"
      ? circuitToDaitai($("circuit").value)
      : daitaiToJsonText($("circuit").value);
  } catch (e) {
    $("diagramNote").textContent =
      `Cannot switch language: ${e.message}`;
    syncModeCheckboxes();
    return;
  }
  editorMode = mode;
  resetStep();
  $("circuitLabel").textContent = mode === "daitai"
    ? "Circuit (daitai-lang, provisional subset — lowers to IonQ JSON)"
    : "Circuit (IonQ-style JSON)";
  syncModeCheckboxes();
  updateDiagram();
}

function syncModeCheckboxes() {
  $("modeTraditional").checked = editorMode === "traditional";
  $("modeDaitai").checked = editorMode === "daitai";
}

function updateDiagram() {
  let parsed;
  try {
    parsed = JSON.parse(currentJsonText());
  } catch (e) {
    $("diagramNote").textContent = editorMode === "daitai"
      ? `${e.message} — showing the last good diagram.`
      : "JSON not valid — showing the last good diagram.";
    return;
  }
  try {
    const layout = layoutCircuit(parsed);
    $("diagram").innerHTML = renderDiagram(layout);
    // Name the density-matrix limit before Run is pressed, not
    // only in the error afterwards. The diagram still draws.
    $("diagramNote").textContent = layout.overDensityLimit
      ? `Density-matrix limit: noise / mid-circuit measurement ` +
        `circuits run to ${layout.qubitLimit} qubits (this has ` +
        `${layout.qubits}; pure circuits run to 16) — Run will refuse.`
      : "";
  } catch (e) {
    $("diagramNote").textContent =
      `Circuit not valid (${e.message}) — showing the last good diagram.`;
  }
}

let run;                 // qsim_run from the WebAssembly module
let lessons = [];        // from lessons/index.json
let current = null;      // current lesson entry

// Results with classical bits print three tokens a line -
// "<record> <qubits> <probability-or-count>", c0 and q0 both
// rightmost. Group those by record, with the record's total, so
// the classical outcome reads first and the qubits under it.
function groupedByRecord(rows, kind, total) {
  const groups = new Map();
  for (const [record, bits, value] of rows) {
    if (!groups.has(record)) groups.set(record, []);
    groups.get(record).push([bits, Number(value)]);
  }
  return [...groups.entries()].map(([record, entries]) => {
    const sum = entries.reduce((s, [, v]) => s + v, 0);
    const share = kind === "shots"
      ? `${sum} of ${total} shots`
      : `${(sum * 100).toFixed(2)}% in total`;
    return `<h4 class="record-heading">Classical record ${escapeHtml(record)} ` +
      `<span class="muted">(c0 rightmost) · ${share}</span></h4>` +
      entries.map(([bits, v]) => kind === "shots"
        ? bar(`|${bits}⟩`, v / total, `${v}`)
        : bar(`|${bits}⟩`, v, `${(v * 100).toFixed(2)}%`)).join("");
  }).join("");
}

function showResult(text, kind) {
  const box = $("result");
  if (!text.startsWith("ok\n")) {
    box.innerHTML = `<p class="error">${escapeHtml(text)}</p>`;
    return;
  }
  const rows = text.slice(3).trim().split("\n").filter(Boolean).map((l) => l.split(/\s+/));
  if (kind === "qubits") {   // lines: "qubit Q: 0 P0 1 P1"
    box.innerHTML = "<h3>Each qubit on its own: chance of reading 1</h3>" + rows.map((r) =>
      bar(`q${r[1].replace(":", "")}`, Number(r[5]), `${(Number(r[5]) * 100).toFixed(2)}%`)).join("");
  } else if (kind === "shots") {
    const grouped = rows.length > 0 && rows[0].length === 3;
    const total = rows.reduce((s, r) => s + Number(r[r.length - 1]), 0);
    box.innerHTML = `<h3>Measured ${total} times</h3>` + (grouped
      ? groupedByRecord(rows, kind, total)
      : rows.map(([bits, n]) =>
          bar(`|${bits}⟩`, Number(n) / total, `${n}`)).join(""));
  } else if (kind !== "amps" && rows.length > 0 && rows[0].length === 3) {
    box.innerHTML = "<h3>Probabilities by classical record</h3>" +
      groupedByRecord(rows, kind, 1);
  } else {
    box.innerHTML = "<h3>Probabilities</h3>" + rows.map(([bits, p, im]) => {
      const prob = kind === "amps" ? Number(p) ** 2 + Number(im) ** 2 : Number(p);
      const amp = kind === "amps"
        ? `amplitude ${Number(p).toFixed(4)} ${Number(im) < 0 ? "−" : "+"} ${Math.abs(Number(im)).toFixed(4)}i` : "";
      return bar(`|${bits}⟩`, prob, `${(prob * 100).toFixed(2)}%`, amp);
    }).join("") + (rows.length === 0 ? "<p class=\"muted\">(no states)</p>" : "");
  }
}

const bar = (name, frac, label, sub = "") => `<div class="row"><span class="bits">${escapeHtml(name)}</span>` +
  `<span class="track"><span class="fill" style="width:${(frac * 100).toFixed(3)}%"></span></span>` +
  `<span class="val">${escapeHtml(label)}</span>` + (sub ? `<span class="sub">${escapeHtml(sub)}</span>` : "") + "</div>";

function runCircuit(kind) {
  let json;
  try {
    json = currentJsonText();
  } catch (e) {
    return showResult(`error: ${e.message}`);
  }
  // Density-matrix limit and the mixed-state amplitudes refusal,
  // stated before the engine is called.
  try {
    const guard = runGuard(JSON.parse(json),
                           kind !== "shots" && kind !== "qubits" &&
                           $("showAmps").checked);
    if (guard) return showResult(`error: ${guard}`);
  } catch { /* not JSON: the engine reports it below */ }
  if (kind === "shots") {
    const shots = Math.floor(Number($("shots").value)), seed = Math.floor(Number($("seed").value));
    if (!(shots >= 1 && shots <= 1000000)) return showResult("error: shots must be between 1 and 1000000");
    if (!(seed >= 0 && seed <= 4294967295)) return showResult("error: seed must be between 0 and 4294967295");
    showResult(run(json, 2, shots, seed), "shots");
  } else if (kind === "qubits") {
    showResult(run(json, 3, 0, 0), "qubits");
  } else {
    const amps = $("showAmps").checked;
    showResult(run(json, amps ? 1 : 0, 0, 0), amps ? "amps" : "probs");
  }
}

// Create locally, see it, then decide: show the exact IonQ job
// payload this circuit lowers to, plus the local simulator's exact
// probabilities. Preview only — nothing is submitted anywhere.
// A circuit using lab extensions previews as what it is: verify
// warns that IonQ does not accept them, the local exact answer is
// still shown, and OpenQASM export refuses channels/noise.
function previewPayload() {
  const panel = $("previewPanel");
  let json, job;
  try {
    json = currentJsonText();
    job = JSON.parse(json);
  } catch (e) {
    panel.innerHTML = `<p class="error">${escapeHtml(e.message)}</p>`;
    return;
  }
  const guard = runGuard(job);
  const local = guard ? `error: ${guard}` : run(json, 0, 0, 0);
  const input = job.input || {};
  const noiseSummary = input.noise && typeof input.noise === "object"
    ? Object.entries(input.noise)
        .map(([k, v]) => `${k} ${v}`).join(", ")
    : null;
  const summary = [
    `${input.qubits} qubits`,
    input.clbits ? `${input.clbits} classical bit(s)` : null,
    `${(input.circuit || []).length} gates`,
    `gateset ${input.gateset || "qis"}`,
    noiseSummary ? `noise ${noiseSummary}` : null,
    isMixed(job) ? "lab extension — not accepted by IonQ" : null,
    `backend ${job.backend}`,
    job.shots !== undefined ? `${job.shots} shots` : null,
  ].filter(Boolean).join(" · ");
  const checks = verifyIonqPayload(job);
  const passed = verifyPassed(checks);
  const warned = checks.some((c) => c.ok === "warn");
  const mark = (c) => c.ok === true ? "✓" : c.ok === "warn" ? "!" : "✗";
  const verifyHtml =
    `<h4>Local verify ${passed
      ? (warned ? "passed with warnings" : "passed") : "FAILED"}</h4><ul>` +
    checks.map((c) => `<li>${mark(c)} ${escapeHtml(c.label)}` +
      (c.detail && c.ok !== true ? ` — ${escapeHtml(c.detail)}` : "") +
      `</li>`).join("") + `</ul>` +
    `<p class="muted">Local mirror of IonQ's documented preflight ` +
    `checks; IonQ's own dry-run verify needs an API key.</p>`;
  const head =
    `<div class="preview-panel"><h3>IonQ payload preview</h3>` +
    `<p class="muted">${escapeHtml(summary)}. Preview only — ` +
    `nothing has been submitted.</p>` + verifyHtml;
  if (!local.startsWith("ok\n")) {
    panel.innerHTML = head +
      specsHtml(job, null) +
      `<pre>${escapeHtml(JSON.stringify(job, null, 2))}</pre>` +
      openQasmHtml(job) +
      `<p class="error">${escapeHtml(local)}</p></div>`;
    return;
  }
  panel.innerHTML = head +
    `<p class="muted">The probabilities below are the local ` +
    `simulator's exact answer: what hardware would sample from, ` +
    `with noise.</p>` +
    specsHtml(job, local.slice(3)) +
    pauliHtml(job, json) +
    `<pre>${escapeHtml(JSON.stringify(job, null, 2))}</pre>` +
    openQasmHtml(job) +
    `<h4>Exact probabilities (local)</h4>` +
    (input.clbits
      ? `<p class="muted">Columns: classical record, qubits, ` +
        `probability — c0 and q0 both rightmost.</p>`
      : "") +
    `<pre>${escapeHtml(local.slice(3).trim())}</pre></div>`;
}

// Circuit specs (gate counts, depth) and exact expectation
// values <Z> per qubit, from the local probabilities. On hardware
// <Z> is estimated from shots; here it is exact, and two-qubit
// gates are the ones that usually cost the most there. With
// classical bits, <Z> is marginalised over the record.
function specsHtml(job, probabilityText) {
  try {
    const s = circuitSpecs(job);
    const byGate = Object.entries(s.byGate)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([gate, n]) => `${gate} ×${n}`).join(", ");
    const lab = [
      s.clbits ? `${s.clbits} classical bit(s)` : null,
      s.measures ? `${s.measures} measure(s)` : null,
      s.resets ? `${s.resets} reset(s)` : null,
      s.channels ? `${s.channels} channel(s)` : null,
      s.conditioned ? `${s.conditioned} conditioned gate(s)` : null,
      s.noise ? `noise ${Object.entries(s.noise)
        .map(([k, v]) => `${k} ${v}`).join(", ")}` : null,
    ].filter(Boolean).join(" · ");
    let zHtml = "";
    if (probabilityText !== null) {
      const z = expectationZ(probabilityText)
        .map((r) => `q${r.qubit}: ⟨Z⟩ ${r.mean.toFixed(4)} ` +
          `(P(1) ${(r.probOne * 100).toFixed(2)}%, variance ${r.variance.toFixed(4)})`)
        .join("<br>");
      zHtml = `<p>${z}</p>` +
        `<p class="muted">⟨Z⟩ = P(0) − P(1) per qubit, exact from the ` +
        `local probabilities` +
        (s.clbits ? ", summed over the classical record" : "") +
        `. Hardware estimates it from shot counts.</p>`;
    }
    return `<h4>Circuit specs &amp; expectation values</h4>` +
      `<p>${s.gates} gates (${s.singleQubit} single-qubit, ` +
      `${s.twoQubit} two-qubit, ${s.multiQubit} touching 3+ qubits; ` +
      `${s.controlled} controlled) · depth ${s.depth}` +
      (byGate ? ` · ${escapeHtml(byGate)}` : "") + `</p>` +
      (lab ? `<p>${escapeHtml(lab)}</p>` : "") +
      (s.overDensityLimit
        ? `<p class="error">Density-matrix limit: ${s.qubitLimit} ` +
          `qubits for noise / mid-circuit measurement circuits ` +
          `(this has ${s.qubits}); pure circuits run to 16.</p>`
        : s.mixed
          ? `<p class="muted">Mixed state (density matrix, limit ` +
            `${s.qubitLimit} qubits): amplitudes are not defined.</p>`
          : "") +
      zHtml;
  } catch (e) {
    return `<h4>Circuit specs &amp; expectation values</h4>` +
      `<p class="muted">${escapeHtml(e.message)}</p>`;
  }
}

// Pauli expectations <X>/<Y>/<Z> per qubit and <ZZ> per pair,
// exact from amplitudes (lesson 29). Hamiltonians are weighted
// sums of these. A mixed state has no amplitudes to take them
// from here, and the panel says so instead of vanishing.
function pauliHtml(job, json) {
  if (isMixed(job)) {
    return `<h4>Pauli expectations</h4>` +
      `<p class="muted">Not shown: the state is mixed and ` +
      `amplitudes are not defined for noise / mid-circuit ` +
      `measurement circuits. ⟨Z⟩ above is exact from the ` +
      `probabilities.</p>`;
  }
  try {
    const out = run(json, 1, 0, 0);
    if (!out.startsWith("ok\n")) return "";
    const { rows, zz } = pauliTable(
      parseAmplitudes(out.slice(3)), job.input.qubits);
    const lines = rows.map((r) =>
      `q${r.qubit}: <X> ${r.X.toFixed(4)}  <Y> ${r.Y.toFixed(4)}  <Z> ${r.Z.toFixed(4)}`);
    for (const pair of zz) {
      lines.push(`<Z${pair.a}Z${pair.b}> ${pair.value.toFixed(4)}`);
    }
    return `<h4>Pauli expectations</h4><pre>${escapeHtml(lines.join("\n"))}</pre>`;
  } catch {
    return "";
  }
}

// Bloch vector per qubit, drawn in the x-z plane with y labelled.
// Length 1 = pure single-qubit state; shorter = entangled.
// Computed from amplitudes, so a mixed state refuses clearly.
function blochPanel() {
  const panel = $("previewPanel");
  let job, json;
  try {
    json = currentJsonText();
    job = JSON.parse(json);
  } catch (e) {
    panel.innerHTML = `<p class="error">${escapeHtml(e.message)}</p>`;
    return;
  }
  const guard = runGuard(job, true);
  if (guard) {
    panel.innerHTML =
      `<div class="preview-panel"><h3>Bloch vectors</h3>` +
      `<p class="error">error: ${escapeHtml(guard)}</p></div>`;
    return;
  }
  const out = run(json, 1, 0, 0);
  if (!out.startsWith("ok\n")) {
    panel.innerHTML = `<p class="error">${escapeHtml(out)}</p>`;
    return;
  }
  const vectors = blochVectors(parseAmplitudes(out.slice(3)), job.input.qubits);
  const size = 110, c = size / 2, r = 44;
  const drawings = vectors.map((v) => {
    const px = c + v.x * r, py = c - v.z * r;
    return `<figure style="display:inline-block;margin:0.25rem;text-align:center">` +
      `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
      `<circle class="target-ring" cx="${c}" cy="${c}" r="${r}" fill="none"/>` +
      `<line class="wire" x1="${c - r}" y1="${c}" x2="${c + r}" y2="${c}"/>` +
      `<line class="wire" x1="${c}" y1="${c - r}" x2="${c}" y2="${c + r}"/>` +
      `<line class="link" x1="${c}" y1="${c}" x2="${px}" y2="${py}"/>` +
      `<circle class="control-dot" cx="${px}" cy="${py}" r="4"/></svg>` +
      `<figcaption>q${v.qubit} x ${v.x.toFixed(2)} y ${v.y.toFixed(2)} ` +
      `z ${v.z.toFixed(2)} |r| ${v.length.toFixed(2)}</figcaption></figure>`;
  }).join("");
  panel.innerHTML =
    `<div class="preview-panel"><h3>Bloch vectors</h3>` +
    `<p class="muted">x-z plane, y labelled. Length 1 is a pure ` +
    `single-qubit state; shorter means entangled with the rest.</p>` +
    drawings + `</div>`;
}

// OpenQASM 3 is the shared format for IBM Quantum, Amazon Braket,
// Azure Quantum, and IonQ's qasm3 job type. Measure, reset and
// conditions export; native circuits, channels and noise refuse.
function openQasmHtml(job) {
  try {
    return `<h4>OpenQASM 3 (IBM / Braket / Azure / IonQ qasm3)</h4>` +
      `<pre>${escapeHtml(circuitToOpenQasm(job))}</pre>`;
  } catch (e) {
    return `<h4>OpenQASM 3</h4><p class="muted">${escapeHtml(e.message)}</p>`;
  }
}

// Step-through debugger: run the circuit prefix after n gates on
// the same engine, highlight that gate's column in the diagram.
let stepAt = null;   // null = full circuit

function gateCountSafe() {
  try { return gateCount(JSON.parse(currentJsonText())); }
  catch { return 0; }
}

function resetStep() {
  stepAt = null;
  $("stepLabel").textContent = "";
}

function applyStep(n) {
  let job;
  try {
    job = JSON.parse(currentJsonText());
  } catch (e) {
    return showResult(`error: ${e.message}`);
  }
  const total = gateCount(job);
  stepAt = Math.max(0, Math.min(total, n));
  const slider = $("stepSlider");
  slider.max = total;
  slider.value = stepAt;
  const gate = stepAt > 0 ? job.input.circuit[stepAt - 1].gate : null;
  $("stepLabel").textContent =
    `gate ${stepAt} of ${total}` + (gate ? ` — after ${gate}` : " — initial state");
  try {
    const layout = layoutCircuit(job);
    const column = stepAt > 0 ? layout.gates[stepAt - 1].column : -1;
    $("diagram").innerHTML = renderDiagram(layout, column);
  } catch { /* last good diagram stays */ }
  // The prefix keeps clbits/noise, so it can still be mixed (and
  // over the density limit) even before the first measure.
  const prefixJob = prefixCircuit(job, stepAt);
  const amps = $("showAmps").checked;
  const guard = runGuard(prefixJob, amps);
  if (guard) return showResult(`error: ${guard}`);
  showResult(run(JSON.stringify(prefixJob), amps ? 1 : 0, 0, 0),
             amps ? "amps" : "probs");
}

// Variational loop (lesson 27): classical optimizer turns the
// first rotation angle downhill using the parameter-shift rule.
function optimizeCircuit() {
  const panel = $("previewPanel");
  let job;
  try {
    job = JSON.parse(currentJsonText());
  } catch (e) {
    panel.innerHTML = `<p class="error">${escapeHtml(e.message)}</p>`;
    return;
  }
  const guard = runGuard(job);
  if (guard) {
    panel.innerHTML = `<p class="error">error: ${escapeHtml(guard)}</p>`;
    return;
  }
  try {
    const history = optimize(job, (json) => run(json, 0, 0, 0));
    const rows = history.map((h, i) =>
      `${i}: theta ${h.theta.toFixed(4)}  E ${h.energy.toFixed(6)}  ` +
      `dE/dtheta ${h.gradient.toFixed(4)}`).join("\n");
    panel.innerHTML =
      `<div class="preview-panel"><h3>Variational optimize</h3>` +
      `<p class="muted">Energy E = -sum of &lang;Z&rang; per qubit, exact ` +
      `locally; gradient by the parameter-shift rule ` +
      `[E(theta+pi/2) - E(theta-pi/2)] / 2. On hardware each E ` +
      `would be a shot estimate.</p><pre>${escapeHtml(rows)}</pre></div>`;
  } catch (e) {
    panel.innerHTML = `<p class="error">${escapeHtml(e.message)}</p>`;
  }
}

// Circuit transforms: replace the editor contents with the
// transformed circuit, in whichever language mode is active.
function applyTransform(transform) {
  let job;
  try {
    job = transform(JSON.parse(currentJsonText()));
  } catch (e) {
    $("diagramNote").textContent = `Cannot transform: ${e.message}`;
    return;
  }
  const json = JSON.stringify(job, null, 2);
  try {
    $("circuit").value = editorMode === "daitai"
      ? circuitToDaitai(json) : json;
  } catch (e) {
    $("diagramNote").textContent =
      `Transformed circuit cannot be shown in daitai-lang mode: ${e.message}`;
    return;
  }
  resetStep();
  $("previewPanel").innerHTML = "";
  updateDiagram();
}

async function loadCircuit(lesson, file) {
  const json = await (await fetch(`lessons/${lesson.dir}/${file}`)).text();
  let note = "";
  if (editorMode === "daitai") {
    try {
      $("circuit").value = circuitToDaitai(json);
    } catch (e) {
      // A lesson daitai-lang mode cannot express (noise /
      // mid-circuit measurement): show the JSON and say why,
      // rather than leaving the previous circuit in the editor.
      editorMode = "traditional";
      $("circuit").value = json;
      $("circuitLabel").textContent = "Circuit (IonQ-style JSON)";
      syncModeCheckboxes();
      note = `Shown as JSON: ${e.message}`;
    }
  } else {
    $("circuit").value = json;
  }
  resetStep();
  updateDiagram();
  if (note) $("diagramNote").textContent = note;
  for (const b of $("circuits").children) {
    b.classList.toggle("on", b.dataset.file === file);
    if (b.dataset.file === file)
      b.scrollIntoView({ block: "nearest" });
  }
  $("result").innerHTML = "";
  $("previewPanel").innerHTML = "";
}

async function openLesson(lesson) {
  current = lesson;
  for (const a of $("lessons").children) {
    a.classList.toggle("on", a.dataset.dir === lesson.dir);
    if (a.dataset.dir === lesson.dir)
      a.scrollIntoView({ block: "nearest" });
  }
  const md = await (await fetch(`lessons/${lesson.dir}/lesson.md`)).text();
  $("lesson").innerHTML = renderMarkdown(md);
  $("circuits").innerHTML = lesson.circuits.map((f) =>
    `<button class="chip" data-file="${escapeHtml(f)}">${escapeHtml(f.replace(/\.json$/, ""))}</button>`).join("");
  for (const b of $("circuits").children) b.onclick = () => loadCircuit(lesson, b.dataset.file);
  if (lesson.circuits.length) await loadCircuit(lesson, lesson.circuits[0]);
  history.replaceState(null, "", `#${lesson.dir}`);
}

async function main() {
  const qsim = await createQsim();
  run = qsim.cwrap("qsim_run", "string", ["string", "number", "number", "number"]);
  lessons = await (await fetch("lessons/index.json")).json();
  $("lessons").innerHTML = lessons.map((l) =>
    `<a href="#${escapeHtml(l.dir)}" data-dir="${escapeHtml(l.dir)}">${escapeHtml(l.title)}</a>`).join("");
  for (const a of $("lessons").children)
    a.onclick = (e) => { e.preventDefault(); openLesson(lessons.find((l) => l.dir === a.dataset.dir)); };
  $("run").onclick = () => runCircuit($("showAmps").checked ? "amps" : "probs");
  $("sample").onclick = () => runCircuit("shots");
  $("perQubit").onclick = () => runCircuit("qubits");
  $("preview").onclick = previewPayload;
  $("optimize").onclick = optimizeCircuit;
  $("adjoint").onclick = () => applyTransform(adjointCircuit);
  $("addControl").onclick = () => applyTransform(controlledCircuit);
  $("simplify").onclick = () => applyTransform(simplifyCircuit);
  $("bloch").onclick = blochPanel;
  $("stepPrev").onclick = () => applyStep((stepAt ?? gateCountSafe()) - 1);
  $("stepNext").onclick = () => applyStep((stepAt ?? 0) + 1);
  $("stepSlider").addEventListener("input", (e) => applyStep(Number(e.target.value)));
  $("circuit").addEventListener("input", () => {
    resetStep();
    $("previewPanel").innerHTML = "";
    updateDiagram();
  });
  // Check one, uncheck the other; one language is always active.
  $("modeTraditional").onchange = () =>
    setEditorMode($("modeTraditional").checked ? "traditional" : editorMode);
  $("modeDaitai").onchange = () =>
    setEditorMode($("modeDaitai").checked ? "daitai" : editorMode);
  syncModeCheckboxes();
  $("circuit").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $("run").click(); }
  });
  const start = lessons.find((l) => `#${l.dir}` === location.hash) || lessons[0];
  if (start) await openLesson(start);
  // ?run (or ?run=amps / ?run=shots) presses Run after loading - handy for links and testing.
  const auto = new URLSearchParams(location.search).get("run");
  if (auto !== null) runCircuit(auto === "shots" ? "shots" : auto === "qubits" ? "qubits" : auto === "amps" ? ($("showAmps").checked = true, "amps") : "probs");
}

main().catch((e) => { $("lesson").innerHTML = `<p class="error">Could not start: ${escapeHtml(String(e))}</p>`; });
