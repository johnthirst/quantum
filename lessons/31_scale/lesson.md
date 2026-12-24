# 31. What 26 qubits buys you

## Idea

Every lesson so far ran at toy scale. This one steps back and
asks what the numbers mean. A register of n qubits has 2^n basis
states, each with a complex amplitude. At 26 qubits that is
67,108,864 amplitudes — about 67 million. At 16 qubits, the most
this lab allows, it is 65,536.

The catch, and the most misunderstood fact in quantum computing:
you cannot read those amplitudes out. One measurement of 26
qubits returns 26 bits — one basis state, chosen with probability
given by its amplitude. Holevo's bound says this is not a
technology limit: n qubits can carry at most n classical bits of
accessible information. The 67 million amplitudes are workspace,
not storage. Algorithms (lessons 15–25) earn their keep by using
interference to concentrate probability on answers worth reading,
before the one measurement you get.

## Circuit

`circuit.json` is the largest entangled state the lab allows: a
16-qubit GHZ state (lesson 10, scaled up). One Hadamard, then a
CNOT ladder through all 16 qubits: 65,536 amplitudes in the
state vector, exactly two of them nonzero.

## Predict

Two outcomes, half the probability each — but which two, out of
65,536 possible bitstrings? And with 1,000 sampled shots, roughly
how many of each?

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/31_scale/circuit.json
./qsim lessons/31_scale/circuit.json --shots 1000 --seed 42
```

## Why

All zeros and all ones, 0.5 each; the seeded shots give 535 and
465, the same split as the 2-qubit Bell state in lesson 8 with
the same seed — sampling only ever sees the probabilities, not
the size of the space behind them.

That is the readout limit in miniature. The simulator tracks
65,536 amplitudes to produce a 16-bit answer. A classical
simulator pays 16 bytes per amplitude (two doubles), so its
memory is 16 × 2^n bytes:

| qubits | amplitudes | state memory |
|---|---|---|
| 16 | 65,536 | 1 MB |
| 20 | 1,048,576 | 16 MB |
| 24 | 16,777,216 | 256 MB |
| 26 | 67,108,864 | 1 GB |
| 28 | 268,435,456 | 4 GB |
| 30 | 1,073,741,824 | 16 GB |
| 36 | 68,719,476,736 | 1 TB |

This is why the lab caps at 16 qubits: 1 MB runs instantly in a
browser tab, and every lesson fits. It is a teaching cap, not an
engine limit — the same C code compiled with a larger cap ran
26-qubit circuits on a public IBM i (PUB400, Power10) with
results identical to Linux: GHZ 31 s, QFT 258 s, a mixed circuit
300 s, single-threaded. Time scales like memory: each extra
qubit doubles both. A real quantum computer does not store the
amplitudes at all — that is the whole point — but it pays in
noise instead, which this simulator does not model.

What would 26 real qubits buy? Mapping the usual list onto this
course, with honest scale:

- **Search (Grover, lessons 21–22):** searching 67 million items
  takes about (π/4)·√(2^26) ≈ 6,434 iterations, each one an
  oracle call — versus 33 million classical checks on average.
  Quadratic, not exponential, and the oracle has to be cheap.
- **Factoring (Shor, lesson 25):** 26 qubits is still a toy.
  Shor needs roughly 2n qubits to factor an n-bit number, so 26
  qubits factors numbers of about 13 bits — a pocket calculator
  does better. Factoring RSA-2048 needs thousands of *logical*
  qubits, each built from many noisy physical ones.
- **Optimisation (QAOA, lesson 30) and quantum machine learning
  (lessons 27–29):** 26 qubits is a comfortable research size;
  whether either beats good classical methods is an open
  question, not a settled advantage.
- **Quantum simulation (lesson 29):** small molecules and spin
  systems fit; this is the application with the strongest case,
  because the thing being simulated is itself quantum.
- **Error correction (lesson 20):** 26 physical qubits might make
  one or two logical qubits. Error correction is where most
  qubits in a future machine will go.
- **Random numbers:** see Try this 2. Genuinely random on
  hardware; only pseudo-random here, deliberately.

## Try this

1. `try1.json` — Grover on 4 qubits, marked state 1011, three
   iterations. Predict the marked probability before running:
   one iteration on 3 qubits (lesson 22) gave 0.78125, and the
   optimal count grows like (π/4)·√N. It reaches 0.9613. A
   fourth iteration would overshoot and drop to about 0.58 —
   Grover is a rotation, not a ratchet.
2. `try2.json` — Hadamards on 8 qubits: all 256 outcomes at
   1/256 each. This is the shape of a quantum random number
   generator. Sample it with `--shots` here and the counts are
   reproducible from the seed — this engine is deterministic on
   purpose, so its "random" numbers are not. On hardware the
   same circuit's outcomes are not reproducible by anyone.
3. `try3.json` — QFT (lesson 23) at 8 qubits, applied to a
   period-16 pattern: Hadamards on the top four qubits make a
   superposition of 0, 16, 32, …, 240, and the QFT concentrates
   it onto the 16 multiples of 16, 1/16 each. This concentration
   — many amplitudes in, a readable pattern out — is the engine
   inside Shor's algorithm and phase estimation (lesson 24).
