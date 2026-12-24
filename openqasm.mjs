// openqasm.mjs - emit OpenQASM 3 from a QIS circuit.
//
// OpenQASM 3 is the shared input format across IBM Quantum,
// Amazon Braket, Azure Quantum, and IonQ (ionq.qasm3.v1). One
// emitter, checked locally, previews all of them. Controlled
// gates use the ctrl modifier (ctrl @ rz(θ) q[c], q[t];
// ctrl(2) @ x ... for two controls), which IonQ's OpenQASM subset
// explicitly prefers over ccx/crz names.
//
// Lab extensions that OpenQASM 3 does have export exactly:
// mid-circuit measure into the classical register c
// (c[i] = measure q[j];), reset (reset q[j];), and a classical
// condition on any gate (if (c[i] == true) x q[j]; - a bit
// compares against a bool in OpenQASM 3, and qiskit_qasm3_import
// rejects `c[i] == 1`). The final readout goes to its own
// register `final` when c is the circuit's classical register,
// so the record and the final qubits stay separate, as in the
// engine's "<record> <qubits> <prob>" lines. Channels and noise
// have no OpenQASM form and are refused with a reason, never
// dropped or approximated. Native gates (gpi/gpi2/ms) likewise
// have no OpenQASM form here and are refused, never decomposed
// silently. Qubit 0 is q[0] and clbit 0 is c[0], the least
// significant / rightmost bits, as everywhere else in the lab.

const SINGLE = new Set(["x", "y", "z", "h", "s", "t"]);
const ROTATION = new Set(["rx", "ry", "rz"]);
const NATIVE = new Set(["gpi", "gpi2", "ms"]);
const CHANNELS = new Set(["bit_flip", "phase_flip", "depolarize"]);

function fail(message) {
  throw new Error(`OpenQASM 3 emitter: ${message}`);
}

function conditionPrefix(op, clbits) {
  if (op.condition === undefined) return "";
  const condition = op.condition;
  if (!condition || typeof condition !== "object" ||
      Object.keys(condition).sort().join(",") !== "clbit,value" ||
      !Number.isInteger(condition.clbit) ||
      condition.clbit < 0 || condition.clbit >= clbits ||
      (condition.value !== 0 && condition.value !== 1)) {
    fail(`gate '${op.gate}' "condition" must name a declared clbit ` +
         `(0..${clbits - 1}) and a value of 0 or 1`);
  }
  return `if (c[${condition.clbit}] == ${condition.value === 1}) `;
}

function gateLine(op, qubits, clbits) {
  if (!op || typeof op.gate !== "string") fail("every gate needs a \"gate\" name");
  const gate = op.gate;
  if (NATIVE.has(gate)) {
    fail(`native gate '${gate}' has no OpenQASM 3 form in this lab — ` +
         "refusing to decompose it silently (use the IonQ JSON preview)");
  }
  if (CHANNELS.has(gate)) {
    fail(`channel gate '${gate}' cannot be expressed in OpenQASM 3 — ` +
         "noise channels are a lab extension; refusing to drop it");
  }
  const prefix = conditionPrefix(op, clbits);
  const inRange = (q) => Number.isInteger(q) && q >= 0 && q < qubits;
  const controls = op.controls !== undefined ? op.controls
    : op.control !== undefined ? [op.control] : [];
  if (!Array.isArray(controls) || !controls.every(inRange)) {
    fail(`gate '${gate}' controls out of range`);
  }
  const ctrl = controls.length === 0 ? ""
    : controls.length === 1 ? "ctrl @ "
    : `ctrl(${controls.length}) @ `;
  const controlArgs = controls.map((c) => `q[${c}]`);

  if (gate === "measure" || gate === "reset") {
    if (controls.length || op.targets !== undefined ||
        op.rotation !== undefined || op.phase !== undefined ||
        op.phases !== undefined || op.angle !== undefined ||
        op.p !== undefined) {
      fail(`gate '${gate}' takes only "target"` +
           (gate === "measure" ? ' and "clbit"' : "") +
           ' (plus an optional "condition")');
    }
    if (!inRange(op.target)) fail(`gate '${gate}' target out of range`);
    if (gate === "reset") {
      if (op.clbit !== undefined) {
        fail("gate 'reset' does not take a \"clbit\" field");
      }
      return `${prefix}reset q[${op.target}];`;
    }
    if (!Number.isInteger(op.clbit) || op.clbit < 0 ||
        op.clbit >= clbits) {
      fail(`gate 'measure' clbit ${op.clbit} out of range for ` +
           `${clbits} declared clbit(s)`);
    }
    return `${prefix}c[${op.clbit}] = measure q[${op.target}];`;
  }
  if (op.clbit !== undefined || op.p !== undefined) {
    fail(`gate '${gate}' does not take "clbit"/"p" fields`);
  }
  if (gate === "cnot") {
    if (controls.length !== 1 || !inRange(op.target)) {
      fail("cnot requires exactly one control and an in-range target");
    }
    return `${prefix}cx q[${controls[0]}], q[${op.target}];`;
  }
  if (gate === "swap") {
    if (controls.length) fail("controlled swap is not supported");
    if (!Array.isArray(op.targets) || op.targets.length !== 2 ||
        !op.targets.every(inRange)) {
      fail("swap requires two in-range targets");
    }
    return `${prefix}swap q[${op.targets[0]}], q[${op.targets[1]}];`;
  }
  if (SINGLE.has(gate) || ROTATION.has(gate)) {
    if (!inRange(op.target)) fail(`gate '${gate}' target out of range`);
    if (controls.includes(op.target)) {
      fail(`gate '${gate}' target is also a control`);
    }
    const applied = ROTATION.has(gate)
      ? (typeof op.rotation === "number" && Number.isFinite(op.rotation)
          ? `${gate}(${op.rotation})`
          : fail(`gate '${gate}' requires a finite rotation`))
      : gate;
    return `${prefix}${ctrl}${applied} ${[...controlArgs, `q[${op.target}]`].join(", ")};`;
  }
  fail(`unsupported gate '${gate}'`);
}

// IonQ-style job (object or JSON text) -> OpenQASM 3 source.
export function circuitToOpenQasm(job) {
  const parsed = typeof job === "string" ? JSON.parse(job) : job;
  const input = parsed && parsed.input;
  if (!input || !Number.isInteger(input.qubits) ||
      input.qubits < 1 || input.qubits > 16 ||
      !Array.isArray(input.circuit)) {
    fail("circuit JSON needs input.qubits (1..16) and input.circuit");
  }
  if (input.gateset === "native") {
    fail("native-gateset circuits have no OpenQASM 3 form in this lab — " +
         "use the IonQ JSON preview");
  }
  const clbits = input.clbits === undefined ? 0 : input.clbits;
  if (!Number.isInteger(clbits) || clbits < 0 || clbits > 8) {
    fail(`"clbits" must be an integer from 0 to 8, got ${input.clbits}`);
  }
  if (input.noise !== undefined) {
    const model = input.noise && typeof input.noise === "object"
      ? input.noise.model : undefined;
    fail(model !== undefined
      ? `named IonQ noise model ${JSON.stringify(model)} is not ` +
        "emulated, and noise cannot be expressed in OpenQASM 3"
      : "noise cannot be expressed in OpenQASM 3 — the lab-extension " +
        "\"noise\" model would be lost; refusing to drop it");
  }
  const lines = [
    "OPENQASM 3.0;",
    'include "stdgates.inc";',
  ];
  if (parsed.name) lines.push(`// ${String(parsed.name).replace(/[\r\n]/g, " ")}`);
  lines.push(`qubit[${input.qubits}] q;`);
  if (clbits > 0) {
    // c is the circuit's own classical register; the final readout
    // gets its own register so record and qubits stay separate.
    lines.push(`bit[${clbits}] c;`, `bit[${input.qubits}] final;`);
  } else {
    lines.push(`bit[${input.qubits}] c;`);
  }
  lines.push(
    ...input.circuit.map((op) => gateLine(op, input.qubits, clbits)),
    clbits > 0 ? "final = measure q;" : "c = measure q;",
    "",
  );
  return lines.join("\n");
}
