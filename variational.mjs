// variational.mjs - parameter-shift gradient + classical optimizer.
//
// The circuit is an ansatz with one dial: the first rotation gate's
// angle theta. Energy E(theta) = -sum over qubits of <Z>, exact
// from the local probabilities. The gradient uses the exact
// parameter-shift rule [E(theta+pi/2) - E(theta-pi/2)] / 2, the
// same rule variational algorithms (VQE, QAOA) use on hardware,
// where each E would be a shot estimate instead.
//
// Pure given a run function: run(jsonText) -> "ok\n" + probabilities,
// which is exactly the WASM engine's mode 0. Node-tested with the
// real WASM build (test_variational.mjs).

import { expectationZ } from "./specs.mjs";

const ROTATIONS = new Set(["rx", "ry", "rz"]);

export function dialIndex(job) {
  const circuit = job && job.input && job.input.circuit;
  if (!Array.isArray(circuit)) return -1;
  return circuit.findIndex((op) => ROTATIONS.has(op.gate) &&
    !(op.control !== undefined || op.controls !== undefined));
}

export function withTheta(job, theta) {
  const i = dialIndex(job);
  if (i < 0) throw new Error("variational: circuit has no rotation gate to use as the dial");
  const copy = JSON.parse(JSON.stringify(job));
  copy.input.circuit[i].rotation = theta;
  return copy;
}

export function energy(job, theta, run) {
  const out = run(JSON.stringify(withTheta(job, theta)));
  if (!out.startsWith("ok\n")) throw new Error(out.trim());
  return -expectationZ(out.slice(3))
    .reduce((sum, r) => sum + r.mean, 0);
}

export function parameterShiftGradient(job, theta, run) {
  return (energy(job, theta + Math.PI / 2, run) -
          energy(job, theta - Math.PI / 2, run)) / 2;
}

// Gradient descent. Returns [{theta, energy, gradient}, ...],
// stopping when the gradient is tiny or iterations run out.
export function optimize(job, run, { learningRate = 0.3, iterations = 50 } = {}) {
  const i = dialIndex(job);
  if (i < 0) throw new Error("variational: circuit has no rotation gate to use as the dial");
  let theta = job.input.circuit[i].rotation;
  const history = [];
  for (let step = 0; step <= iterations; step++) {
    const e = energy(job, theta, run);
    const g = parameterShiftGradient(job, theta, run);
    history.push({ theta, energy: e, gradient: g });
    if (Math.abs(g) < 1e-6) break;
    theta -= learningRate * g;
  }
  return history;
}
