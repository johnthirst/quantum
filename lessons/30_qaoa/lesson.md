# 30. QAOA: optimisation with two dials

## Idea

MaxCut: split a graph's vertices into two groups so as many
edges as possible cross between groups. For a triangle the best
cut is 2 of 3 edges — any split leaves one edge inside a group.
QAOA (Quantum Approximate Optimisation Algorithm) attacks such
problems with a circuit of two dials: gamma, which applies a
phase depending on how good each assignment is, and beta, a
mixing rotation. A classical optimiser (lesson 27) turns both.

## Circuit

`circuit.json` is one QAOA layer for the triangle at
gamma = 0.6, beta = 1.25. Hadamards put all 8 assignments in
superposition. For each edge, CNOT–`rz(gamma)`–CNOT applies a
phase that depends on whether the edge is cut. Then `rx(2·beta)`
on every qubit mixes the assignments, letting good ones
interfere constructively.

## Predict

Six assignments cut 2 edges (all except 000 and 111, which cut
none). If QAOA worked perfectly, 000 and 111 would have
probability 0 and the other six 1/6 each. How close does one
layer get?

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/30_qaoa/circuit.json
```

## Why

Very close: 000 and 111 each get about 0.00024, the six good
assignments about 0.1666 each, expected cut ≈ 1.999 of a
possible 2. One layer at well-chosen angles nearly solves a
triangle. The angles were found by classical search over the
exact probabilities — on hardware the same search runs on shot
estimates of the expected cut, and more layers (more gamma/beta
pairs) are added when one layer is not enough. Whether QAOA
beats classical algorithms on large hard graphs is an open
research question; on a triangle it is a demonstration, and the
honest statement is that the demonstration is what you just ran.

## Try this

1. `try1.json` — gamma = 0: no cost phase, just Hadamards and
   mixing. All 8 assignments equal, expected cut 1.5. The cost
   unitary is doing the work; remove it and nothing is learned.
2. `try2.json` — beta = 0: cost phase but no mixing. Also
   uniform — phases alone do not change probabilities until
   mixing turns them into interference.
3. `try3.json` — gamma = 1.0, beta = 0.5: badly chosen angles
   concentrate probability on 000 and 111, the *worst*
   assignments. Optimisation quality is angle quality; the
   classical loop from lesson 27, now over two dials, is what
   finds the good ones.
