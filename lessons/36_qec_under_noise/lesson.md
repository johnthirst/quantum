# 36. Error correction under noise

## Idea

Lesson 20's repetition code assumed the syndrome extraction
and correction were perfect; only the data qubits could flip.
Then a flip probability of 0.1 per data qubit became a logical
error rate of 3p^2 - 2p^3 = 0.028. Real hardware gives no such
free lunch: the syndrome gates, the measurement, and the
correction gates are noisy too. This lesson turns noise on
everywhere and asks where the code stops helping.

The setup: encode |0> into three data qubits, flip each data
qubit with probability 0.1 (the `bit_flip` channel), then run
the syndrome extraction and conditional correction from lesson
20 under global depolarizing noise of 0.01 after every gate.
The logical error rate is the probability that the data qubits
end up majority-1 — the wrong logical state.

## Circuit

`circuit.json` is that experiment. Output lines are
`<clbits> <qubits> <probability>`: the syndrome record first
(c1 c0), then q4 q3 q2 q1 q0. The data qubits are the last
three characters.

## Predict

With perfect syndrome and correction the logical error rate
would be 0.028. Gate noise of 0.01 everywhere: a little worse,
or a lot? And compared with an unprotected qubit flipped with
probability 0.1, does the code still win?

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/36_qec_under_noise/circuit.json
```

Add up the probabilities whose data bits (last three
characters) are majority-1.

## Why

The logical error rate is 0.0419 — worse than the ideal
0.028, because noisy syndrome gates sometimes report the
wrong syndrome and the correction then flips a healthy qubit,
but still much better than 0.1 unprotected. The code helps.

Now lower the data flip rate to 0.01, keeping gate noise at
0.01 (try 1). The logical error rate is 0.0131 — *worse* than
the 0.01 an unprotected qubit would suffer. The correction
machinery now causes more errors than it fixes. Somewhere
between data flip rates of 0.01 and 0.02 the two cross: in
this lab's model, with gate noise fixed at 0.01, the
break-even data flip rate is about 0.013. Below it, don't
bother correcting; above it, correction wins. That crossing
is the shape of a fault-tolerance threshold, but treat the
number as this lab's arithmetic, not a theorem: a real
threshold result is about arbitrarily large codes suppressing
errors without limit below a critical physical error rate,
which a three-qubit code cannot demonstrate.

Try 2 adds readout error of 0.05 on top of the main circuit:
the syndrome record itself lies 5% of the time per bit, and
the logical error rate climbs to 0.0568. Try 3 raises gate
noise to 0.05 with data flips at 0.1: logical error 0.0954,
barely better than unprotected 0.1. The lesson of all three:
error correction is not a free upgrade you bolt on. It is a
trade — extra qubits and gates that must themselves be good
enough, or the cure is worse than the disease. Making that
trade favourable is most of what quantum hardware teams do.

## Try this

1. `try1.json` — data flips 0.01, gate noise 0.01. Logical
   error 0.0131: correction hurts.
2. `try2.json` — main circuit plus readout error 0.05.
   Logical error 0.0568.
3. `try3.json` — data flips 0.1, gate noise 0.05. Logical
   error 0.0954: barely helps.
