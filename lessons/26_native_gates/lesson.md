# 26. Running on real hardware: native gates

## Idea

Every circuit so far used the textbook gates — `h`, `cnot`, `rz` — which IonQ calls the QIS gateset. Real trapped-ion hardware does not run those gates directly. It runs its own small set of physical operations, the native gates, and a compiler normally translates your circuit into them before it reaches the machine. This lesson writes two familiar circuits directly in native gates, the way the hardware would see them.

There are three native gates here. `gpi` is a half-turn (a flip) around an axis in the equatorial plane of the Bloch sphere, chosen by a `phase`. `gpi2` is a quarter-turn around such an axis. `ms`, the Mølmer–Sørensen gate, entangles two ions at once, with a phase for each and an optional `angle` saying how strongly it entangles. Native parameters are measured in **turns**, not radians: 1 turn is 2π radians, so a phase of 0.25 is a quarter turn. One circuit uses one gateset — mixing native and QIS gates is an error, here and on IonQ's service.

## Circuit

`circuit.json` is the Bell state from lesson 8, in native gates. It is a single `ms` gate on qubits 0 and 1 with both phases 0 and no `angle` field, which means the default angle of 0.25 turns — fully entangling. Compare that with the QIS version's `h` plus `cnot`: the hardware's entangling operation, applied to `|00>`, lands directly on an entangled state.

## Predict

What probabilities will `00`, `01`, `10` and `11` have? And if you look at the amplitudes, will they match lesson 8's Bell state exactly, or differ by a phase?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/26_native_gates/circuit.json
./qsim lessons/26_native_gates/circuit.json --amplitudes
```

## Why

The probabilities are lesson 8's: `00` and `11`, half each, never `01` or `10`. The amplitudes differ by a phase — `11` carries a factor of -i — because the MS gate is not the same operation as `h` plus `cnot`, it just reaches an equally entangled state by a different route. That is the general story: the compiler's job is to find a native-gate circuit with the same effect as yours, phases and all, and it is usually better at that job than hand-writing native gates, which is why native submission is an advanced feature that bypasses IonQ's optimiser entirely.

Two honest caveats. First, this simulator still simulates: submitting to real hardware would add noise, and the probabilities would come back as shot counts close to — not exactly — 50/50. Second, IonQ's Forte systems use a `zz` entangling gate instead of `ms`; this simulator implements `ms` and rejects `zz` rather than guessing at it.

## Try this

1. `try1.json` — the coin flip from lesson 2, as a single `gpi2` with phase 0.25 turns. Predict the probabilities and amplitudes before running.
2. `try2.json` — the Bell circuit with `angle` 0.125, half the fully-entangling value. How entangled is the result now?
3. `try3.json` — `gpi` with phase 0.25 on one qubit. Which QIS gate is this equivalent to, and what amplitude does it produce?
