# 7. Rotations and the Bloch sphere

## Idea

The gates so far were fixed moves. Rotation gates take an angle: `ry` with a `rotation` field (in radians) turns the qubit by that angle around the y-axis of the Bloch sphere, the sphere whose north pole is `|0>` and south pole is `|1>`. `rx` and `rz` turn around the x- and z-axes. A rotation by pi is a flip; by pi/2 from `|0>` is a coin flip; by anything else is a biased coin you can dial.

## Circuit

`circuit.json` applies `ry` with rotation 1.0 radian (about 57 degrees) to one qubit.

## Predict

The probability of `1` after `ry` by angle theta is sin^2(theta/2). For theta = 1.0, is that more or less than a half? Roughly how much?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/07_rotations/circuit.json
./qsim lessons/07_rotations/circuit.json --amplitudes
```

## Why

sin^2(0.5) is about 0.23, so `1` comes up about 23% of the time and `0` about 77%. The amplitudes are cos(0.5) and sin(0.5) — real numbers, because a y-rotation from `|0>` stays in the plane of the sphere that contains both poles and the `h` state.

This dial is how you prepare a state with known, uneven probabilities — teleportation in lesson 19 uses exactly this circuit as its input, so you can check whether the state that arrives has the same 77/23 split.

## Try this

1. `try1.json` — `ry` by pi/2. You have seen these probabilities before; which gate gives them?
2. `try2.json` — `ry` by pi. A full half-turn: where does the qubit end up?
3. `try3.json` — `rx` by pi/2 instead. Same probabilities as try 1, but look at the amplitudes: what is different, and which axis did the qubit turn around to get there?
