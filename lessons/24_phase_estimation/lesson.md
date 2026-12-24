# 24. Phase estimation

## Idea

Many quantum algorithms boil down to this: a unitary operation U has an eigenstate, U|psi> = exp(2*pi*i*phi)|psi>, and you want the phase phi. Phase estimation reads phi out into a register of counting qubits, using controlled-U gates, phase kickback, and the inverse QFT. Shor's algorithm is phase estimation where U is modular multiplication.

## Circuit

Qubit 3 is the eigenstate, prepared as |1>. The operation U here is a phase gate that multiplies |1> by exp(2*pi*i*3/8), so phi = 3/8; it is applied as controlled `rz` rotations from each counting qubit, with the angle doubling each time (controlled-U, controlled-U^2, controlled-U^4). Qubits 0, 1 and 2 are the counting register: Hadamards, the controlled rotations, then the inverse QFT from lesson 23.

## Predict

Three counting qubits can represent eighths. Phi is exactly 3/8, so what should the counting register measure? Remember qubit 0 is the least significant bit, and ignore qubit 3.

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/24_phase_estimation/circuit.json
./qsim lessons/24_phase_estimation/circuit.json --qubit-probabilities
```

## Why

The counting register measures `011` — the number 3, meaning phi = 3/8, exactly. Each counting qubit kicked back a phase proportional to its bit weight, writing phi into the phases of the register exactly as the QFT writes x into a phase ramp, and the inverse QFT converted that ramp back into a number. Qubit 3 is untouched, still `1`: kickback again.

With more counting qubits you get more bits of phi. When phi does not fit exactly in the available bits, the answer spreads over nearby values, with the closest ones most likely — try 3 shows that.

## Try this

1. `try1.json` — phi = 1/2. Predict the counting register.
2. `try2.json` — phi = 0 (U does nothing). Predict the counting register.
3. `try3.json` — phi = 1/3, which does not fit in eighths. Which counting outcome is most likely, and how likely is it?
