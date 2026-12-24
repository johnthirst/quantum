// specs.mjs - circuit specs and expectation values for the preview
// panel. Pure, Node-tested (test_specs.mjs); no engine change.
//
// circuitSpecs(job) counts gates by how many qubits they touch and
// takes depth from the diagram layout (columns after packing), so
// the number a student reads is the number the diagram shows.
// Two-qubit gates are usually the expensive ones on hardware.
// Lab-extension gates count by the qubits they touch (measure,
// reset and channels are one-qubit operations) and are also tallied
// separately (measures / resets / channels / conditioned), with the
// classical-bit count, the noise model and the mixed/density-limit
// state, so the preview can say plainly what kind of circuit this is.
//
// expectationZ(probabilityText) reads the engine's exact
// probability lines and returns, per qubit, <Z> = P(0) - P(1) and
// Var(Z) = 1 - <Z>^2. Pure lines are "bits probability" (qubit 0
// rightmost); circuits with classical bits print
// "record bits probability" (c0 and q0 both rightmost), and the
// record is summed over - <Z> is a property of the qubits alone,
// marginalised over whatever was recorded. On hardware <Z> is
// estimated from shots; here it is exact.
import { layoutCircuit } from "./diagram.mjs";

export function circuitSpecs(job) {
  const layout = layoutCircuit(job);   // validates; refuses bad circuits
  const specs = {
    qubits: layout.qubits,
    clbits: layout.clbits,
    gates: layout.gates.length,
    depth: layout.columnCount,
    singleQubit: 0,
    twoQubit: 0,
    multiQubit: 0,      // touches three or more qubits
    controlled: 0,
    measures: 0,
    resets: 0,
    channels: 0,
    conditioned: 0,     // gates with a classical condition
    mixed: layout.mixed,
    noise: layout.noise,
    qubitLimit: layout.qubitLimit,
    overDensityLimit: layout.overDensityLimit,
    byGate: {},
  };
  for (const gate of layout.gates) {
    const touched = gate.qubits.length;
    if (touched === 1) specs.singleQubit++;
    else if (touched === 2) specs.twoQubit++;
    else specs.multiQubit++;
    if (gate.controls.length) specs.controlled++;
    if (gate.kind === "measure") specs.measures++;
    if (gate.kind === "reset") specs.resets++;
    if (gate.kind === "channel") specs.channels++;
    if (gate.condition) specs.conditioned++;
    specs.byGate[gate.gate] = (specs.byGate[gate.gate] || 0) + 1;
  }
  return specs;
}

export function expectationZ(probabilityText) {
  if (typeof probabilityText !== "string") {
    throw new Error("expectation: probability text must be a string");
  }
  const rows = probabilityText.trim().split("\n")
    .map((line) => line.trim()).filter(Boolean)
    .map((line) => line.split(/\s+/));
  if (!rows.length) throw new Error("expectation: no probability rows");

  let qubits = null, recordBits = null, total = 0;
  const probOne = [];
  for (const row of rows) {
    // Two tokens: "<qubits> <prob>". Three tokens (classical bits
    // declared): "<record> <qubits> <prob>". Never a mixture.
    if (row.length !== 2 && row.length !== 3) {
      throw new Error(
        `expectation: bad probability row '${row.join(" ")}'`);
    }
    const record = row.length === 3 ? row[0] : "";
    const bits = row.length === 3 ? row[1] : row[0];
    const text = row[row.length - 1];
    if (!/^[01]*$/.test(record) || !/^[01]+$/.test(bits)) {
      throw new Error(
        `expectation: bad probability row '${row.join(" ")}'`);
    }
    const p = Number(text);
    if (!Number.isFinite(p) || p < 0 || p > 1) {
      throw new Error(`expectation: bad probability '${text}'`);
    }
    if (qubits === null) {
      qubits = bits.length;
      recordBits = record.length;
      for (let q = 0; q < qubits; q++) probOne.push(0);
    } else if (bits.length !== qubits || record.length !== recordBits) {
      throw new Error("expectation: bitstrings have different lengths");
    }
    total += p;
    // Qubit 0 is the rightmost character; the record is summed over.
    for (let q = 0; q < qubits; q++) {
      if (bits[qubits - 1 - q] === "1") probOne[q] += p;
    }
  }
  // The engine omits probabilities at or below 1e-12, so allow
  // that much slack and no more guessing beyond it.
  if (Math.abs(total - 1) > 1e-6) {
    throw new Error(`expectation: probabilities sum to ${total}, not 1`);
  }
  return probOne.map((p1, qubit) => {
    // Printed probabilities are rounded, which can push <Z> a
    // hair past +-1; clamp to the physical range.
    const mean = Math.max(-1, Math.min(1, 1 - 2 * p1));
    return { qubit, probOne: Math.max(0, Math.min(1, p1)),
             mean, variance: 1 - mean * mean };
  });
}
