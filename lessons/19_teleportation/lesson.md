# 19. Teleportation

## Idea

Teleportation moves a qubit's state from Alice to Bob using a shared Bell pair and two classical bits — the original is destroyed in the process, so nothing is copied and nothing travels faster than the classical message. This is the textbook version: Alice measures partway through, sends Bob two classical bits, and Bob applies a correction depending on the results. Measurement, classical bits and conditioned gates are lab extensions that IonQ's API does not accept; the deferred-measurement form that needs none of them is try-this 4.

## Circuit

Qubit 0 holds the state to teleport: `ry` by 1.0 radian, the biased state from lesson 7 (about 77% `0`, 23% `1`). Qubits 1 and 2 are the Bell pair (`h` on qubit 1, `cnot` to qubit 2); think of qubit 1 as Alice's half and qubit 2 as Bob's. Then `cnot` from qubit 0 to qubit 1 and `h` on qubit 0 set up Alice's Bell measurement, and two `measure` gates write the outcomes into classical bits c0 and c1. Bob's corrections are conditioned on those bits: `x` on qubit 2 if c1 is 1, `z` on qubit 2 if c0 is 1.

Output lines are `<clbits> <qubits> <probability>`: the classical record c1 c0 first, then q2 q1 q0.

## Predict

The two classical bits are measurement outcomes. How likely is each of the four records? And if teleportation works, what should qubit 2's own probabilities be at the end, for every record?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/19_teleportation/circuit.json
./qsim lessons/19_teleportation/circuit.json --qubit-probabilities
```

## Why

Each classical record occurs with probability 0.25 — Alice's outcomes are completely random and carry no information about the teleported state, which is why the classical message alone reveals nothing. Yet conditioned on any record, qubit 2 has the 77/23 split the input started with (P(1) = 0.2298), because Bob's correction, chosen by the record, undoes whichever twist that outcome imposed. Alice's original is gone: qubits 0 and 1 end in whatever basis state she measured.

Try-this 4 is the deferred-measurement form: no measurement, corrections applied coherently by a `cnot` and a CZ conditioned on the qubits themselves. It agrees with the real protocol on Bob's qubit — same 77/23 — which is the deferred-measurement principle: measuring later (or never) does not change the statistics of everything else. The real protocol needs the measurement, because Alice and Bob are in different places and only classical bits can travel between them.

## Try this

1. `try1.json` — teleport `|1>` instead, real measurement. What should qubit 2 measure, for each record?
2. `try2.json` — teleport a phase state (`h` then `s` on qubit 0, so probabilities alone cannot tell you it arrived), then undo it on qubit 2 with `rz` by -pi/2 and `h`. If the phase arrived intact, qubit 2 measures `0` for certain.
3. `try3.json` — the main circuit with Bob's corrections removed. What are qubit 2's probabilities now, and what does that tell you about which gates do the work?
4. `try4.json` — the deferred-measurement form. Compare qubit 2's marginal with the main circuit: they agree exactly.
