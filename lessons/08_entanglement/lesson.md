# 8. Entanglement

## Idea

The `cnot` gate flips its target qubit only if its control qubit is `1`. On its own that is just a conditional flip. Combined with a superposition, it produces entanglement: a state of two qubits that cannot be described as two separate single-qubit states.

## Circuit

`circuit.json` applies `h` to qubit 0, then `cnot` with control 0 and target 1. This makes a Bell state, the most famous entangled state there is.

## Predict

After the `h`, qubit 0 is a coin flip and qubit 1 is still `0`. Then `cnot` flips qubit 1 whenever qubit 0 is `1`. Which bitstrings do you expect, and with what probabilities? Will `01` or `10` ever appear?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/08_entanglement/circuit.json
./qsim lessons/08_entanglement/circuit.json --shots 1000 --seed 42
```

## Why

Only `00` and `11` appear, half the time each. The two qubits always agree, even though neither one individually is anything but a coin flip. There is no way to say "qubit 0 is in such-and-such a state" on its own — only the pair has a definite description. That is entanglement, and it is the resource most quantum algorithms spend.

## Try this

1. `try1.json` — swap the control and target of the `cnot`, keeping the `h` on qubit 0. Does entanglement still happen? Why, or why not?
2. `try2.json` — flip qubit 1 with `x` before the lesson circuit. The qubits are still perfectly correlated — but how?
3. `try3.json` — `h` on both qubits before the `cnot`. Predict first: how many bitstrings, and are any of them missing?
