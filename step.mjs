// step.mjs - step-through debugger helper: the circuit prefix
// after the first n gates. Pure, Node-tested (test_step.mjs).
// The page runs the prefix on the same WASM engine; no engine
// change, exact state at every step.
//
// The prefix is a deep copy of the whole job with the gate list
// truncated, so lab-extension state carries over exactly: declared
// clbits, the noise model, and each kept gate's condition / clbit /
// p. A prefix of a mixed circuit is therefore still mixed (the
// record and the noise so far are part of the state at that step),
// and editing the prefix never edits the original.

export function prefixCircuit(job, n) {
  const parsed = typeof job === "string" ? JSON.parse(job) : job;
  const input = parsed && parsed.input;
  if (!input || !Array.isArray(input.circuit)) {
    throw new Error("step: circuit JSON needs input.circuit");
  }
  if (!Number.isInteger(n) || n < 0 || n > input.circuit.length) {
    throw new Error(
      `step: ${n} is outside 0..${input.circuit.length} gates`);
  }
  const copy = JSON.parse(JSON.stringify(parsed));
  copy.input.circuit = copy.input.circuit.slice(0, n);
  return copy;
}

export function gateCount(job) {
  const parsed = typeof job === "string" ? JSON.parse(job) : job;
  return parsed && parsed.input && Array.isArray(parsed.input.circuit)
    ? parsed.input.circuit.length : 0;
}
