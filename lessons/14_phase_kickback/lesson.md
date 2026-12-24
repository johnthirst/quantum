# 14. Phase kickback

## Idea

A controlled gate is supposed to act on its target. But when the target is in a state that the gate only phases — `z` acting on `|1>` just multiplies by -1 — that phase has nowhere to go except onto the control qubit's superposition. The control ends up changed and the target unchanged. This is phase kickback, and it is the engine inside Deutsch's algorithm, Grover's algorithm, and phase estimation.

## Circuit

`circuit.json`: `h` on qubit 0 (the control), `x` on qubit 1 so the target is `|1>`, then CZ (a `z` on qubit 1 with control 0), then `h` on qubit 0 again.

## Predict

Without the CZ, `h` then `h` on qubit 0 would give `0` for certain (lesson 6). With the CZ in between, what will qubit 0 measure? And qubit 1?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/14_phase_kickback/circuit.json
./qsim lessons/14_phase_kickback/circuit.json --qubit-probabilities
```

## Why

The result is `11` for certain. The CZ multiplied the branch where qubit 0 was `1` by -1, turning qubit 0's state from (|0> + |1>) / sqrt(2) into (|0> - |1>) / sqrt(2), and the final `h` turned that into `|1>`. Qubit 1 stayed `|1>` throughout. The gate "acted on" qubit 1, but the measurable change happened on qubit 0.

Whenever an algorithm seems to learn something about a function without measuring the answer directly, phase kickback is usually how.

## Try this

1. `try1.json` — same circuit but the target starts at `0` (no `x`). Does the kickback still happen?
2. `try2.json` — `cnot` instead of CZ. Now the target really does flip in one branch. What outcomes appear?
3. `try3.json` — an `s` gate on qubit 1 instead of CZ. Qubit 1 gets a phase, but does qubit 0 care? Predict before running.
