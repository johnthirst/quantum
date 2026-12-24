# 32. BB84: eavesdropping leaves fingerprints

## Idea

Quantum key distribution lets two people, Alice and Bob, grow a
shared secret key over a channel an eavesdropper, Eve, can listen
to — and detect her if she does. The original protocol, BB84
(Bennett and Brassard, 1984), rests on one fact from lesson 2:
measuring a qubit in the wrong basis randomises it.

Alice sends each bit in a randomly chosen basis: Z basis
(|0>, |1>) or X basis (|+>, |->). Bob measures each qubit in a
randomly chosen basis. Afterwards they compare *bases* over a
public channel — never the bits — and keep only the rounds where
their bases matched. That kept subset is the sifted key. Eve,
intercepting, must also guess a basis. Half the time she guesses
wrong, measures a randomised bit, and resends a state that is
wrong in Alice's basis half of *those* times. In the sifted key
that shows up as a 25% error rate — far above the near-zero rate
of an untouched channel. Alice and Bob sacrifice a sample of the
key to measure the error rate; too high, and they throw the key
away and start over.

## Circuit

`circuit.json` is one sifted round with matching bases. Alice
prepares |+> (bit 0 in the X basis) with a Hadamard; Bob measures
in the X basis, which means a second Hadamard and then a real
`measure` gate writing his bit into classical bit c0. Measurement
and classical bits are lab extensions that IonQ's API does not
accept.

One honesty note: each circuit here is still one frozen case of
the protocol, with Alice's and Bob's basis choices baked in as
gates. The measurement is real now, but the classical
communication between rounds — comparing bases, sifting,
sacrificing a sample — happens outside the circuit, in the
protocol around it.

## Predict

Alice sent |+> and Bob measures in the X basis. What does he get,
and with what probability? What if his basis had been Z instead?

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/32_bb84/circuit.json
./qsim lessons/32_bb84/try2.json
```

## Why

Outcome `0` with probability 1: matching bases give Bob Alice's
bit exactly. That certainty is what the sifted key is built from.

Why can't Eve do better — measure gently, copy the qubit, send
the original on? Try this 3 is the copying attempt: a CNOT from
Alice's |+> onto a blank qubit. A true copy would be |+>|+>, all
four outcomes at 0.25 each. The CNOT instead makes a Bell state,
`00` and `11` at 0.5 each — entangled, not copied. This is the
no-cloning theorem in circuit form: basis states copy fine
(try it with |0> or |1> and no Hadamard), superpositions do not.
Eve cannot keep a spare, so every look she takes disturbs the
original, and the disturbance is measurable. That is the whole
security argument in one circuit.

## Try this

1. `try1.json` — mismatched bases: Alice sends |+>, Bob measures
   in Z. Outcomes `0` and `1` at 0.5 each — pure noise, which is
   why those rounds are discarded in sifting rather than kept as
   key.
2. `try2.json` — Eve intercept-resend, with real measurement.
   Qubit 0 is Alice's |+>; qubit 2 is Eve's basis coin, measured
   into c1 (0 = measure in Z, wrong; 1 = measure in X, right).
   If c1 is 1 a conditioned Hadamard rotates qubit 0 into the X
   basis; Eve measures it into c0, rotates back if needed, and
   resends. The last Hadamard is Bob measuring in X. Output
   lines are `<clbits> <qubits>`: record c1 c0, then q2 q1 q0.
   `10 100` has probability 0.5: Eve guessed right, Bob's bit
   (rightmost) is 0, correct. The other four outcomes, 0.125
   each, are Eve guessing wrong — and in half of them Bob's bit
   is 1, wrong. Total error probability for Bob: 0.25. That is
   the 25% quantum bit error rate that gives Eve away. (Real
   protocols then run error correction and privacy amplification
   to distil a shorter key Eve knows nothing about, even from
   the rounds she guessed right.)
3. `try3.json` — the no-cloning attempt described above. Then
   remove the Hadamard and confirm basis states *do* copy; the
   theorem is specifically about unknown superpositions.

Practical QKD is distance- and noise-limited: photons are lost in
fibre, detectors are imperfect, and deployed systems reach tens
to hundreds of kilometres, not intercontinental spans without
trusted relays or future quantum repeaters. And note the other
defence, which is purely classical: post-quantum cryptography
such as lattice-based Kyber is ordinary mathematics that Shor's
algorithm (lesson 25) does not break. QKD and post-quantum
algorithms answer the same threat from opposite directions —
physics versus harder maths — and real systems increasingly use
both.
