// diagram.mjs - pure circuit-diagram layout: circuit JSON in, placed
// gates out. No DOM here, so Node can test it (test_diagram.mjs) and
// the page only has to draw SVG from the result.
//
// layoutCircuit(job) -> { qubits, clbits, columnCount, gates,
//                         classicalRows, classicalConnections,
//                         mixed, noise, qubitLimit, overDensityLimit }
//   gates: [{ column, kind, qubits, label, gate, controls, target,
//             targets, clbit, condition, p, classicalConnections }]
//   kind: "single" | "controlled" | "swap" | "ms" |
//         "measure" | "reset" | "channel"
//   qubits: every qubit the gate touches (for column packing)
//   clbit: the classical bit a measure writes, else null
//   condition: null, or { clbit, value } for a classically
//              conditioned gate (any gate may carry one)
//   p: the probability of a channel gate, else null
//   classicalRows: [{ clbit, row, label }] - one row per classical
//     bit, drawn below the qubit rows (row counts qubit rows first,
//     so c0 is row `qubits`). Qubit 0 is the top wire when drawn.
//   classicalConnections: [{ type, gateIndex, column, clbit, row,
//     value }] - the double lines: type "measure" runs from the
//     meter to its classical row, type "condition" from the
//     classical row to the conditioned gate (value is the bit value
//     that lets the gate fire). Each gate also carries its own
//     connections in gate.classicalConnections.
// Columns pack left: a gate takes the earliest column after the last
// gate on any qubit it touches, so independent gates share a column.
// Classical bits pack too: a conditioned gate is placed after the
// measure that last wrote its bit, and a measure after every earlier
// reader or writer of its bit, so the double lines never imply the
// wrong order. Readers of the same bit may share a column.
//
// Lab extensions (clbits, measure, reset, channels, conditions,
// noise) are not IonQ; they are laid out here because the local
// density-matrix engine runs them. `mixed` says the circuit needs
// that path, whose limit is 10 qubits against 16 for pure circuits;
// layout itself still draws up to 16 so the page can show the
// circuit and name the limit instead of refusing to draw.

const SINGLE = new Set(["x", "y", "z", "h", "s", "t", "rx", "ry", "rz",
                        "gpi", "gpi2"]);
const ROTATIONS = new Set(["rx", "ry", "rz"]);
const CHANNELS = new Map([["bit_flip", "BF"], ["phase_flip", "PF"],
                          ["depolarize", "DEP"]]);
const NOISE_FIELDS = new Set(["depolarizing_1q", "depolarizing_2q",
                              "readout_error"]);
export const PURE_QUBIT_LIMIT = 16;
export const DENSITY_QUBIT_LIMIT = 10;

// Radians -> "π/2", "3π/4", "-π", ... when within 1e-9 of a simple
// fraction of π, else two decimals ("1.00").
export function angleLabel(radians) {
  if (typeof radians !== "number" || !Number.isFinite(radians)) {
    throw new Error("angle must be a finite number");
  }
  const ratio = radians / Math.PI;
  for (let denominator = 1; denominator <= 12; denominator++) {
    const numerator = Math.round(ratio * denominator);
    if (numerator !== 0 && Math.abs(ratio - numerator / denominator) *
        Math.PI < 1e-9) {
      const sign = numerator < 0 ? "-" : "";
      const n = Math.abs(numerator);
      const top = n === 1 ? "π" : `${n}π`;
      return denominator === 1 ? `${sign}${top}` : `${sign}${top}/${denominator}`;
    }
  }
  if (Math.abs(radians) < 1e-9) return "0";
  return radians.toFixed(2);
}

function turnsLabel(turns) {
  if (typeof turns !== "number" || !Number.isFinite(turns)) {
    throw new Error("native gate parameter must be a finite number");
  }
  return turns.toFixed(2);
}

// Channel probability for the box label: two decimals when that is
// exact ("DEP 0.01"), else the number itself, so a small p is never
// drawn as 0.00.
function probabilityLabel(p) {
  return Math.abs(p * 100 - Math.round(p * 100)) < 1e-9
    ? p.toFixed(2) : String(p);
}

function checkQubit(qubit, qubits, gate) {
  if (!Number.isInteger(qubit) || qubit < 0 || qubit >= qubits) {
    throw new Error(`gate '${gate}' qubit ${qubit} out of range`);
  }
  return qubit;
}

function checkClbit(clbit, clbits, gate, what) {
  if (!Number.isInteger(clbit) || clbit < 0 || clbit >= clbits) {
    throw new Error(
      `gate '${gate}' ${what} clbit ${clbit} out of range for ` +
      `${clbits} declared clbit(s) (declare them with "clbits" in "input")`);
  }
  return clbit;
}

function describeCondition(op, clbits) {
  if (op.condition === undefined) return null;
  const condition = op.condition;
  if (!condition || typeof condition !== "object" ||
      Object.keys(condition).sort().join(",") !== "clbit,value") {
    throw new Error(
      `gate '${op.gate}' "condition" must be {"clbit": c, "value": 0 or 1}`);
  }
  checkClbit(condition.clbit, clbits, op.gate, "condition");
  if (condition.value !== 0 && condition.value !== 1) {
    throw new Error(
      `gate '${op.gate}' "condition" value must be 0 or 1, ` +
      `got ${condition.value}`);
  }
  return { clbit: condition.clbit, value: condition.value };
}

function describeGate(op, qubits, clbits) {
  if (!op || typeof op !== "object" || typeof op.gate !== "string") {
    throw new Error("each gate must be an object with a gate name");
  }
  const gate = op.gate;
  const condition = describeCondition(op, clbits);
  const controls = op.control !== undefined ? [op.control]
    : Array.isArray(op.controls) ? [...op.controls] : [];
  controls.forEach((q) => checkQubit(q, qubits, gate));

  // Lab-extension gates: measure / reset / channels. One target, no
  // quantum controls; measure writes a clbit, channels carry p.
  if (gate === "measure" || gate === "reset" || CHANNELS.has(gate)) {
    if (controls.length || op.targets !== undefined ||
        op.rotation !== undefined || op.phase !== undefined ||
        op.phases !== undefined || op.angle !== undefined) {
      throw new Error(
        `gate '${gate}' takes only "target"` +
        (gate === "measure" ? ' and "clbit"'
          : CHANNELS.has(gate) ? ' and "p"' : "") +
        " (plus an optional \"condition\")");
    }
    const target = checkQubit(op.target, qubits, gate);
    let clbit = null, p = null, label;
    if (gate === "measure") {
      if (op.p !== undefined) {
        throw new Error("gate 'measure' does not take a \"p\" field");
      }
      clbit = checkClbit(op.clbit, clbits, gate, "measure");
      label = "M";
    } else if (CHANNELS.has(gate)) {
      if (op.clbit !== undefined) {
        throw new Error(`gate '${gate}' does not take a "clbit" field`);
      }
      if (typeof op.p !== "number" || !Number.isFinite(op.p) ||
          op.p < 0 || op.p > 1) {
        throw new Error(
          `gate '${gate}' "p" must be a probability between 0 and 1, ` +
          `got ${op.p}`);
      }
      p = op.p;
      label = `${CHANNELS.get(gate)} ${probabilityLabel(p)}`;
    } else {
      if (op.clbit !== undefined || op.p !== undefined) {
        throw new Error(
          "gate 'reset' takes only \"target\" (no \"clbit\" or \"p\")");
      }
      label = "|0⟩";
    }
    return {
      kind: CHANNELS.has(gate) ? "channel" : gate,
      qubits: [target], label, gate,
      controls: [], target, targets: null, clbit, condition, p,
    };
  }
  if (op.clbit !== undefined || op.p !== undefined) {
    throw new Error(
      `gate '${gate}' does not take "clbit"/"p" fields (those belong ` +
      "to the lab-extension measure and channel gates)");
  }

  if (gate === "swap" || gate === "ms") {
    if (!Array.isArray(op.targets) || op.targets.length !== 2) {
      throw new Error(`gate '${gate}' needs a targets list of two qubits`);
    }
    const targets = op.targets.map((q) => checkQubit(q, qubits, gate));
    if (targets[0] === targets[1]) {
      throw new Error(`gate '${gate}' targets must differ`);
    }
    if (controls.length) throw new Error(`gate '${gate}' cannot be controlled`);
    let label;
    if (gate === "swap") {
      label = "×";
    } else {
      if (!Array.isArray(op.phases) || op.phases.length !== 2) {
        throw new Error("gate 'ms' needs a phases list of two phases");
      }
      op.phases.forEach(turnsLabel);
      label = op.angle !== undefined && op.angle !== 0.25
        ? `MS ${turnsLabel(op.angle)}` : "MS";
    }
    return { kind: gate, qubits: targets, label, gate,
             controls: [], target: null, targets,
             clbit: null, condition, p: null };
  }

  if (gate !== "cnot" && !SINGLE.has(gate)) {
    throw new Error(`unsupported gate '${gate}'`);
  }
  const target = checkQubit(op.target, qubits, gate);
  if (controls.includes(target)) {
    throw new Error(`gate '${gate}' control and target must differ`);
  }
  if (gate === "cnot" && controls.length !== 1) {
    throw new Error("gate 'cnot' needs exactly one control");
  }

  let label;
  if (ROTATIONS.has(gate)) {
    label = `${gate.toUpperCase()} ${angleLabel(op.rotation)}`;
  } else if (gate === "gpi" || gate === "gpi2") {
    label = `${gate.toUpperCase()} ${turnsLabel(op.phase)}`;
  } else if (controls.length && (gate === "x" || gate === "cnot")) {
    label = "⊕";
  } else if (controls.length && gate === "z") {
    label = "●";
  } else {
    label = gate.toUpperCase();
  }

  return {
    kind: controls.length ? "controlled" : "single",
    qubits: [...controls, target],
    label, gate, controls, target, targets: null,
    clbit: null, condition, p: null,
  };
}

function checkNoise(noise) {
  if (noise === undefined) return null;
  if (!noise || typeof noise !== "object" || Array.isArray(noise)) {
    throw new Error('"noise" must be an object of probabilities');
  }
  for (const [key, value] of Object.entries(noise)) {
    if (key === "model") {
      throw new Error(
        `named IonQ noise model ${JSON.stringify(value)} is not ` +
        "emulated: this lab does not model IonQ hardware");
    }
    if (!NOISE_FIELDS.has(key)) {
      throw new Error(
        `unknown field "${key}" in "noise" (allowed: ` +
        "depolarizing_1q, depolarizing_2q, readout_error)");
    }
    if (typeof value !== "number" || !Number.isFinite(value) ||
        value < 0 || value > 1) {
      throw new Error(`"noise" field "${key}" must be between 0 and 1`);
    }
  }
  return { ...noise };
}

export function layoutCircuit(job) {
  const parsed = typeof job === "string" ? JSON.parse(job) : job;
  const input = parsed && parsed.input;
  if (!input || !Number.isInteger(input.qubits) ||
      input.qubits < 1 || input.qubits > PURE_QUBIT_LIMIT ||
      !Array.isArray(input.circuit)) {
    throw new Error("circuit JSON needs input.qubits (1-16) and input.circuit");
  }
  const qubits = input.qubits;
  const clbits = input.clbits === undefined ? 0 : input.clbits;
  if (!Number.isInteger(clbits) || clbits < 0 || clbits > 8) {
    throw new Error(`"clbits" must be an integer from 0 to 8, got ${input.clbits}`);
  }
  const noise = checkNoise(input.noise);

  const lastQubitColumn = new Array(qubits).fill(-1);
  // Per classical bit: the column that last wrote it, and the last
  // column that read or wrote it. A conditioned gate must follow
  // the writer; a measure must follow every earlier access.
  const clbitWriteColumn = new Array(clbits).fill(-1);
  const clbitAccessColumn = new Array(clbits).fill(-1);
  const classicalConnections = [];
  let mixed = clbits > 0 || noise !== null;

  const gates = input.circuit.map((op, gateIndex) => {
    const placed = describeGate(op, qubits, clbits);
    if (placed.kind === "measure" || placed.kind === "reset" ||
        placed.kind === "channel" || placed.condition) {
      mixed = true;
    }
    let column = Math.max(...placed.qubits.map((q) => lastQubitColumn[q]));
    if (placed.condition) {
      column = Math.max(column, clbitWriteColumn[placed.condition.clbit]);
    }
    if (placed.kind === "measure") {
      column = Math.max(column, clbitAccessColumn[placed.clbit]);
    }
    column += 1;
    for (const q of placed.qubits) lastQubitColumn[q] = column;
    const connections = [];
    if (placed.condition) {
      const c = placed.condition.clbit;
      clbitAccessColumn[c] = Math.max(clbitAccessColumn[c], column);
      connections.push({
        type: "condition", gateIndex, column, clbit: c,
        row: qubits + c, value: placed.condition.value,
      });
    }
    if (placed.kind === "measure") {
      clbitWriteColumn[placed.clbit] = column;
      clbitAccessColumn[placed.clbit] = column;
      connections.push({
        type: "measure", gateIndex, column, clbit: placed.clbit,
        row: qubits + placed.clbit, value: null,
      });
    }
    classicalConnections.push(...connections);
    return { column, ...placed, classicalConnections: connections };
  });

  return {
    qubits,
    clbits,
    columnCount: gates.length ? Math.max(...gates.map((g) => g.column)) + 1 : 0,
    gates,
    classicalRows: Array.from({ length: clbits }, (_, clbit) => ({
      clbit, row: qubits + clbit, label: `c${clbit}`,
    })),
    classicalConnections,
    mixed,
    noise,
    qubitLimit: mixed ? DENSITY_QUBIT_LIMIT : PURE_QUBIT_LIMIT,
    overDensityLimit: mixed && qubits > DENSITY_QUBIT_LIMIT,
  };
}
