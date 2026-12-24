# 15. Deutsch

## Idea

Suppose a black box computes a function f of one bit, and you are promised f is either constant (same output for both inputs) or balanced (different outputs). Classically you must evaluate f twice to be sure. Deutsch's algorithm answers with one use of the box — one query. The box, called an oracle, is given to you as gates; building it is not part of the algorithm, and the saving is in how many times you use it.

## Circuit

Qubit 0 is the input, qubit 1 is an ancilla (a helper qubit) prepared in the state (|0> - |1>) / sqrt(2) by `x` then `h`. Qubit 0 gets `h`, then the oracle for f(x) = x — a `cnot` from qubit 0 to the ancilla — then `h` on qubit 0 again.

## Predict

f(x) = x is balanced. Will qubit 0 measure `0` or `1`? (The ancilla's value is not the answer; ignore it.)

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/15_deutsch/circuit.json
./qsim lessons/15_deutsch/circuit.json --qubit-probabilities
```

## Why

Qubit 0 measures `1` for certain, and `1` means balanced. The mechanism is phase kickback: because the ancilla is in the (|0> - |1>) / sqrt(2) state, the oracle's flip of the ancilla turns into a phase of (-1)^f(x) on each branch of the input superposition. The final `h` converts "the two branches have opposite phases" into a definite `1`, and "same phase" into a definite `0`. One query, both inputs at once, and interference reads out the comparison rather than either value.

## Try this

1. `try1.json` — constant oracle f(x) = 0 (the oracle does nothing). Predict qubit 0.
2. `try2.json` — constant oracle f(x) = 1 (the oracle flips the ancilla). The ancilla changes; does the answer?
3. `try3.json` — balanced oracle f(x) = not x. Same answer as the main circuit, or different?
