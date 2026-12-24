# 1. Hello, qubit

## Idea

A qubit starts in the state `0`. The `x` gate flips it, the way a NOT gate flips a classical bit. Measuring tells you which state it is in — and the simulator can tell you the exact probability of each outcome before you measure.

## Circuit

Two circuits this time. `circuit.json` does nothing at all to one qubit. `circuit_x.json` applies `x` to qubit 0.

## Predict

What do you expect each circuit to print? One line each, or more? With what probabilities?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/01_hello_qubit/circuit.json
./qsim lessons/01_hello_qubit/circuit_x.json
```

Each line is a possible measurement result (a bitstring) and its exact probability. States that cannot happen are not printed.

## Why

Doing nothing leaves the qubit in `0`, so `0` has probability 1. The `x` gate swaps `0` and `1`, so after it, `1` has probability 1. Nothing here is random yet — that comes next lesson.

One thing to pin down now, because everything later depends on it: in a printed bitstring, **qubit 0 is the rightmost character**. So with two qubits, "qubit 0 set, qubit 1 clear" prints as `01`.

## Try this

1. `try1.json` — two qubits, no gates. Predict the bitstring before you run it.
2. `try2.json` — `x` on qubit 1 only. Which character of the bitstring changes?
3. `try3.json` — `x` on both qubits.

Run each the same way, for example `./qsim lessons/01_hello_qubit/try1.json`.
