# 17. Bernstein-Vazirani

## Idea

A black box computes f(x) = s . x (mod 2) — the parity of the bits where a hidden string s has 1s. Classically, learning the three-bit string s takes three queries, one per bit. The quantum algorithm learns all of s in one query, and the answer is sitting in the measurement outcome, readable directly.

## Circuit

Qubits 0, 1 and 2 are the input; qubit 3 is the ancilla, prepared as before. The oracle is a `cnot` into the ancilla from each input qubit where s has a 1. In `circuit.json` s is `101` (reading qubits 2, 1, 0), so there are `cnot` gates from qubits 0 and 2. Hadamards before and after, as usual.

## Predict

If the algorithm works, the input qubits should measure exactly s. What do you expect for qubits 2, 1 and 0? (Qubit 3 is the ancilla; ignore it.)

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/17_bernstein_vazirani/circuit.json
```

## Why

The input qubits measure `101` — the hidden string itself. (The ancilla on the left is a coin flip; the full outcomes are `0101` and `1101`.) Phase kickback wrote a phase of (-1)^(s . x) onto each input branch, and the final Hadamards turned that pattern of phases into the single outcome s. It is the same trick as Deutsch-Jozsa, but here the oracle's structure means the interference peak lands on a specific, informative string instead of merely "not all zeros".

## Try this

1. `try1.json` — hidden string `010`. Predict the outcome, then check.
2. `try2.json` — hidden string `111`.
3. `try3.json` — hidden string `000` (the oracle does nothing). What does the algorithm report?
