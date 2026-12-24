# 21. Grover (2 qubits)

## Idea

Grover's algorithm searches an unstructured list: given an oracle that recognises the wanted item, it finds it with far fewer oracle uses than checking items one by one. With two qubits there are four items. The oracle marks the wanted one by flipping its phase (phase kickback again), and a fixed reflection step, called diffusion, turns that phase difference into a probability difference.

## Circuit

Both qubits start in superposition (`h` on each), so all four outcomes are equally likely. The oracle for the marked item `11` is a single CZ gate: it flips the sign of the `11` amplitude and touches nothing else. Then diffusion: `h` on both, `x` on both, CZ, `x` on both, `h` on both — a reflection of all amplitudes about their average.

## Predict

After one round of oracle plus diffusion, what probability does `11` have? A quarter, a half, or something else?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/21_grover_two_qubits/circuit.json
./qsim lessons/21_grover_two_qubits/circuit.json --amplitudes
```

## Why

`11` has probability 1. The oracle made its amplitude -1/2 while the others stayed at +1/2; the average amplitude was 1/4; reflecting about the average sent `11` to 1 and the rest to 0. Two qubits is the sweet spot where one round is exact. With more items the amplification is partial per round and you repeat — next lesson — and the total number of oracle uses grows like the square root of the list size, not the list size itself. That square root is the whole speedup, and it is provably the best possible for unstructured search.

## Try this

1. `try1.json` — search for `01` instead. The oracle wraps the CZ in `x` gates on qubit 1 to mark a different item. Predict the outcome.
2. `try2.json` — diffusion with no oracle. Nothing is marked; what happens?
3. `try3.json` — two full rounds searching for `11`. More rounds should be better, surely? Predict first.
