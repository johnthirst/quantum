# 25. Shor factoring 15

## Idea

Shor's algorithm factors a number N by finding the period of a^x modulo N, using phase estimation, and then doing ordinary arithmetic with the period. This is the smallest honest version: N = 15, base a = 2. The powers of 2 modulo 15 cycle 1, 2, 4, 8, 1, ... with period r = 4. From r, the factors come from gcd(2^(r/2) - 1, 15) = gcd(3, 15) = 3 and gcd(2^(r/2) + 1, 15) = gcd(5, 15) = 5.

## Circuit

Qubits 0, 1 and 2 are the counting register, qubits 3 to 6 are the work register holding a number modulo 15 (qubit 3 least significant), starting at 1. This is phase estimation (lesson 24) where U multiplies the work register by 2 modulo 15. The controlled multiplications are built from this engine's gates: multiplying by 2 or 4 modulo 15 is a cyclic shift of the four work bits, and a controlled shift is a chain of controlled swaps, each built from `cnot` and Toffoli gates. Counting qubit 0 controls multiply-by-2, qubit 1 controls multiply-by-4, and qubit 2 would control multiply-by-16, which is multiply-by-1 modulo 15, so it needs no gates. The inverse QFT finishes the circuit.

## Predict

The period is 4, so the phases are multiples of 1/4, and three counting qubits represent eighths. Which counting outcomes should appear? (Ignore the work register for the prediction; check it afterwards.)

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/25_shor_15/circuit.json
./qsim lessons/25_shor_15/circuit.json --qubit-probabilities
./qsim lessons/25_shor_15/circuit.json --shots 1000 --seed 42
```

## Why

The counting register measures 0, 2, 4 or 6 (in eighths: 0, 1/4, 1/2, 3/4), each with probability 1/4. Qubit 0 of the counting register is always 0, which is the tell-tale sign. Suppose you measure 2: that says the phase is 2/8 = 1/4, and continued fractions (here just reducing the fraction) gives a denominator of 4 — the period. Measuring 6 gives 6/8 = 3/4, denominator 4 again. Measuring 4 gives 1/2, denominator 2, which is a divisor of the period; measuring 0 tells you nothing and you run again. From r = 4, the gcd arithmetic above gives the factors 3 and 5.

Be honest about the scale: this circuit is compiled for 15 and for a = 2, with the modular multiplication simplified into bit shifts, which only works because 15 is one less than a power of two. A general Shor circuit needs a real modular-multiplication circuit and many more qubits. But the structure — counting register, controlled powers, inverse QFT, classical post-processing — is exactly the real algorithm.

## Try this

1. `try1.json` — base a = 4. Its powers modulo 15 cycle 1, 4, 1, 4, ... with period 2. Predict the counting outcomes.
2. `try2.json` — base a = 7, period 4 again, but the multiplication circuits are different (7 is -8 modulo 15, so the circuit shifts and complements). Do the counting outcomes match the main circuit?
3. `try3.json` — no modular multiplication at all. What does the counting register say, and why is that the "learned nothing" outcome?
