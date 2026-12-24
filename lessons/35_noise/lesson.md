# 35. Noise: why real hardware is hard

## Idea

Every circuit so far ran on a perfect machine. Real qubits are
not perfect: gates are slightly wrong, qubits leak their state
into the environment, and measurement itself misreports. This
lesson adds the lab's noise model — a lab extension that IonQ's
API does not accept, and not a model of any particular machine.
After every one-qubit gate the qubit is depolarized with
probability 0.01, after every two-qubit gate the pair is
depolarized with probability 0.02. Depolarizing means: with
probability p, the state is replaced by complete randomness
(the maximally mixed state) on those qubits.

The victim is the GHZ state from lesson 10. Its fidelity — how
close the noisy state is to the ideal GHZ state, 1 for perfect —
falls as qubits and gates are added, because every gate is
another chance to be randomized, and a GHZ state is ruined by
damage to any one of its qubits.

## Circuit

`circuit.json` builds a 4-qubit GHZ state (Hadamard, then a CNOT
ladder) under global noise: `"depolarizing_1q": 0.01` and
`"depolarizing_2q": 0.02` in the `"noise"` object. The output is
the exact probability of every basis state, noise included.

## Predict

Ideally only `0000` and `1111` appear, 0.5 each. With noise,
what happens to those two probabilities, and where does the
missing probability go?

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/35_noise/circuit.json
./qsim lessons/35_noise/try2.json
```

## Why

`0000` and `1111` drop to about 0.4803 each — together 0.9606
instead of 1 — and the missing 0.0394 is smeared over the other
fourteen states. The fidelity of the noisy state to the ideal
GHZ state is 0.9462. Note the fidelity is *below* the
all-equal probability 0.9606: fidelity also notices that the
phase coherence between `0000` and `1111` has been damaged,
which probabilities alone cannot see.

The try-this circuits shrink and grow the state at the same
noise rates. GHZ-2 (try 1) keeps fidelity 0.9801 and all-equal
probability 0.9900. GHZ-6 (try 2) is down to fidelity 0.9135
and all-equal 0.9320. Same gates, same error rates — more
qubits, more gates, more chances to fail. That compounding is
the central engineering problem of quantum computing, and it is
why error correction (lessons 20 and 36) exists.

Try 3 isolates readout error: perfect gates, but each recorded
bit flips with probability 0.05. The state itself is a perfect
GHZ state; only the *record* is wrong. All-equal recorded
outcomes fall to 0.8145 — a much bigger drop than the gate
noise caused, from measurement alone. When you read a hardware
result, some of the "wrong" answers were right until the
detector misreported them.

What this model leaves out, honestly: real devices have T1
relaxation (excited qubits decay toward |0>, an asymmetric
error), T2 dephasing (phase coherence fades with time, even
while idle), crosstalk (gates disturb neighbouring qubits),
leakage, and calibration drift. None of that is modelled
here, and the numbers above are this lab's numbers, not any
machine's. IonQ's named noise models are rejected by the
engine ("not emulated") rather than approximated.

## Try this

1. `try1.json` — GHZ-2 at the same noise rates. Fidelity
   0.9801, all-equal probability 0.9900.
2. `try2.json` — GHZ-6 at the same noise rates. Fidelity
   0.9135, all-equal probability 0.9320.
3. `try3.json` — GHZ-4 with readout error 0.05 only.
   All-equal recorded outcomes 0.8145.
