# 10. GHZ state

## Idea

Entanglement is not limited to pairs. A GHZ state entangles three or more qubits so that they all agree: all zeros or all ones, nothing in between. It is the Bell-state recipe with more `cnot` gates sharing one control.

## Circuit

`circuit.json` applies `h` to qubit 0, then `cnot` from qubit 0 to qubit 1, then `cnot` from qubit 0 to qubit 2.

## Predict

Which outcomes appear, and with what probabilities? What will each qubit's own probabilities look like? And how many of the eight possible bitstrings never appear?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/10_ghz_state/circuit.json
./qsim lessons/10_ghz_state/circuit.json --qubit-probabilities
./qsim lessons/10_ghz_state/circuit.json --shots 1000 --seed 42
```

## Why

Only `000` and `111` appear, half the time each, yet every single qubit is a fair coin on its own. Measure any one qubit and you know the other two with certainty, even though none of them had a definite value beforehand. Six of the eight bitstrings are simply absent — the state lives in a tiny corner of the space of possibilities, which is typical of the states quantum algorithms prepare on purpose.

## Try this

1. `try1.json` — four qubits, three `cnot` gates. Predict the outcomes before running.
2. `try2.json` — the main circuit, then `x` on qubit 2. The qubits no longer all agree; what is the pattern now?
3. `try3.json` — start with `h` on qubit 1 and use it as the control for both `cnot` gates. Does the choice of starting qubit matter?
