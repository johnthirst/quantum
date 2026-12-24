# 34. Scheduling: encoding a real problem for QAOA

## Idea

Lesson 30's MaxCut arrived pre-encoded: vertices, edges, done.
Real optimisation — scheduling, routing, rostering — starts as
words, and somebody has to turn the words into qubits. That
encoding step, especially how constraints are handled, is where
most of the craft is. This lesson does it end to end on a
problem small enough to check by hand.

Three jobs, two machines, A and B. One qubit per job:
|0> means machine A, |1> means machine B, so a measured
bitstring *is* a schedule. Bitstrings print qubit 2 first and
qubit 0 last, as always in this lab: `110` means job 2 on B,
job 1 on B, job 0 on A.

The costs, in whatever units the shop counts:

- Job 2 sharing a machine with job 0 costs 2, and sharing with
  job 1 costs 2 (it is the noisy one; company slows it down).
- Machine B charges a surcharge: 4 for job 0, 1 for job 1.
  Job 2 gets a *discount* of 1 on B — its licence lives there.
- **Constraint:** jobs 0 and 1 need the same single tool, so
  they must not be on the same machine. Not "prefer not" — must
  not. A schedule that breaks this is invalid, whatever it costs.

Writing x_i = 0 for A and 1 for B, the cost is

    C = 2[x0=x2] + 2[x1=x2] + 4x0 + x1 - x2

Enumerating all 8 schedules (do it — that is the classical
decoder's job later):

    bits  jobs 0,1,2   cost   valid?
    000   A A A         4      no  (0 and 1 share)
    001   B A A         6      yes
    010   A B A         3      yes
    011   B B A         5      no
    100   A A B        -1      no
    101   B A B         5      yes
    110   A B B         2      yes   <- best valid
    111   B B B         8      no

The cheapest schedule overall, `100` at cost -1, is invalid:
jobs 0 and 1 both on A, fighting over the tool. The best
*valid* schedule is `110` at cost 2. The whole game is making
the quantum optimiser prefer `110` over `100`.

## Circuit

QAOA (lesson 30) minimises an energy, so first turn cost plus
constraint into an Ising Hamiltonian (lesson 29's language).
With z_i = +1 on A and -1 on B — the eigenvalue of Z on that
qubit — we have x_i = (1 - z_i)/2 and
[x_i = x_j] = (1 + z_i z_j)/2. Substituting:

    C = 4 - 2 Z0 - 0.5 Z1 + 0.5 Z2 + Z0 Z2 + Z1 Z2

Check it against the table: for `110`, z = (+1, -1, -1), so
C = 4 - 2 + 0.5 - 0.5 - 1 + 1 = 2. Good.

The constraint becomes a **penalty**: add lambda for every
schedule where jobs 0 and 1 share, i.e.
lambda * [x0=x1] = (lambda/2)(1 + Z0 Z1). The full energy is

    H = (4 + lambda/2) - 2 Z0 - 0.5 Z1 + 0.5 Z2
        + (lambda/2) Z0 Z1 + Z0 Z2 + Z1 Z2

`circuit.json` is one QAOA layer at lambda = 4, gamma = 1.34,
beta = 2.51 (angles found by classical search minimising the
expected energy, as in lesson 30). Hadamards superpose all 8
schedules. The cost unitary exp(-i gamma H) is built term by
term: each h Z term is `rz(2 gamma h)`, each J Z Z term is
CNOT–`rz(2 gamma J)`–CNOT, and the constant is a global phase,
dropped. Then `rx(2 beta)` on every qubit mixes.

Why lambda = 4? The invalid winner `100` beats the valid
winner `110` by 3 in raw cost, so lambda must exceed 3 for
`110` to be the ground state. At lambda = 4 the energies are:
`110` at 2, then `010` and the now-penalised `100` at 3, the
rest higher. Penalty tuning — big enough to forbid, small
enough not to drown the cost differences — is the skill this
lesson is really about. The Try-this circuits break it both
ways.

## Predict

Uniform guessing gives the best valid schedule 1 time in 8.
One QAOA layer at searched angles: how much better? And does
any invalid schedule still show up?

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/34_scheduling/circuit.json
```

## Why

`110` gets probability about 0.643 — the optimiser found the
best valid schedule and put most of the weight on it. The
runner-up is `101` at about 0.190 (valid, cost 5), and invalid
schedules total only about 0.14, mostly `011`. Expected energy
is about 3.65 against a ground energy of 2: one layer is good,
not perfect, exactly as in lesson 30.

Decoding is classical and non-negotiable: measure a bitstring,
read off the machines, compute the true cost from the table,
and *check the constraint*. A sample of `011` is not a cheap
schedule, it is a broken one, and the decoder throws it away.
In practice you sample many times, keep the best valid schedule
seen, and let the classical loop (lesson 27) retune gamma and
beta between batches.

Routing is the same story with worse arithmetic. The travelling
salesman problem usually uses one-hot encoding — one qubit per
(city, position) pair, n^2 qubits for n cities — and then most
bitstrings are invalid (a city visited twice, a position with
two cities), so penalties dominate the energy and tuning them
is most of the work. At 26 qubits (lesson 31) one-hot TSP fits
5 cities in 25 qubits, with 5! = 120 valid tours among
33 million bitstrings. Constraint-preserving mixers such as the
XY mixer, which only swap excitations and never leave the valid
subspace, exist precisely to escape that penalty swamp; they are
beyond this lab's gate set for now. Scheduling-as-partition,
like this lesson, is kinder: every bitstring is a schedule, and
only the constraints need penalties.

The arc: lesson 28 put data into qubits, lesson 29 wrote costs
as Pauli sums, lesson 30 optimised one, and this lesson encoded
a problem worth optimising. Whether QAOA beats good classical
schedulers at scale remains open — the encoding craft, however,
is the same either way, and it is yours now.

## Try this

1. `try1.json` — lambda = 0.5, far too small (angles re-searched
   for this Hamiltonian: gamma = 4.5, beta = 0.78). The penalty
   no longer covers the 3-point cost gap, so the invalid `100`
   is the ground state — and QAOA dutifully finds it, at
   probability about 0.637. The optimiser did nothing wrong;
   the encoding lied about what "best" means.
2. `try2.json` — lambda = 30, far too large (gamma = 0.05,
   beta = 2.75; note how small gamma must shrink to keep
   gamma * lambda from wrapping phases uselessly). `110` is
   still the single most likely outcome, but only at about
   0.254, barely above the other valid schedules (`101` 0.252,
   `010` 0.241, `001` 0.239): the penalty towers over the cost
   differences, so the optimiser learns "be valid" and almost
   nothing about "be cheap". Expected energy about 4.37,
   worse than the main circuit's 3.65 despite the stronger
   constraint.
3. `try3.json` — swap the machine-B surcharges: job 0 now pays
   1 and job 1 pays 4, everything else unchanged, same angles
   as the main circuit. The optimum moves to `101` (job 0 joins
   job 2 on B; job 1 stays on A), and the probability mass
   follows it: `101` at about 0.643, `110` demoted to 0.190.
   Same circuit shape, different problem, different answer —
   the encoding is the program.
