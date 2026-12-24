# 2. Coin flip

## Idea

The `h` gate (Hadamard) puts a qubit into a superposition: a genuine mixture of `0` and `1`, not just ignorance about which one it is. Measuring it is like flipping a fair coin.

## Circuit

`circuit.json` applies `h` to one qubit.

## Predict

What probabilities do you expect? And if you measured this circuit 1000 times, roughly how many `0`s and how many `1`s would you get? Exactly half and half?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/02_coin_flip/circuit.json
./qsim lessons/02_coin_flip/circuit.json --shots 1000 --seed 42
```

The first command prints exact probabilities. The second simulates 1000 measurements ("shots") and prints counts. The seed makes the sampling reproducible: the same seed gives the same counts on every computer. Try a different seed and watch the counts move.

## Why

After `h`, the qubit is in the state (|0> + |1>) / sqrt(2). Each outcome has probability (1/sqrt(2))^2 = 1/2. The shot counts land near 500/500 but almost never exactly on it — that wobble is what real sampling looks like, and it shrinks (relatively) as you take more shots.

## Try this

1. `try1.json` — `h` on qubit 1 of two qubits. Which two bitstrings appear?
2. `try2.json` — `x` first, then `h`. The probabilities are the same as the lesson circuit. Run it with `--amplitudes` and compare with the lesson circuit's amplitudes. Something differs — what?
3. `try3.json` — `h`, then `z`. Again check the amplitudes, not just the probabilities.

Amplitudes are the numbers behind the probabilities: each probability is the squared size of an amplitude, and the sign (or phase) of an amplitude is invisible until a later gate makes amplitudes interfere. That is lesson 6.
