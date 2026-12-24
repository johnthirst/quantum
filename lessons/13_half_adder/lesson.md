# 13. Building a half adder

## Idea

A half adder adds two bits: it produces a sum bit (XOR of the inputs) and a carry bit (AND of the inputs). Both operations are already in your toolbox. Qubit 0 and qubit 1 are the inputs, qubit 2 will hold the sum, and qubit 3 will hold the carry.

## Circuit

`circuit.json` sets both inputs to `1`. Then two `cnot` gates copy each input into the sum qubit (flipping it once per set input, which is XOR), and a Toffoli gate with the inputs as controls flips the carry qubit (which is AND).

## Predict

1 + 1 in binary is 10: sum 0, carry 1. So what should the final bitstring be, in qubit order 3-2-1-0? Work it out before running.

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/13_half_adder/circuit.json
./qsim lessons/13_half_adder/circuit.json --qubit-probabilities
```

## Why

The result is `1011`: carry 1, sum 0, and the inputs still there, unchanged, in the last two characters. Nothing was thrown away — given the output you could run the circuit backwards and recover the inputs. That reversibility is what lets arithmetic sit inside a quantum algorithm, where erasing information would destroy the superposition.

## Try this

1. `try1.json` — 1 + 0. Predict sum and carry.
2. `try2.json` — 0 + 1. Same sum and carry as try 1, but the full bitstring differs; why?
3. `try3.json` — qubit 0 in superposition, qubit 1 set. The adder now adds both possibilities at once. Which outcomes appear, and are sum and carry correlated with the input?
