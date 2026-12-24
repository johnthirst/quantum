# 16. Deutsch-Jozsa

## Idea

Deutsch's idea scaled up. Now f takes two bits and is promised to be either constant or balanced (half the outputs 0, half 1). Classically, in the worst case, you might need three evaluations to be sure. The quantum algorithm still needs one query, however many input bits there are.

## Circuit

Qubits 0 and 1 are the input, qubit 2 is the ancilla, prepared as in lesson 15. The oracle for f = x0 xor x1 is two `cnot` gates into the ancilla, one from each input qubit. Hadamards on the input qubits before and after the oracle complete the algorithm.

## Predict

f = x0 xor x1 is balanced. The rule is: input qubits measure all zeros if f is constant, and anything else if f is balanced. Which outcome do you expect here, exactly?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/16_deutsch_jozsa/circuit.json
./qsim lessons/16_deutsch_jozsa/circuit.json --qubit-probabilities
```

## Why

The input qubits measure `11` — not all zeros, so f is balanced, learned from one query. (The ancilla, the leftmost character, is a coin flip either way; ignore it.) For this particular f the answer is a single definite outcome; for a general balanced f the outcome is some non-zero string, and the guarantee is only that it is never `00`.

The honest caveat, as in lesson 15: the oracle is given. The algorithm's saving is in queries to the oracle, which matters when the oracle is expensive or is itself a physical process.

## Try this

1. `try1.json` — constant oracle f = 0. Predict the input qubits.
2. `try2.json` — balanced oracle f = x0 (it ignores x1). Which input outcome appears?
3. `try3.json` — balanced oracle f = x0 xor x1 xor 1. Compare with the main circuit: what changed, and what did not?
