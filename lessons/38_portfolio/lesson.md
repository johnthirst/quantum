# 38. Portfolio: risk, return, and a budget constraint

## Idea

Lesson 34 encoded scheduling; this lesson encodes the other
flagship optimisation pitch, portfolio selection — and teaches
the piece scheduling did not have: **risk as covariance**, where
the ZZ terms come from correlations between assets rather than
conflicts between jobs.

Four assets, pick exactly two. One qubit per asset: |1> means
buy, |0> means skip, so a measured bitstring *is* a portfolio.
Bitstrings print qubit 3 first and qubit 0 last: `0101` means
buy assets 0 and 2.

Expected returns and variances (stylised units, chosen so every
number can be checked by hand):

    asset   return mu   variance
    0       8           4
    1       7           4
    2       5           2
    3       3           1

Assets 0 and 1 move together: their covariance is 3, a
correlation of 3/sqrt(4*4) = 0.75. All other covariances are 0
in this toy market. (The covariance matrix is legitimate: its
eigenvalues are 7, 2, 1, 1, all non-negative, as a covariance
matrix must be.)

With x_i = 1 for buy, the objective to minimise is

    F = q * (risk) - (return) + P * (x0+x1+x2+x3 - 2)^2

where risk = sum_i sum_j x_i Sigma_ij x_j is the portfolio
variance, q is risk aversion (how much a unit of variance
costs you), and P is the budget penalty from lesson 34: the
squared term is 0 for exactly two assets, 1 for one or three,
4 for none or all four. Start with q = 1 and P = 4.

All 16 portfolios (the classical decoder's table):

    bits  assets    return  risk  F      valid?
    0000  -         0       0     16     no
    0001  0         8       4     0      no
    0010  1         7       4     1      no
    0011  0,1       15      14    -1     yes
    0100  2         5       2     1      no
    0101  0,2       13      6     -7     yes   <- best valid
    0110  1,2       12      6     -6     yes
    0111  0,1,2     20      16    0      no
    1000  3         3       1     2      no
    1001  0,3       11      5     -6     yes
    1010  1,3       10      5     -5     yes
    1011  0,1,3     18      15    1      no
    1100  2,3       8       3     -5     yes
    1101  0,2,3     16      7     -5     no
    1110  1,2,3     15      7     -4     no
    1111  0,1,2,3   23      17    10     no

Read the trap in the table: the two highest-return assets, 0
and 1, make a *bad* pair (F = -1) because their covariance
inflates the risk to 14. The best valid portfolio is `0101`,
assets 0 and 2, at F = -7 — diversification, emerging from
the covariance term. Note also `1101` (three assets, F = -5
even after penalty): without the penalty it would score -9
and beat the best valid portfolio, which is why P matters.

## Circuit

Turn F into an Ising Hamiltonian (lessons 29 and 34). With
z_i = +1 for skip and -1 for buy, x_i = (1 - z_i)/2.
Substituting and collecting terms at q = 1, P = 4:

    H = -0.5 + 0.5 Z0 + 0 Z1 + 1.5 Z2 + 1.0 Z3
        + 3.5 Z0 Z1 + 2 (Z0 Z2 + Z0 Z3 + Z1 Z2 + Z1 Z3 + Z2 Z3)

Where each piece comes from: the diagonal variances and the
returns feed the single-Z terms; each covariance Sigma_ij
contributes to its ZZ coefficient, and the budget penalty
contributes 2 to *every* ZZ coefficient — which is why five
of them are exactly 2 and only Z0 Z1, carrying the covariance
3 on top, is 3.5. Check against the table: for `0101`,
z = (-1, +1, -1, +1) and H evaluates to -7. Good.

`circuit.json` is two QAOA layers (lesson 30; one layer was
not enough for the optimum to lead) with angles
(gamma, beta) = (1.54, 0.46) then (2.33, 2.64), found by
classical search minimising the expected energy. Each layer
is the cost unitary exp(-i gamma H) built term by term —
`rz(2 gamma h)` per Z term, CNOT–`rz(2 gamma J)`–CNOT per
ZZ term, constant dropped as a global phase — followed by
the mixer `rx(2 beta)` on every qubit.

## Predict

Uniform guessing hits the best valid portfolio 1 time in 16,
and a valid portfolio 6 times in 16. Two QAOA layers at
searched angles: how much weight lands on `0101`, and how
much leaks to budget-breaking portfolios?

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/38_portfolio/circuit.json
```

## Why

`0101` gets probability about 0.561 — the optimiser found
the diversified pair and put most of the weight on it. The
runner-up is `0110` (assets 1,2) at about 0.276, also valid.
Budget-breaking portfolios total about 0.136, and the
correlated trap `0011` is down at about 0.004: the encoding
really does punish holding both of assets 0 and 1. Expected
energy is about -5.94 against a ground energy of -7.

Decoding is classical, as in lesson 34: measure, read off
the assets, count them (exactly two, or discard), compute
return and risk from the table, keep the best valid
portfolio seen, and let the classical loop retune the angles
between batches.

Now the honesty section, because finance is where the pitch
runs furthest ahead of the evidence. Standard Markowitz
portfolio optimisation — continuous weights, variance
objective — is a convex problem that classical solvers handle
extremely well; there is nothing for a quantum computer to
win there. A quantum case has to be argued from the discrete
extras: cardinality constraints like this lesson's "exactly
two", minimum lots, transaction costs, at a scale where
classical heuristics struggle — and that argument is
unproven, against decades-tuned classical systems, not
textbook algorithms. The other finance claim, faster Monte
Carlo risk analysis via amplitude estimation, is a genuine
quadratic speedup in query count, but it needs fault-tolerant
hardware and careful state preparation for the distributions;
it is not a near-term tool. Quoted commercial timelines for
quantum finance are vendor-contingent, not promises. What
this lesson *does* give you is the encoding craft — returns,
covariances, and constraints into an Ising Hamiltonian —
which is the same whatever hardware eventually runs it.

## Try this

1. `try1.json` — penalty P = 0.25, far too small (angles
   re-searched: (0.26, 5.5) then (0.67, 2.72)). The budget
   constraint is now a suggestion: the ground state is the
   three-asset `1101` at F = -8.75, and QAOA finds it at
   probability about 0.553, with the other three-asset
   portfolio `1110` at about 0.375. Valid portfolios total
   only about 0.049. The optimiser did nothing wrong; the encoding
   lied about the budget, exactly as in lesson 34.
2. `try2.json` — risk aversion q = 2.5 instead of 1, same
   penalty (angles (0.82, 0.72) then (1.66, 0.33)). Variance
   now costs two and a half times as much, so the safest
   pair wins: `1100` (assets 2,3; risk 3, return 8) is the
   ground state at F = -0.5 and takes probability about
   0.488, while the main circuit's winner `0101` fades.
   Turning q is walking the efficient frontier: one knob,
   from return-chasing to safety-first. (Watch the runner-up
   `1000` at about 0.265 — a single asset, invalid, still
   leaking through; decode and discard.)
3. `try3.json` — flip the covariance: assets 0 and 1 now
   hedge each other, Sigma_01 = -2 instead of +3, everything
   else unchanged (angles (2.21, 1.54) then (2.51, 0.8)).
   The trap becomes the prize: `0011`, the two
   highest-return assets together, is now the ground state
   at F = -11 and takes probability about 0.694. Same
   returns, same variances, one covariance sign — and the
   optimal portfolio turns inside out. That is diversification
   arithmetic, and it lives entirely in the ZZ coefficients.
