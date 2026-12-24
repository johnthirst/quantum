# 27. Variational circuits: the classical computer drives

## Idea

Most lessons so far ran a fixed circuit and read the answer off.
Variational algorithms split the work: the quantum circuit has a
dial — a rotation angle, usually written theta — and a classical
computer turns the dial, measures how good the result is, and
turns it again. VQE (finding a molecule's lowest energy) and QAOA
(optimisation) both have this shape. The quantum part prepares a
state; the classical part optimises.

"How good" is an expectation value. For one qubit, ⟨Z⟩ = P(0) −
P(1): +1 means certainly 0, −1 means certainly 1, 0 is a coin
flip. The Preview panel shows ⟨Z⟩ per qubit, exact from the local
probabilities. On hardware it is estimated from shot counts.

## Circuit

`circuit.json` applies `ry` by theta = 1.0 to qubit 0, then a
CNOT into qubit 1. The two qubits always agree: the state is
cos(theta/2)|00> + sin(theta/2)|11>. Take the energy to be
E(theta) = −⟨Z0⟩ − ⟨Z1⟩ = −2cos(theta). Lowest possible energy
is −2, at theta = 0, where the state is exactly |00>. Highest is
+2 at theta = pi, the state |11>.

## Predict

At theta = 1.0, E = −2cos(1.0) ≈ −1.08. Which way should the
classical computer turn theta to lower E — up or down? And how
could it know, if all it can do is run the circuit and measure?

## Run

Press **Run** in the web lab, or run the same circuit from the
command line:

```
./qsim lessons/27_variational/circuit.json
./qsim lessons/27_variational/circuit.json --qubit-probabilities
```

Then press **Preview IonQ payload** and read ⟨Z⟩ for each qubit:
about +0.5403 each, so E ≈ −1.08, as predicted. The **Optimize**
button runs the classical loop for you: starting from this
circuit's theta, it repeatedly estimates the gradient, steps
theta downhill, and prints each iteration until E stops
improving.

## Why

The gradient comes from the parameter-shift rule. For a rotation
gate, the derivative of an expectation value is exactly

dE/dtheta = [E(theta + pi/2) − E(theta − pi/2)] / 2

— two extra circuit runs at shifted angles, no finite-difference
approximation. That exactness is why variational algorithms are
practical on hardware: the classical computer gets a true
gradient from measurements alone. At theta = 1.0 the gradient is
2sin(1.0) ≈ 1.68, positive, so theta should decrease… wait,
check the sign: E = −2cos(theta), dE/dtheta = 2sin(theta), and
gradient descent steps theta by −(learning rate) × gradient,
moving theta down toward 0 and E = −2. Starting above pi would
descend toward 2pi instead — same state, next turn of the dial.
And starting exactly at pi, the gradient is 0 at the *worst*
energy: the optimiser is stuck on a maximum and cannot tell from
the gradient alone. That dependence on the starting point is
real, and it is the first thing that makes variational
algorithms interesting rather than automatic.

Here the energy is computed exactly from probabilities, so the
loop converges cleanly. On hardware every E is a shot estimate
with noise, and the same loop has to be robust to that. The
structure — ansatz circuit, expectation value, parameter-shift
gradient, classical update — is exactly what VQE and QAOA run.

## Try this

1. `try1.json` — theta = pi/2. ⟨Z⟩ is 0 on both qubits and
   E = 0, halfway up the hill: the gradient is at its steepest
   here. How many iterations does Optimize need from pi/2
   compared with theta = 1.0?
2. `try2.json` — theta = pi, the worst energy, E = +2 — but the
   gradient is exactly 0 there. Optimize stops immediately,
   convinced it has converged. What extra information would a
   real optimiser need to escape?
3. `try3.json` — theta = 1 + pi/2, one of the two shift points
   for the main circuit. Its energy, with the other shift point
   at 1 − pi/2, gives the gradient at theta = 1.0 exactly.
   Compute both energies from the probabilities and check the
   gradient against 2sin(1.0) ≈ 1.6829.
