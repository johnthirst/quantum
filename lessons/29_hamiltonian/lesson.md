# 29. Hamiltonians: energy as a sum of Pauli terms

## Idea

Lesson 27 minimised E = −⟨Z0⟩ − ⟨Z1⟩. Real problems — a
molecule, a magnet — specify energy as a Hamiltonian: a weighted
sum of Pauli terms, H = c1·Z0 + c2·Z1 + c3·X0 + c4·Z0Z1 + ….
Each term's expectation value is measured separately (different
terms need different measurement bases), multiplied by its
weight, and added. That bookkeeping is most of what VQE software
actually does.

Take H = −0.5·Z0 − 0.5·Z1 + 0.25·X0. The Preview panel now shows
⟨X⟩, ⟨Y⟩, ⟨Z⟩ per qubit and ⟨ZZ⟩ for each pair, exact from the
local amplitudes.

## Circuit

`circuit.json` is the lesson 27 ansatz at theta = 1.0:
`ry(1.0)` on qubit 0, then CNOT into qubit 1. The state is
cos(0.5)|00> + sin(0.5)|11>.

## Predict

⟨Z0⟩ = ⟨Z1⟩ = cos(1.0) ≈ 0.5403 and ⟨Z0Z1⟩ = 1 (the qubits
always agree). What is ⟨X0⟩? X flips qubit 0, turning |00> into
|10> and |11> into |01> — states the circuit never produces.
Predict ⟨X0⟩ before running.

## Run

Press **Run**, then **Preview IonQ payload** for the Pauli
table, or:

```
./qsim lessons/29_hamiltonian/circuit.json --amplitudes
```

## Why

⟨X0⟩ = 0: entanglement hides the single-qubit X expectation
completely, even though the state is a coherent superposition.
So E = −0.5(0.5403) − 0.5(0.5403) + 0.25(0) ≈ −0.5403. The X
term contributes nothing for this ansatz at any theta — a
trainable circuit that cannot reach the states a Hamiltonian
term rewards is a real failure mode, and the Pauli table makes
it visible before any optimisation runs.

On hardware each Pauli term is its own measurement setting:
⟨Z⟩ directly, ⟨X⟩ by rotating with `h` first, ⟨ZZ⟩ from the
same shots as ⟨Z⟩. Weights can be negative, terms can number in
the thousands for chemistry, and shot noise on each term adds
up — which is why VQE energy estimates carry error bars.

## Try this

1. `try1.json` — theta = 0, state |00>: E = −1. Every term
   contributes; check ⟨X0⟩ is still 0 and say why.
2. `try2.json` — theta = pi, state |11>: E = +1, the maximum.
   Which terms flipped sign?
3. `try3.json` — theta = pi/2: ⟨Z⟩ = 0 but ⟨ZZ⟩ = 1. A
   Hamiltonian with a Z0Z1 term would still see structure here
   even though each qubit alone is a coin flip. What does that
   say about measuring qubits one at a time?
