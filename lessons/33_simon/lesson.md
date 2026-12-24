# 33. Simon's algorithm: a hidden period

## Idea

Simon's problem (1994) is a promise problem. A black-box function
f on n-bit strings is *promised* to have a hidden period s:
f(x) = f(x XOR s) for every x, and no other collisions. Find s.
Classically, with only the ability to evaluate f, finding s takes
about 2^(n/2) evaluations — you must wait for a collision, and
birthday-paradox arithmetic sets the price. Simon's quantum
algorithm finds s with about n evaluations. It is the first
exponential separation for a natural problem, and Shor read it
and asked what happens with periods in modular arithmetic
instead of XOR — lesson 25 is the answer.

The method is the course's recurring move: superposition,
oracle, interference. Hadamards on the input register create all
x at once; the oracle writes f(x) into the output register;
Hadamards again make input outcomes y interfere constructively
only when y·s = 0 (mod 2) — y orthogonal to the hidden period.
Each run returns one random such y. After roughly n runs, the
collected equations y·s = 0 determine s by ordinary linear
algebra over GF(2), done classically.

## Circuit

`circuit.json` is n = 3, hidden period s = 101. Qubits 0–2 are
the input register, qubits 3–5 the output. The oracle is a
linear f built from CNOTs: output bits are x1, x0 XOR x2, and
x0 XOR x1 XOR x2 (reading input bits as x2 x1 x0). Every output
bit is unchanged when x is XORed with 101 — check: x1 is
untouched, x0 XOR x2 flips twice, the third flips twice too — so
f(x) = f(x XOR 101), as promised. A linear oracle is a
simplification: a general Simon oracle need not be linear, only
two-to-one with period s. The interference argument does not
care.

## Predict

The input register (rightmost three bits of each outcome) can
only show y with y·s = 0 for s = 101. Which of the eight
three-bit strings qualify, and how is probability split among
them?

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/33_simon/circuit.json
./qsim lessons/33_simon/circuit.json --qubit-probabilities
```

## Why

The input outcomes are `000`, `010`, `101`, and `111` — exactly
the strings orthogonal to 101 — at 0.25 each. (Joint outcomes
pair each y with the four possible output values, 16 outcomes at
1/16; the output register carries no information about s, which
is why the algorithm ignores it.) One run gives one equation:
y = 010 says s1 = 0; y = 101 says s2 XOR s0 = 0; y = 111 says
s2 XOR s1 XOR s0 = 0. Two independent equations plus the promise
that s is not 000 pin s = 101. Each run is a fresh circuit
evaluation; the linear algebra afterwards is classical and cheap.

The careful claim: this is an exponential separation in *query*
complexity for a *promise* problem — it counts oracle calls, and
it assumes f really has the promised structure. It does not by
itself break any cryptosystem. Its importance is architectural:
period-finding by interference is the template Shor generalised,
and the same orthogonality trick echoes through phase estimation
(lesson 24).

## Try this

1. `try1.json` — period s = 000: the oracle is the identity,
   f(x) = x, one-to-one. Now every y appears, 0.125 each in the
   input register (64 joint outcomes at 1/64). No period, no
   interference pattern — the equations say nothing, correctly.
2. `try2.json` — hidden period s = 010, a different linear
   oracle (output bits x0, x2, x0 XOR x2). Predict the allowed
   y first: those with middle bit 0 — `000`, `001`, `100`, `101`
   — then run and check.
3. `try3.json` — the promise broken the other way: a constant
   oracle, f(x) = 000 for all x. Every s is a period, so the
   problem is ill-posed, and the circuit says so: input outcome
   `000` with probability 1, the one equation that constrains
   nothing. Simon's algorithm is only as good as its promise —
   a fair summary of oracle algorithms generally.
