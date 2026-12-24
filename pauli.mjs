// pauli.mjs - Pauli expectation values and Bloch vectors, exact
// from the amplitude table the engine prints (mode 1).
//
// <P> for a Pauli string P (one letter per qubit, qubit 0 first
// in the string here) is sum over basis states of conj(amp) *
// amp of the state P maps it to, with P's phase. Bloch vector of
// qubit q is (<X>, <Y>, <Z>) on that qubit: length 1 for a pure
// single-qubit state, shorter when entangled with the rest —
// the sphere shows entanglement as shrinkage.
//
// Pure functions on amplitude text. Node-tested against analytic
// values (test_pauli.mjs).

export function parseAmplitudes(text) {
  const amps = new Map();
  for (const line of text.split("\n")) {
    const parts = line.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 3 && /^[01]+$/.test(parts[0])) {
      amps.set(parts[0], [Number(parts[1]), Number(parts[2])]);
    }
  }
  return amps;
}

// Pauli string indexed by qubit: paulis[q] in "IXYZ".
export function pauliExpectation(amps, paulis) {
  const qubits = paulis.length;
  let total = 0;
  for (const [bits, [re, im]] of amps) {
    // bits printed q(n-1)...q0; qubit q is bits[qubits-1-q].
    let phaseRe = 1, phaseIm = 0;
    const flipped = bits.split("");
    for (let q = 0; q < qubits; q++) {
      const bit = bits[qubits - 1 - q] === "1" ? 1 : 0;
      const p = paulis[q];
      if (p === "X" || p === "Y") flipped[qubits - 1 - q] = bit ? "0" : "1";
      if (p === "Z" && bit) { phaseRe = -phaseRe; phaseIm = -phaseIm; }
      if (p === "Y") {
        // Y|0> = i|1>, Y|1> = -i|0>
        const [a, b] = bit ? [0, -1] : [0, 1];
        [phaseRe, phaseIm] = [phaseRe * a - phaseIm * b,
                              phaseRe * b + phaseIm * a];
      }
    }
    const [tre, tim] = amps.get(flipped.join("")) || [0, 0];
    // P|s> = phase|t>, so <psi|P|psi> = sum conj(amp_t) * phase * amp_s;
    // real part = Re(conj(amp_s) * conj(phase) * amp_t). conj(phase)
    // matters only for Y (X and Z phases are real).
    const pr = phaseRe * tre + phaseIm * tim;
    const pi = phaseRe * tim - phaseIm * tre;
    total += re * pr + im * pi;
  }
  return total;
}

export function pauliTable(amps, qubits) {
  const rows = [];
  for (let q = 0; q < qubits; q++) {
    const row = { qubit: q };
    for (const p of "XYZ") {
      const paulis = Array(qubits).fill("I");
      paulis[q] = p;
      row[p] = pauliExpectation(amps, paulis);
    }
    rows.push(row);
  }
  const zz = [];
  for (let a = 0; a < qubits; a++) {
    for (let b = a + 1; b < qubits; b++) {
      const paulis = Array(qubits).fill("I");
      paulis[a] = "Z"; paulis[b] = "Z";
      zz.push({ a, b, value: pauliExpectation(amps, paulis) });
    }
  }
  return { rows, zz };
}

export function blochVectors(amps, qubits) {
  return pauliTable(amps, qubits).rows.map((r) => ({
    qubit: r.qubit, x: r.X, y: r.Y, z: r.Z,
    length: Math.hypot(r.X, r.Y, r.Z),
  }));
}
