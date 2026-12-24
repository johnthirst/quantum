# 23. The quantum Fourier transform

## Idea

The quantum Fourier transform (QFT) is the quantum version of the discrete Fourier transform: it turns a basis state |x> into an equal superposition of all basis states, where the amplitude of |y> carries a phase that depends on the product x*y. Frequencies and periods hide in those phases, which is why the QFT is the heart of phase estimation (next lesson) and Shor's algorithm (lesson 25).

## Circuit

`circuit.json` prepares |001> (qubit 0 set, so x = 1) and applies the three-qubit QFT: Hadamards, controlled phase gates with angles pi/2 and pi/4, and a final `swap` to put the output qubits in order. In this gate set a controlled phase is written as an `rz` on the control plus a controlled `rz`; that equals the textbook controlled-phase gate up to an overall phase, which affects no measurement and no relative phase.

## Predict

What probabilities will the eight outcomes have? And in the amplitudes, how will the phase step from one outcome to the next?

## Run

Press **Run** in the web lab, or run the same circuit from the command line:

```
./qsim lessons/23_qft/circuit.json
./qsim lessons/23_qft/circuit.json --amplitudes
```

## Why

All eight outcomes have probability 1/8 — the information is entirely in the phases. The amplitude of |y> has phase exp(2*pi*i*y/8) (up to one overall phase for the whole state): each step in y turns the phase by an eighth of a full turn, because x was 1. For input x the step would be x eighths of a turn. That phase ramp is the Fourier transform's fingerprint, and the inverse QFT is what reads it back out as a number.

## Try this

1. `try1.json` — QFT of |000>. What is special about the phases now?
2. `try2.json` — QFT of a superposition (`h` on qubit 0 first). Now the probabilities are not uniform; where do they peak?
3. `try3.json` — QFT followed by its inverse (the same gates backwards, angles negated). Predict the outcome before running.
