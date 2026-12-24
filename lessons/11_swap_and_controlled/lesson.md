# 11. Swap and controlled gates

## Idea

Two new tools. `swap` exchanges the states of two qubits; in the JSON it is the one gate that takes a `targets` list instead of a single `target`. And any one-qubit gate can be made conditional by adding a `control` qubit: it applies only when the control is `1`. A `z` gate with a control is the CZ gate — there is no separate `cz` name in this format, which is worth knowing before you go looking for one.

## Circuit

`circuit.json` flips qubit 0 to `1`, then swaps qubits 0 and 1.

## Predict

Qubit 0 starts as `1` and qubit 1 as `0`. After the swap, which bitstring do you expect — and remember qubit 0 is the rightmost character.

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/11_swap_and_controlled/circuit.json
./qsim lessons/11_swap_and_controlled/circuit.json --qubit-probabilities
```

## Why

The result is `10` for certain: the `1` moved to qubit 1. Swap sounds trivial, but it is how you move quantum information around a register, and the quantum Fourier transform in lesson 23 needs it to put its output qubits in the right order. Note that swap cannot itself be controlled in this format — the simulator rejects that rather than inventing an encoding.

Controlled gates are the general mechanism behind `cnot` (controlled `x`), CZ (controlled `z`), and, with a `controls` list, the Toffoli gate next lesson.

## Try this

1. `try1.json` — `h` on both qubits, then CZ (a `z` on qubit 1 with control 0). Probabilities are uniform; look at the amplitudes and find the one sign that changed.
2. `try2.json` — `h` on qubit 1, then `cnot` with control 0. Qubit 0 is `0`, so what does the `cnot` do?
3. `try3.json` — prepare the biased qubit from lesson 7 on qubit 0, then swap. Use per-qubit probabilities to check where the bias ended up.
