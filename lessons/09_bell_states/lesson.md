# 9. The four Bell states

## Idea

Lesson 8 made one entangled state, (|00> + |11>) / sqrt(2). There are four maximally entangled two-qubit states, the Bell states, and small changes to the circuit make each of them. Two of them have the qubits always agreeing, two have them always disagreeing, and within each pair the difference is a sign — invisible in probabilities, visible in amplitudes.

## Circuit

`circuit.json` is the lesson 8 circuit again: `h` on qubit 0, then `cnot` with control 0 and target 1. This state is called Phi+.

## Predict

You know Phi+ gives `00` and `11` half the time each. The try-this circuits each add one gate. Predict, for each one, which two outcomes appear — and whether probabilities alone can tell all four states apart.

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/09_bell_states/circuit.json
./qsim lessons/09_bell_states/circuit.json --amplitudes
./qsim lessons/09_bell_states/circuit.json --qubit-probabilities
```

## Why

Phi+ is (|00> + |11>) / sqrt(2). Adding a `z` on qubit 0 before the `cnot` gives Phi-, (|00> - |11>) / sqrt(2): same probabilities, opposite sign on `11`. Adding an `x` on qubit 1 after the `cnot` gives Psi+, (|01> + |10>) / sqrt(2), where the qubits always disagree. Both changes together give Psi-.

Per-qubit probabilities tell you nothing here: in all four states each qubit on its own is a fair coin. Everything interesting is in the correlations and the signs. These four states are the working parts of superdense coding (lesson 18) and teleportation (lesson 19).

## Try this

1. `try1.json` — Phi-: `z` on qubit 0 between the `h` and the `cnot`. Compare amplitudes with the main circuit, not just probabilities.
2. `try2.json` — Psi+: `x` on qubit 1 after the `cnot`. Which outcomes appear now?
3. `try3.json` — Psi-: both changes. Predict the outcomes and the sign before running.
