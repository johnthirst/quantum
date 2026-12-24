# 4. Dice

## Idea

One `h` gate is a coin flip. Three of them, on three qubits, give eight equally likely outcomes — a fair eight-sided die. A fair six-sided die is more awkward, and the awkwardness is the lesson.

## Circuit

`circuit.json` applies `h` to each of three qubits. Read the result as a binary number, remembering qubit 0 is the rightmost character: `000` is 0, `001` is 1, up to `111` is 7.

## Predict

How many outcomes will there be, and with what probability each? Now the harder question: can you get a fair six-sided die (1 to 6, equally likely) out of this circuit just by relabelling outcomes? What goes wrong?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/04_dice/circuit.json
./qsim lessons/04_dice/circuit.json --shots 1000 --seed 42
```

## Why

Eight outcomes, 1/8 each. Six does not divide eight, so no relabelling of eight equally likely outcomes can give six equally likely ones: some faces would have to be twice as likely as others. The standard fix is rejection: roll, and if you get 6 or 7 (`110` or `111`), throw that roll away and roll again. Each accepted face then has probability (1/8) / (6/8) = 1/6, at the cost of about 1.33 rolls per accepted throw.

Notice what the circuit cannot do: there is no measurement in the middle of a circuit and no "roll again" instruction, so the discarding happens outside the circuit, in how you read the results. That boundary — quantum circuit inside, classical decisions outside — will keep coming back.

## Try this

1. `try1.json` — two qubits with `h` on each. A fair die with how many sides?
2. `try2.json` — qubit 0 gets `ry` with rotation 1.0 radian instead of `h` (lesson 7 explains rotations; for now it is a biased coin). Which outcomes got more likely, and which less?
3. `try3.json` — qubit 2 gets `ry` with rotation 2.0. Predict which half of the outcomes, `0xx` or `1xx`, carries more probability before you run it.
