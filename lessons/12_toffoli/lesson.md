# 12. Toffoli as a quantum AND

## Idea

Give an `x` gate two controls and you get the Toffoli gate: it flips its target only when both controls are `1`. If the target starts at `0`, it ends up holding the AND of the two controls. In the JSON this is an `x` gate with a `controls` list — the same mechanism as lesson 11, with two controls instead of one.

## Circuit

`circuit.json` sets qubits 0 and 1 to `1`, then applies the Toffoli gate with controls 0 and 1 and target 2.

## Predict

What is the final bitstring? Then predict try 1, where only qubit 0 is set: does qubit 2 flip?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/12_toffoli/circuit.json
./qsim lessons/12_toffoli/circuit.json --qubit-probabilities
```

## Why

The result is `111`: both controls were `1`, so the target flipped from `0` to `1`. With only one control set, nothing happens. That is exactly AND, computed reversibly — the controls come out unchanged, unlike a classical AND gate which throws its inputs away. Reversible AND is the building block for quantum arithmetic (next lesson) and for the oracles in Grover's algorithm (lessons 21 and 22).

## Try this

1. `try1.json` — only qubit 0 set. Predict before running.
2. `try2.json` — qubit 0 in superposition (`h`), qubit 1 set, then Toffoli. The target now flips in only one branch of the superposition. Which outcomes appear?
3. `try3.json` — all three qubits set before the Toffoli. The target flips, but which way?
