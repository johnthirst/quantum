# 6. Interference

## Idea

Amplitudes can be negative, and when two paths lead to the same outcome their amplitudes add — including cancelling out. This is interference, and it is how quantum algorithms steer probability toward right answers and away from wrong ones.

## Circuit

`circuit.json` applies `h` twice to one qubit.

## Predict

One `h` makes a fair coin. What does a second `h` do? A common first guess is "still 50/50", or "back to `0`, but only probably". Commit to a prediction, with probabilities, before running it.

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/06_interference/circuit.json
./qsim lessons/06_interference/circuit.json --amplitudes
```

## Why

The result is `0` with probability 1. The first `h` makes (|0> + |1>) / sqrt(2). The second `h` sends |0> to (|0> + |1>) / sqrt(2) and |1> to (|0> - |1>) / sqrt(2). Adding those, the |1> amplitudes cancel exactly and the |0> amplitudes reinforce. A classical coin flip cannot un-flip itself; amplitudes can, because they carry signs.

## Try this

Each of these puts a phase gate between the two `h` gates. Predict each one before running it — and use `--amplitudes` when the probabilities alone do not tell the story.

1. `try1.json` — `z` in the middle. `z` flips the sign of the |1> amplitude.
2. `try2.json` — `s` in the middle. `s` multiplies the |1> amplitude by i, a quarter-turn of phase.
3. `try3.json` — `t` in the middle, an eighth-turn of phase. The cancellation is only partial this time. Can you see why the probabilities come out uneven but not extreme?
