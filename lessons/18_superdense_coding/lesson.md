# 18. Superdense coding

## Idea

Alice and Bob share a Bell pair, one qubit each. Alice wants to send Bob two classical bits, but she can only send him her one qubit. Superdense coding says that is enough: depending on the two bits, Alice applies one of four operations to her qubit alone, sends it, and Bob — now holding both qubits — can tell which operation she chose. Two bits, one qubit sent, entanglement doing the rest.

## Circuit

Qubit 0 is Alice's, qubit 1 is Bob's. The first two gates make the Bell pair Phi+. Then Alice encodes the message `11` by applying `x` then `z` to her qubit. The last two gates are Bob's decoding: `cnot` from qubit 0 to qubit 1, then `h` on qubit 0. (In a real protocol Alice would measure nothing and the qubit would travel; here the whole thing is one circuit, which is the deferred-measurement form.)

The encoding table is: `00` do nothing, `01` apply `z`, `10` apply `x`, `11` apply `x` then `z`.

## Predict

After Bob's decoding, what bitstring should appear if the message `11` arrived intact?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/18_superdense_coding/circuit.json
```

## Why

The outcome is `11` for certain: the message, recovered. Alice's four possible operations turn the shared Bell pair into the four different Bell states from lesson 9, and Bob's decoding circuit maps those four states to the four two-bit outcomes. No information travelled faster than the qubit Alice sent — Bob could learn nothing until it arrived — but the pre-shared entanglement doubled what that one qubit could carry.

## Try this

1. `try1.json` — Alice applies `x` only. Which message does Bob read?
2. `try2.json` — Alice applies `z` only. Which message does Bob read?
3. `try3.json` — send `00` (Alice does nothing). Predict each outcome from the encoding table before running.
