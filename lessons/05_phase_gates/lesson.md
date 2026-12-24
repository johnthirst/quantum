# 5. Phase gates

## Idea

Some gates change nothing you can measure directly, and everything about what happens next. The phase gates `z`, `s` and `t` multiply the `|1>` amplitude by -1, by i, and by exp(i*pi/4) respectively, and leave `|0>` alone. Probabilities are squared sizes of amplitudes, so a phase alone is invisible — until a later gate makes amplitudes interfere.

## Circuit

`circuit.json` flips the qubit to `|1>` with `x`, then applies `s`.

## Predict

What probability will you see? And if you look at the amplitudes, what will the `|1>` amplitude be — 1, -1, i, or something else?

## Run

Press **Run** in the web lab (tick the amplitudes box), or run the same circuit from the command line:

```
./qsim lessons/05_phase_gates/circuit.json
./qsim lessons/05_phase_gates/circuit.json --amplitudes
```

## Why

The probability of `1` is still 100%, but the amplitude is i, not 1. Nothing measurable changed, because there is only one outcome and its probability is the squared size of i, which is 1. Phase only becomes visible when two amplitudes can add or cancel — that is interference, next lesson.

Think of phase as the direction of an arrow attached to each outcome. Measurement sees the length of the arrow. Interference adds arrows head-to-tail, so directions matter.

## Try this

1. `try1.json` — `h`, then `z`. Probabilities first, then amplitudes: which amplitude changed sign?
2. `try2.json` — `h`, then `t`. The `t` gate turns the `|1>` arrow by an eighth of a full turn. Check the amplitude's real and imaginary parts.
3. `try3.json` — `h`, `s`, `h`. Now the second `h` makes the amplitudes interfere. Predict the probabilities before running: still 50/50, or not?
