# 20. Bit-flip error correction

## Idea

Quantum states are fragile, and you cannot just copy a qubit three times as a backup — copying an unknown state is impossible. The three-qubit bit-flip code instead spreads one qubit's state across three qubits in an entangled way: alpha|0> + beta|1> becomes alpha|000> + beta|111>. If any one qubit flips, the pattern of disagreements reveals which one, without measuring (and destroying) the state itself.

Here the syndrome is really measured, into classical bits, and the correction is conditioned on the result. Measurement and conditioned gates are lab extensions that IonQ's API does not accept.

## Circuit

Qubit 0 starts in the `ry` by 1.0 state from lesson 7. Two `cnot` gates encode it into qubits 0, 1 and 2. Then an `x` gate on qubit 1 plays the role of an error — a bit flip that happens to one qubit. Qubits 3 and 4 are syndrome qubits: `cnot` gates write q0 xor q1 into qubit 3 and q1 xor q2 into qubit 4. Two `measure` gates record them into classical bits c0 and c1, and three conditional `x` gates flip back whichever code qubit the syndrome incriminates. (Each gate takes one classical condition, so the syndrome qubit itself serves as the second control.)

The syndrome table (c1, c0) is: `00` no error, `01` error on qubit 0, `11` error on qubit 1, `10` error on qubit 2.

Output lines are `<clbits> <qubits> <probability>`.

## Predict

Qubit 1 was flipped. What syndrome do you expect in the classical record, and after correction, what should each code qubit's probabilities be? Compare with the 77/23 split the state started with.

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/20_error_correction/circuit.json
./qsim lessons/20_error_correction/circuit.json --qubit-probabilities
```

## Why

The record reads `11`, incriminating qubit 1, the conditional correction flips it back, and each code qubit returns to the original 77/23 split: outcomes `11 11000` at 0.7702 and `11 11111` at 0.2298. The state was repaired without ever being measured — only the syndrome was.

Try-this 4 makes the error statistical instead of staged: each data qubit flips with probability 0.1 (the `bit_flip` channel), starting from |0>. The code fails only when two or three qubits flip, with probability 3p^2 - 2p^3 = 0.028 for p = 0.1, against 0.1 for an unprotected qubit. Check the output: each data qubit ends at P(1) = 0.028 exactly. That formula is the whole promise of error correction in one line — and lesson 36 shows what happens when the syndrome machinery itself is noisy.

Be clear about the limits: this code fixes bit flips. It does nothing for a phase flip (try 3), and two flips defeat it — the syndrome then points at the wrong qubit. Real quantum error correction needs codes that handle both kinds of error, which is why it is a whole field and not a lesson.

## Try this

1. `try1.json` — no error at all. What syndrome appears, and do the corrections do any harm?
2. `try2.json` — the error flips qubit 2 instead. Predict the syndrome from the table.
3. `try3.json` — a phase flip (`z` on qubit 1) instead of a bit flip. The syndrome says nothing is wrong. What happened to the state?
4. `try4.json` — `bit_flip` with p = 0.1 on each data qubit, input |0>. Verify the logical error rate 3p^2 - 2p^3 = 0.028 in the output.
