// daitai.mjs - a provisional subset of daitai-lang (daitai.org),
// not the official implementation.
//
// The syntax follows the published specification: the bra-ket
// primitives page (https://daitai.org/docs/algebra/bra-ket) and the
// v1.5 qubits-and-gates addendum in the spec repository
// (https://github.com/joacoster/daitai-lang-spec, MIT licence).
// Constructs the specification does not cover (native gates,
// general controlled gates, job metadata) are small lab extensions,
// marked as such in the README.
//
//   -- daitai-lang (provisional subset) — lowers to IonQ JSON
//   -- name: Bell state
//   -- shots: 1000
//   type Register = Tensor<Qubit, Qubit>
//   fn circuit() -> Register {
//     let q0 = |0>
//     let q1 = |0>
//     let q0 = H(q0)
//     let r = CNOT(q0 ⊗ q1)
//     r
//   }
//   let step : Register × Measure -> Distribution<Bit × Bit> = observe
//
// Qubit 0 is the least significant / rightmost bit, as in the JSON.
// Conversion must never change a circuit: anything that cannot be
// expressed exactly in the other representation is refused with a
// clear error, never silently dropped or altered.
//
// The lab extensions for noise and mid-circuit measurement
// (clbits, measure, reset, channels, classical conditions, noise)
// are refused in both directions: the specification subset here
// has only the final `observe` step, no classical register, no
// mid-circuit measurement or condition, and no noise. Inventing
// syntax for them would put words in the specification's mouth;
// dropping them would change the circuit. ("clbits": 0 is the
// default and converts, since it says nothing.)

const QIS_SINGLE = new Set(["x", "y", "z", "h", "s", "t"]);
const QIS_ROTATION = new Set(["rx", "ry", "rz"]);
const NATIVE_SINGLE = new Set(["gpi", "gpi2"]);
const LAB_GATES = new Set(["measure", "reset", "bit_flip",
                           "phase_flip", "depolarize"]);

function fail(message) {
  throw new Error(`daitai-lang (provisional subset): ${message}`);
}

function failLab(what) {
  fail(`${what} cannot be expressed in daitai-lang mode — the ` +
       "provisional subset has only the final observe step, no " +
       "classical bits, mid-circuit measurement, conditions or " +
       "noise — refusing to convert rather than change the circuit");
}

function number(value, what) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(`${what} must be a finite number, got ${value}`);
  }
  return String(value);
}

function checkKeys(object, allowed, what) {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) {
      fail(`${what} has field "${key}", which daitai-lang mode cannot ` +
           "express exactly — refusing to convert rather than drop it");
    }
  }
}

function checkQubit(value, qubits, what) {
  if (!Number.isInteger(value) || value < 0 || value >= qubits) {
    fail(`${what} qubit ${value} out of range for ${qubits} qubits`);
  }
  return value;
}

function jsonControls(op, qubits) {
  const hasControl = op.control !== undefined;
  const hasControls = op.controls !== undefined;
  if (hasControl && hasControls) {
    fail(`gate '${op.gate}' has both "control" and "controls"`);
  }
  if (hasControls) {
    if (!Array.isArray(op.controls) || op.controls.length < 2) {
      fail(`gate '${op.gate}' "controls" must list at least two qubits ` +
           '(use "control" for one) — refusing to convert');
    }
    const controls = op.controls.map((q) => checkQubit(q, qubits, "control"));
    if (new Set(controls).size !== controls.length) {
      fail(`gate '${op.gate}' repeats a control qubit`);
    }
    return controls;
  }
  return hasControl ? [checkQubit(op.control, qubits, "control")] : [];
}

function gateToDaitai(op, qubits, gateset) {
  if (!op || typeof op.gate !== "string") fail("every gate needs a \"gate\" name");
  const gate = op.gate;
  const q = (i) => `q${i}`;

  if (LAB_GATES.has(gate)) {
    failLab(`gate '${gate}' (a lab extension)`);
  }
  if (op.condition !== undefined) {
    failLab(`the classical "condition" on gate '${gate}' ` +
            "(a lab extension)");
  }
  if (op.clbit !== undefined || op.p !== undefined) {
    failLab(`the "clbit"/"p" field on gate '${gate}' ` +
            "(a lab extension)");
  }

  if (gate === "cnot") {
    if (gateset !== "qis") fail("gate 'cnot' is not a native gate");
    if (op.controls !== undefined) {
      fail("gate 'cnot' requires exactly one \"control\" qubit — " +
           "refusing to convert rather than drop a control");
    }
    checkKeys(op, ["gate", "target", "control"], "gate 'cnot'");
    if (op.control === undefined) {
      fail("gate 'cnot' requires exactly one \"control\" qubit — " +
           "refusing to convert");
    }
    const control = checkQubit(op.control, qubits, "control");
    const target = checkQubit(op.target, qubits, "target");
    if (control === target) fail("gate 'cnot' control and target are the same qubit");
    return `let r = CNOT(${q(control)} ⊗ ${q(target)})`;
  }
  if (gate === "swap") {
    if (gateset !== "qis") fail("gate 'swap' is not a native gate");
    checkKeys(op, ["gate", "targets"], "gate 'swap'");
    if (!Array.isArray(op.targets) || op.targets.length !== 2) {
      fail("gate 'swap' requires \"targets\" with exactly two qubits");
    }
    const [a, b] = op.targets.map((t) => checkQubit(t, qubits, "swap"));
    if (a === b) fail("gate 'swap' targets are the same qubit");
    return `let r = SWAP(${q(a)} ⊗ ${q(b)})`;
  }
  if (QIS_SINGLE.has(gate) || QIS_ROTATION.has(gate)) {
    if (gateset !== "qis") {
      fail(`gate '${gate}' is not a native gate — gatesets cannot be mixed`);
    }
    const rotation = QIS_ROTATION.has(gate);
    checkKeys(op, rotation
      ? ["gate", "target", "control", "controls", "rotation"]
      : ["gate", "target", "control", "controls"], `gate '${gate}'`);
    const target = checkQubit(op.target, qubits, "target");
    const controls = jsonControls(op, qubits);
    if (controls.includes(target)) {
      fail(`gate '${gate}' target is also a control`);
    }
    const name = gate.toUpperCase();
    const applied = rotation
      ? `${name}(${number(op.rotation, "rotation")})(${q(target)})`
      : `${name}(${q(target)})`;
    if (!controls.length) return `let ${q(target)} = ${applied}`;
    if (gate === "z" && controls.length === 1) {
      return `let r = CZ(${q(controls[0])} ⊗ ${q(target)})`;
    }
    if (gate === "x" && controls.length === 2) {
      return `let r = Toffoli(${q(controls[0])} ⊗ ${q(controls[1])} ⊗ ${q(target)})`;
    }
    const by = controls.length === 1
      ? q(controls[0])
      : `(${controls.map(q).join(" ⊗ ")})`;
    return `let ${q(target)} = ${applied} controlled by ${by}`;
  }
  if (NATIVE_SINGLE.has(gate)) {
    if (gateset !== "native") {
      fail(`gate '${gate}' is a native gate and requires "gateset": "native"`);
    }
    checkKeys(op, ["gate", "target", "phase"], `gate '${gate}'`);
    const target = checkQubit(op.target, qubits, "target");
    const phase = op.phase;
    if (typeof phase !== "number" || !(phase >= -1 && phase <= 1)) {
      fail(`gate '${gate}' phase must be between -1 and 1 turns`);
    }
    return `let ${q(target)} = ${gate.toUpperCase()}(${number(phase, "phase")})(${q(target)})`;
  }
  if (gate === "ms") {
    if (gateset !== "native") {
      fail("gate 'ms' is a native gate and requires \"gateset\": \"native\"");
    }
    checkKeys(op, ["gate", "targets", "phases", "angle"], "gate 'ms'");
    if (!Array.isArray(op.targets) || op.targets.length !== 2) {
      fail("gate 'ms' requires \"targets\" with exactly two qubits");
    }
    const [a, b] = op.targets.map((t) => checkQubit(t, qubits, "ms"));
    if (a === b) fail("gate 'ms' targets are the same qubit");
    if (!Array.isArray(op.phases) || op.phases.length !== 2 ||
        op.phases.some((p) => typeof p !== "number" || !(p >= -1 && p <= 1))) {
      fail("gate 'ms' phases must list exactly two phases, -1 to 1 turns");
    }
    let params = `phases=[${op.phases.map((p) => number(p, "phases")).join(", ")}]`;
    if (op.angle !== undefined) {
      if (typeof op.angle !== "number" || !(op.angle >= 0 && op.angle <= 0.25)) {
        fail("gate 'ms' angle must be between 0 and 0.25 turns");
      }
      params += `, angle=${number(op.angle, "angle")}`;
    }
    return `let r = MS(${params})(${q(a)} ⊗ ${q(b)})`;
  }
  fail(`unsupported gate '${gate}' — refusing to convert`);
}

// IonQ-style job (object or JSON text) -> daitai-lang source.
// Refuses anything it cannot express exactly.
export function circuitToDaitai(job) {
  const parsed = typeof job === "string" ? JSON.parse(job) : job;
  if (!parsed || typeof parsed !== "object") fail("circuit JSON must be an object");
  checkKeys(parsed, ["type", "name", "shots", "backend", "input"], "the job");
  if (parsed.type !== "ionq.circuit.v1") {
    fail(`job "type" must be "ionq.circuit.v1", got ${JSON.stringify(parsed.type)}`);
  }
  if (parsed.backend !== "simulator") {
    fail(`backend ${JSON.stringify(parsed.backend)} cannot be expressed ` +
         "in daitai-lang mode — refusing to convert");
  }
  if (parsed.name !== undefined &&
      (typeof parsed.name !== "string" || /[\r\n]/.test(parsed.name))) {
    fail("job \"name\" must be a single line of text");
  }
  if (parsed.shots !== undefined &&
      (!Number.isInteger(parsed.shots) || parsed.shots < 1)) {
    fail("job \"shots\" must be a positive integer");
  }
  const input = parsed.input;
  if (!input || typeof input !== "object") fail("circuit JSON needs an \"input\" object");
  if (input.clbits !== undefined && input.clbits !== 0) {
    failLab(`"clbits": ${JSON.stringify(input.clbits)} ` +
            "(classical bits, a lab extension)");
  }
  if (input.noise !== undefined) {
    const model = input.noise && typeof input.noise === "object"
      ? input.noise.model : undefined;
    if (model !== undefined) {
      fail(`named IonQ noise model ${JSON.stringify(model)} is not ` +
           "emulated, and noise cannot be expressed in daitai-lang " +
           "mode — refusing to convert");
    }
    failLab('"noise" (a lab extension)');
  }
  checkKeys(input, ["qubits", "gateset", "circuit", "clbits"], "input");
  const qubits = input.qubits;
  if (!Number.isInteger(qubits) || qubits < 1 || qubits > 16) {
    fail(`"qubits" must be an integer from 1 to 16, got ${qubits}`);
  }
  const gateset = input.gateset === undefined ? "qis" : input.gateset;
  if (gateset !== "qis" && gateset !== "native") {
    fail(`unsupported gateset ${JSON.stringify(input.gateset)}`);
  }
  if (!Array.isArray(input.circuit)) fail("\"circuit\" must be a list of gates");
  if (gateset === "native" && input.circuit.length === 0) {
    fail("an empty native circuit cannot be expressed in daitai-lang " +
         "mode (the gateset would be lost) — refusing to convert");
  }

  const tensor = qubits === 1 ? "Qubit"
    : `Tensor<${new Array(qubits).fill("Qubit").join(", ")}>`;
  const bits = qubits === 1 ? "Bit"
    : new Array(qubits).fill("Bit").join(" × ");
  const lines = [
    "-- daitai-lang (provisional subset) — lowers to IonQ JSON",
  ];
  if (parsed.name !== undefined) lines.push(`-- name: ${parsed.name}`);
  if (parsed.shots !== undefined) lines.push(`-- shots: ${parsed.shots}`);
  lines.push(
    `type Register = ${tensor}`,
    "fn circuit() -> Register {",
  );
  for (let i = 0; i < qubits; i++) lines.push(`  let q${i} = |0>`);
  for (const op of input.circuit) {
    lines.push(`  ${gateToDaitai(op, qubits, gateset)}`);
  }
  lines.push(
    "  r",
    "}",
    `let step : Register × Measure -> Distribution<${bits}> = observe`,
    "",
  );
  return lines.join("\n");
}

function parseNumber(text, what) {
  const value = Number(text);
  if (text.trim() === "" || !Number.isFinite(value)) {
    fail(`${what} must be a finite number, got '${text}'`);
  }
  return value;
}

function splitArgs(text) {
  const args = [];
  let depth = 0, current = "";
  for (const ch of text) {
    if (ch === "[" || ch === "(") depth++;
    if (ch === "]" || ch === ")") depth--;
    if (ch === "," && depth === 0) {
      args.push(current.trim()); current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) args.push(current.trim());
  return args.filter(Boolean);
}

// "q0 ⊗ q1 ⊗ q2" -> [0, 1, 2]; operands are declared qubits or
// names bound to a qubit by an earlier gate (let h = H(q0)).
// The v1.5 addendum's own example writes CNOT(q0, q1), so a comma
// is accepted as well as ⊗.
function parseTensor(text, env) {
  return text.split(/⊗|,/).map((part) => {
    const name = part.trim();
    if (!env.has(name)) {
      fail(`expected declared qubits joined by ⊗ or commas, got '${text.trim()}'`);
    }
    return env.get(name);
  });
}

function parseGateStatement(expr, env) {
  // Lab-extension forms someone might reasonably try to write:
  // refuse them by name, not with a generic parse error.
  if (/\b(measure|reset|bit_?flip|phase_?flip|depolarize|depolarizing|clbits?|condition|noise)\b/i
        .test(expr) ||
      /\b(DEP|BF|PF)\s*\(/.test(expr) ||
      /\bif\b/.test(expr) || /\bc\d+\s*==/.test(expr)) {
    failLab(`'${expr}'`);
  }
  let m;
  const controlled = expr.match(/^(.*?)\s+controlled by\s+(.+)$/);
  const core = controlled ? controlled[1] : expr;
  let controls = [];
  if (controlled) {
    const by = controlled[2].trim().replace(/^\((.*)\)$/, "$1");
    controls = parseTensor(by, env);
  }
  const withControls = (op) => {
    if (controls.length === 1) op.control = controls[0];
    else if (controls.length > 1) op.controls = controls;
    if (controls.includes(op.target)) {
      fail(`gate '${op.gate}' target is also a control`);
    }
    return op;
  };
  const noControls = (name) => {
    if (controls.length) fail(`${name} cannot take "controlled by" in this subset`);
  };

  if ((m = core.match(/^(CNOT|CZ|SWAP)\((.+)\)$/))) {
    noControls(m[1]);
    const [a, b, ...rest] = parseTensor(m[2], env);
    if (rest.length || b === undefined) fail(`${m[1]} takes two qubits joined by ⊗`);
    if (a === b) fail(`${m[1]} qubits are the same`);
    if (m[1] === "CNOT") return { gate: "cnot", target: b, control: a };
    if (m[1] === "CZ") return { gate: "z", target: b, control: a };
    return { gate: "swap", targets: [a, b] };
  }
  if ((m = core.match(/^Toffoli\((.+)\)$/))) {
    noControls("Toffoli");
    const parts = parseTensor(m[1], env);
    if (parts.length !== 3) fail("Toffoli takes three qubits joined by ⊗");
    if (new Set(parts).size !== 3) fail("Toffoli qubits must be distinct");
    return { gate: "x", target: parts[2], controls: [parts[0], parts[1]] };
  }
  if ((m = core.match(/^(RX|RY|RZ)\(([^()]*)\)\(([A-Za-z_]\w*)\)$/))) {
    const [target] = parseTensor(m[3], env);
    return withControls({ gate: m[1].toLowerCase(), target,
                          rotation: parseNumber(m[2], "rotation") });
  }
  if ((m = core.match(/^(GPI2|GPI)\(([^()]*)\)\(([A-Za-z_]\w*)\)$/))) {
    noControls(m[1]);
    const [target] = parseTensor(m[3], env);
    const phase = parseNumber(m[2], "phase");
    if (!(phase >= -1 && phase <= 1)) {
      fail(`${m[1]} phase must be between -1 and 1 turns`);
    }
    return { gate: m[1].toLowerCase(), target, phase };
  }
  if ((m = core.match(/^MS\((.*)\)\((.+)\)$/))) {
    noControls("MS");
    const targets = parseTensor(m[2], env);
    if (targets.length !== 2 || targets[0] === targets[1]) {
      fail("MS takes two distinct qubits joined by ⊗");
    }
    let phases = null, angle;
    for (const arg of splitArgs(m[1])) {
      let a;
      if ((a = arg.match(/^phases=\[(.*)\]$/))) {
        phases = splitArgs(a[1]).map((p) => parseNumber(p, "phases"));
      } else if ((a = arg.match(/^angle=(.+)$/))) {
        angle = parseNumber(a[1], "angle");
      } else {
        fail(`MS parameter '${arg}' is not in this subset ` +
             "(expected phases=[p0, p1] and optional angle=t)");
      }
    }
    if (!phases || phases.length !== 2 ||
        phases.some((p) => !(p >= -1 && p <= 1))) {
      fail("MS phases must list exactly two phases, -1 to 1 turns");
    }
    const op = { gate: "ms", targets, phases };
    if (angle !== undefined) {
      if (!(angle >= 0 && angle <= 0.25)) {
        fail("MS angle must be between 0 and 0.25 turns");
      }
      op.angle = angle;
    }
    return op;
  }
  if ((m = core.match(/^([XYZHST])\(([A-Za-z_]\w*)\)$/))) {
    const [target] = parseTensor(m[2], env);
    return withControls({ gate: m[1].toLowerCase(), target });
  }
  fail(`cannot parse gate '${expr}' — expected forms like H(q0), ` +
       "CNOT(q0 ⊗ q1), RY(1)(q0), MS(phases=[0, 0])(q0 ⊗ q1)");
}

// daitai-lang source -> IonQ-style job object.
export function daitaiToCircuit(source) {
  if (typeof source !== "string") fail("source must be text");
  let qubits = null;
  let name, shots;
  const declared = new Set();
  const env = new Map();       // name -> qubit index
  const initial = new Map();
  const gates = [];
  let sawObserve = false;

  for (const rawLine of source.split("\n")) {
    let line = rawLine.trim();
    let m;
    if ((m = line.match(/^(?:--|#)\s*name:\s*(.*)$/))) { name = m[1]; continue; }
    if ((m = line.match(/^(?:--|#)\s*shots:\s*(\d+)$/))) {
      shots = Number(m[1]);
      if (shots < 1) fail("shots must be a positive integer");
      continue;
    }
    line = line.replace(/\s+(?:--|#).*$/, "").replace(/^(?:--|#).*$/, "").trim();
    if (!line) continue;
    // Lab-extension attempts outside a gate statement (a classical
    // register, a noise declaration, a bare measure/reset/if):
    // refuse by name. The observe step is the one measurement
    // this subset has, and it is exempt.
    if (!/=\s*observe$/.test(line) &&
        (/\b(measure|reset|bit_?flip|phase_?flip|depolarize|depolarizing|clbits?|condition|noise|classical)\b/i
           .test(line) ||
         /\bif\b/.test(line) || /\bc\d+\s*==/.test(line) ||
         /^(?:let|val)\s+c\d+\b/.test(line))) {
      failLab(`'${line}'`);
    }

    if ((m = line.match(/^type\s+Register\s*=\s*(.+)$/))) {
      const tensor = m[1].trim();
      if (/\bBit\b/.test(tensor)) {
        failLab(`a register type with classical bits ('${tensor}')`);
      }
      qubits = tensor === "Qubit" ? 1 : (tensor.match(/Qubit/g) || []).length;
      if (!qubits || qubits > 16 ||
          (tensor !== "Qubit" &&
           !/^Tensor<(Qubit,\s*)*Qubit>$/.test(tensor))) {
        fail(`register type must look like Tensor<Qubit, Qubit>, got '${tensor}'`);
      }
    } else if (/^fn\s+[A-Za-z_]\w*\(\)\s*->\s*Register\s*\{$/.test(line) ||
               line === "}" || line === "r") {
      // circuit body brackets / return value
    } else if ((m = line.match(
        /^(?:let|val)\s+(q\d+)(?:\s*:\s*Qubit)?\s*=\s*\|([01])(?:>|⟩)$/))) {
      const index = Number(m[1].slice(1));
      if (qubits === null) fail("register type must come before qubit declarations");
      if (index >= qubits) {
        fail(`qubit ${m[1]} out of range for a ${qubits}-qubit register`);
      }
      if (declared.has(m[1])) fail(`qubit ${m[1]} is declared twice`);
      declared.add(m[1]);
      env.set(m[1], index);
      initial.set(index, Number(m[2]));
    } else if ((m = line.match(/^(?:let|val)\s+([A-Za-z_]\w*)\s*=\s*(.+)$/))) {
      if (qubits === null) fail("register type must come before gates");
      if (m[2].trim().startsWith("|")) {
        fail(`initial state must look like |0> or |1> (one qubit per ` +
             `line), got '${line}'`);
      }
      const op = parseGateStatement(m[2].trim(), env);
      gates.push(op);
      if (op.target !== undefined) env.set(m[1], op.target);
    } else if (/^(?:let|val)\s+step\s*:.*=\s*observe$/.test(line)) {
      sawObserve = true;
    } else if (/^(?:let|val)\s+q\d+.*=\s*\|/.test(line)) {
      fail(`initial state must look like |0> or |1> (one qubit per line), ` +
           `got '${line}'`);
    } else {
      fail(`cannot parse line '${line}'`);
    }
  }
  if (qubits === null) fail("missing 'type Register = ...' line");
  if (declared.size !== qubits) {
    fail(`register has ${qubits} qubits but ${declared.size} declared ` +
         "with |0> or |1>");
  }
  if (!sawObserve) fail("missing observe step");

  const native = gates.some((op) => NATIVE_SINGLE.has(op.gate) || op.gate === "ms");
  const qis = gates.some((op) => !(NATIVE_SINGLE.has(op.gate) || op.gate === "ms"));
  if (native && qis) fail("native and QIS gates cannot be mixed in one circuit");

  const circuit = [];
  for (const [index, bit] of [...initial.entries()].sort((a, b) => a[0] - b[0])) {
    if (bit === 1) {
      if (native) {
        fail("a |1> initial state in a native circuit is not in this " +
             "subset (use GPI(0) on |0>)");
      }
      circuit.push({ gate: "x", target: index });
    }
  }
  circuit.push(...gates);
  const job = { type: "ionq.circuit.v1" };
  if (name !== undefined) job.name = name;
  if (shots !== undefined) job.shots = shots;
  job.backend = "simulator";
  job.input = { qubits, gateset: native ? "native" : "qis", circuit };
  return job;
}

export function daitaiToJsonText(source) {
  return JSON.stringify(daitaiToCircuit(source), null, 2) + "\n";
}
