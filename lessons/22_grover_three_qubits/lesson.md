# 22. Grover (3 qubits): how many rounds?

## Idea

Three qubits, eight items, one marked. Each Grover round (oracle, then diffusion) rotates the state a fixed step toward the marked item. Too few rounds and you have not arrived; too many and you rotate past it and the probability falls again. Choosing the number of rounds is part of the algorithm.

## Circuit

`circuit.json` searches for `111`: the oracle is a CCZ gate (a `z` on qubit 2 with controls 0 and 1), which flips the sign of `111` only. Diffusion is the three-qubit version of lesson 21's reflection. The circuit does two rounds.

## Predict

Starting from 1/8, what probability will `111` have after two rounds — near a half, near 1, or somewhere else? And will three rounds be better or worse?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/22_grover_three_qubits/circuit.json
./qsim lessons/22_grover_three_qubits/circuit.json --shots 1000 --seed 42
```

## Why

After two rounds `111` has probability about 0.945 — not certainty, but you would find it almost every time, using the oracle twice instead of checking up to eight items. The best number of rounds is about (pi/4) times the square root of the number of items: for eight items that is about 2.2, so two rounds. One round gives about 0.78, and a third round overshoots to about 0.33. Grover's algorithm is a rotation, not a ratchet.

## Try this

1. `try1.json` — one round only. Check the probability against the prediction above.
2. `try2.json` — three rounds. Confirm the overshoot.
3. `try3.json` — search for `101` instead, two rounds. The oracle wraps the CCZ in `x` gates on qubit 1. Which outcome should dominate?
