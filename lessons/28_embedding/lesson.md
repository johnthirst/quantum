# 28. Data embedding: classical numbers in, quantum state out

## Idea

A quantum circuit cannot read a spreadsheet. Before classical
data can be processed quantumly it must be *embedded* — turned
into a quantum state. The simplest embedding is angle embedding:
each number becomes a rotation angle. Data (0.5, 1.0) becomes
`ry(0.5)` on qubit 0 and `ry(1.0)` on qubit 1. Similar data
points land in similar states, which is what makes quantum
machine learning conceivable at all.

## Circuit

`circuit.json` embeds the data point (0.5, 1.0): one `ry` per
qubit, angles in radians.

## Predict

Qubit 0 reads 1 with probability sin^2(0.25) ≈ 0.06; qubit 1
with sin^2(0.5) ≈ 0.23. The qubits are independent, so P(11)
should be about 0.06 × 0.23 ≈ 0.014. Check the full table
against that.

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/28_embedding/circuit.json
./qsim lessons/28_embedding/circuit.json --qubit-probabilities
```

## Why

Angle embedding is cheap — one gate per number — but the state
only knows the data through sines and cosines, so numbers must be
scaled into a sensible angle range first; data 100.0 and data
100.0 + 2pi embed identically. The alternative, amplitude
embedding, stores 2^n numbers in n qubits' amplitudes but needs
a deep circuit to prepare. Every quantum ML proposal lives or
dies on this trade-off: loading the data can cost more than the
computation saves.

Embedding alone computes nothing. The pattern is embed, then
entangle and rotate (a trainable circuit, lesson 27), then
measure an expectation value as the answer — a classifier whose
decision boundary is shaped by the angles.

## Try this

1. `try1.json` — the data point swapped, (1.0, 0.5). Which
   probabilities swap with it, and which stay?
2. `try2.json` — data (pi/2, pi/2): both qubits coin flips,
   four outcomes at 25% each. What data point would embed to
   exactly |11>?
3. `try3.json` — the main embedding plus a CNOT: the smallest
   trainable classifier shape. The qubits are no longer
   independent; check P(11) against the product rule from the
   Predict section.
