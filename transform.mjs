// transform.mjs - circuit-to-circuit transforms, PennyLane-style.
//
// adjointCircuit(job): the inverse circuit. Reverse order, invert
// each gate exactly: rotations negate, s -> s three times (s^3 =
// s-dagger, no phase fudge), t -> t seven times, controlled gates
// keep their controls. Native: gpi is its own inverse, gpi2 phase
// shifts half a turn, ms shifts exactly one phase half a turn
// (all three verified against qiskit-ionq matrices).
//
// controlledCircuit(job): add one new control qubit (appended as
// the highest index, starting in |0>... prepare it with x/h to use
// it) controlling every gate. Swap and native gates refuse rather
// than decompose silently. This is the transform phase estimation
// is built from.
//
// simplifyCircuit(job): peephole cancellation (see below).
//
// Lab extensions (measure, reset, channels, conditions, clbits,
// noise) are not unitary gates, so the transforms refuse or fence
// them off rather than guess:
//   - Adjoint refuses all of them: a measurement has no inverse,
//     a channel is not a unitary, and a conditioned gate's adjoint
//     would have to un-measure the bit it read.
//   - Add-control refuses mixed circuits for the same reason: a
//     control qubit cannot switch off a measurement or a noise
//     process that has already happened.
//   - Simplify refuses circuits with noise (cancelling h/h would
//     also cancel the depolarizing noise applied after each h, so
//     the result would be a different, quieter circuit) and
//     circuits with declared clbits. Reset and channel gates in a
//     circuit without clbits/noise are barriers: nothing cancels,
//     merges or moves across them, and a conditioned gate never
//     cancels or merges either. Only adjacent unitary pairs on the
//     same qubits are touched, exactly as before.
//
// Pure functions on the job object. Node-tested against the WASM
// engine (test_transform.mjs): circuit then adjoint returns to
// |00...0> with probability 1 for every pure lesson circuit.

function fail(message) {
  throw new Error(`transform: ${message}`);
}

function parse(job) {
  const parsed = typeof job === "string" ? JSON.parse(job) : job;
  if (!parsed || !parsed.input || !Array.isArray(parsed.input.circuit) ||
      !Number.isInteger(parsed.input.qubits)) {
    fail("circuit JSON needs input.qubits and input.circuit");
  }
  return JSON.parse(JSON.stringify(parsed));
}

const LAB_GATES = new Set(["measure", "reset", "bit_flip",
                           "phase_flip", "depolarize"]);

// The lab-extension features a job uses, named for error messages.
// Mirrors the engine: clbits > 0 or a noise object (even empty)
// already means the density-matrix path.
function labFeatures(parsed) {
  const features = [];
  const input = parsed.input;
  if (input.clbits !== undefined && input.clbits !== 0) {
    features.push("classical bits (\"clbits\")");
  }
  if (input.noise !== undefined) features.push("noise");
  for (const op of input.circuit) {
    if (op && LAB_GATES.has(op.gate) && !features.includes(op.gate)) {
      features.push(op.gate);
    }
    if (op && op.condition !== undefined &&
        !features.includes("a classical condition")) {
      features.push("a classical condition");
    }
  }
  return features;
}

const wrapPhase = (p) => {
  let x = p + 0.5;
  if (x > 1) x -= 1;
  return x;
};

function adjointGate(op) {
  const gate = op.gate;
  if (["h", "x", "y", "z", "cnot", "swap", "gpi"].includes(gate)) {
    return [op];
  }
  if (gate === "s") return [op, op, op].map((o) => ({ ...o }));
  if (gate === "t") return Array.from({ length: 7 }, () => ({ ...op }));
  if (["rx", "ry", "rz"].includes(gate)) {
    return [{ ...op, rotation: -op.rotation }];
  }
  if (gate === "gpi2") return [{ ...op, phase: wrapPhase(op.phase) }];
  if (gate === "ms") {
    return [{ ...op, phases: [wrapPhase(op.phases[0]), op.phases[1]] }];
  }
  fail(`no adjoint known for gate '${gate}'`);
}

export function adjointCircuit(job) {
  const parsed = parse(job);
  const features = labFeatures(parsed);
  if (features.length) {
    fail(`a circuit with ${features.join(", ")} has no adjoint — ` +
         "measurement, reset, channels, conditions and noise are " +
         "lab extensions, not unitary gates, and cannot be undone");
  }
  parsed.input.circuit = parsed.input.circuit
    .slice().reverse().flatMap(adjointGate);
  if (parsed.name) parsed.name = `${parsed.name} (adjoint)`;
  return parsed;
}

export function controlledCircuit(job) {
  const parsed = parse(job);
  const features = labFeatures(parsed);
  if (features.length) {
    fail(`cannot add a control to a circuit with ` +
         `${features.join(", ")} — a control qubit cannot switch ` +
         "off a measurement, a channel or noise (lab extensions)");
  }
  if (parsed.input.gateset === "native") {
    fail("native gates cannot be controlled in this lab — refusing " +
         "to decompose them silently");
  }
  if (parsed.input.qubits >= 16) {
    fail("circuit already uses 16 qubits; no room for a control");
  }
  const control = parsed.input.qubits;
  parsed.input.qubits += 1;
  parsed.input.circuit = parsed.input.circuit.map((op) => {
    if (op.gate === "swap") {
      fail("controlled swap (Fredkin) is not supported — refusing " +
           "to decompose it silently");
    }
    if (op.gate === "cnot") {
      return { gate: "x", target: op.target,
               controls: [op.control, control] };
    }
    const existing = op.controls !== undefined ? op.controls
      : op.control !== undefined ? [op.control] : [];
    const { control: _drop, ...rest } = op;
    return { ...rest, controls: [...existing, control] };
  });
  if (parsed.name) parsed.name = `${parsed.name} (controlled by q${control})`;
  return parsed;
}

// simplifyCircuit(job): peephole cancellation, TKET-style.
// Adjacent inverse pairs cancel (h/h, x/x, cnot/cnot, swap/swap,
// s/s -> z, t/t -> s, z/z, y/y); adjacent rotations on the same
// target/controls merge angles; zero rotations drop. Only
// adjacent gates are touched, so nothing is ever reordered past
// a gate it might not commute with. Exact, never approximate.
//
// Noise and declared clbits refuse outright (see the header):
// under global noise every gate carries its own depolarizing
// step, so cancelling a pair would change the noise, not just
// the unitary. Reset, channel and conditioned gates are
// barriers - they are kept exactly as written, nothing cancels
// or merges across them, and they never cancel or merge
// themselves (two bit_flip channels do not combine into one,
// a conditioned h does not cancel the next conditioned h).
const SELF_INVERSE = new Set(["h", "x", "y", "z", "cnot", "swap"]);
const SQUARES = { s: "z", t: "s" };
const isBarrier = (op) =>
  LAB_GATES.has(op.gate) || op.condition !== undefined;
const sameShape = (a, b) =>
  a.target === b.target &&
  JSON.stringify(a.targets || null) === JSON.stringify(b.targets || null) &&
  JSON.stringify(a.controls || (a.control !== undefined ? [a.control] : [])) ===
  JSON.stringify(b.controls || (b.control !== undefined ? [b.control] : [])) &&
  JSON.stringify(a.condition || null) ===
  JSON.stringify(b.condition || null);

export function simplifyCircuit(job) {
  const parsed = parse(job);
  if (parsed.input.noise !== undefined) {
    fail("cannot simplify a circuit with noise — cancelling gates " +
         "would also cancel the noise applied after them, giving " +
         "a different circuit");
  }
  if (parsed.input.clbits !== undefined && parsed.input.clbits !== 0) {
    fail("cannot simplify a circuit with classical bits " +
         "(\"clbits\") — measurement and conditioned gates are not " +
         "unitary, so peephole cancellation does not apply");
  }
  const out = [];
  for (const op of parsed.input.circuit) {
    const prev = out[out.length - 1];
    if (prev && !isBarrier(prev) && !isBarrier(op) &&
        sameShape(prev, op)) {
      if (SELF_INVERSE.has(op.gate) && prev.gate === op.gate) {
        out.pop();
        continue;
      }
      if (SQUARES[op.gate] && prev.gate === op.gate) {
        out[out.length - 1] = { ...prev, gate: SQUARES[op.gate] };
        continue;
      }
      if (["rx", "ry", "rz"].includes(op.gate) && prev.gate === op.gate) {
        const angle = prev.rotation + op.rotation;
        if (Math.abs(angle) < 1e-15) out.pop();
        else out[out.length - 1] = { ...prev, rotation: angle };
        continue;
      }
    }
    if (!isBarrier(op) && ["rx", "ry", "rz"].includes(op.gate) &&
        Math.abs(op.rotation) < 1e-15) {
      continue;
    }
    out.push(op);
  }
  parsed.input.circuit = out;
  if (parsed.name) parsed.name = `${parsed.name} (simplified)`;
  return parsed;
}
