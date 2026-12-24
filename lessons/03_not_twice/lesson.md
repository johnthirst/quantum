# 3. NOT twice

## Idea

Quantum gates are reversible. Every gate has an inverse that undoes it, and some gates are their own inverse. `x` is one of those: flipping twice is the same as not flipping.

## Circuit

`circuit.json` applies `x` twice to one qubit.

## Predict

You know one `x` gives `1` for certain. What do two give — `0` for certain, `1` for certain, or something in between?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/03_not_twice/circuit.json
```

## Why

The first `x` takes `0` to `1`; the second takes `1` back to `0`. There is no randomness and no information is lost along the way. This reversibility is a deep difference from classical computing, where gates like AND throw information away. A quantum circuit, until the moment of measurement, can always be run backwards.

## Try this

1. `try1.json` — `x` three times.
2. `try2.json` — two qubits: `x` on qubit 0 twice, `x` on qubit 1 once. Predict the bitstring, remembering qubit 0 is the rightmost character.
3. `try3.json` — the `y` gate twice. `y` is another flip-like gate, with a twist in the amplitudes. Run it with `--amplitudes` too: is the final state exactly the state you started in?
