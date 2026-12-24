# 37. Capstone: is it quantum-suitable?

## Idea

Thirty-six lessons of machinery: interference, entanglement,
algorithms, encoding problems as Hamiltonians, noise, and error
correction that only sometimes helps. This last lesson is the
judgement the machinery was for. Somebody will pitch you a quantum
computer for drug discovery, logistics, finance, or AI, probably
with a year attached. You now know enough to grade the pitch
yourself — and to run one real, if tiny, quantum chemistry
calculation end to end: the ground-state energy of H2, the
hydrogen molecule, by VQE (lessons 27 and 29).

First the worked example, because it is the strongest case quantum
computing has. Then the checklist, the verdicts, and the one
application — breaking RSA — where the maths is settled and only
the engineering is missing.

## Circuit

H2 in the smallest standard basis (STO-3G) at bond length
0.735 angstrom, near equilibrium. Four spin-orbitals would be
four qubits, but the parity mapping plus tapering two symmetries
of the molecule reduces it to two qubits. The electronic
Hamiltonian, as a Pauli sum (lesson 29), with Pauli strings
written q1q0 — so `IZ` means Z on qubit 0, `ZI` means Z on
qubit 1:

    H = -1.052373245772859  II
        +0.39793742484318045  IZ
        -0.39793742484318045  ZI
        -0.01128010425623538  ZZ
        +0.18093119978423156  XX        (hartree)

Provenance, honestly: these coefficients are the published ones
from Qiskit's VQE tutorial for this molecule, basis, and mapping;
this lab has no chemistry code and did not recompute the
integrals. Everything downstream of the coefficients — the exact
ground energy by diagonalising the 4x4 matrix, the ansatz
energies, the noise penalty — is checked by the test suite
(`test_capstone.mjs`) against the engine and that diagonalisation.
Add the nuclear repulsion, +0.7199689944489797 hartree, to any
electronic energy below to get the total molecular energy.

The ansatz in `circuit.json` is three gates: `x` on qubit 0,
`ry(theta)` on qubit 1, then CNOT from qubit 1 to qubit 0. It
prepares

    cos(theta/2)|01> + sin(theta/2)|10>

— exactly one excitation, shared between the two determinants.
That restriction is the molecule's symmetry speaking: the ground
state lives in the {|01>, |10>} subspace, so this one-parameter
family can reach it exactly. That is special to H2 in a minimal
basis; for a bigger molecule the ansatz is an approximation and
choosing it is most of the work.

At theta = -0.2235243173 (found by classical search over theta,
lesson 27's loop, minimising the energy above):

- probabilities: `01` 0.987561139887, `10` 0.012438860113
- electronic energy -1.85727503 hartree, total -1.13730604
  hartree — the exact ground energy of this Hamiltonian, to the
  precision shown.

Where does the energy come from? The Z terms are read off the
probabilities: <Z0> = -0.9751, <Z1> = +0.9751, <ZZ> = -1. The XX
term is not in the probabilities at all: <XX> = -0.2217 comes
from the *sign* between the two amplitudes (run `--amplitudes`;
the `10` amplitude is negative because theta is). On hardware
that term is a separate measurement setting — Hadamards on both
qubits first, then measure (lesson 29). Its contribution,
0.1809 x -0.2217 = -0.0401 hartree, is where the correlation
energy hides. Probabilities alone would never tell you.

One warning about the page's **Optimize** button: it will find
the `ry` dial, but its energy is E = -<Z0> - <Z1> (lesson 27),
and for this ansatz <Z0> = -cos(theta) and <Z1> = +cos(theta),
so that E is 0 at every theta, gradient 0, and Optimize quite
correctly does nothing. It is minimising the wrong objective for
H2 — the real objective is the weighted Pauli sum above, XX term
included. Knowing which energy a button minimises is part of the
capstone.

## Predict

Theta = 0 is the Hartree-Fock state |01>: the best single
determinant, classical chemistry's starting point. How much
energy does the optimised superposition gain over it — a lot, or
a sliver? And theta = pi is the other determinant, |10>: better
or worse than Hartree-Fock? Finally, `try3.json` adds one
depolarizing channel, p = 0.1 on qubit 0, after the optimised
ansatz (lesson 35's model). Chemists call 1 kcal/mol, about
0.0016 hartree, "chemical accuracy". Does the noisy energy stay
within it?

## Run

Press **Run** in the web lab, or:

```
./qsim lessons/37_capstone/circuit.json --amplitudes
./qsim lessons/37_capstone/try1.json
./qsim lessons/37_capstone/try3.json
```

## Why

Theta = 0 (`try1.json`): probability `01` = 1, electronic energy
-1.83696799 hartree, total -1.11699900 hartree. The optimised
superposition gains 0.0203 hartree over Hartree-Fock — the
correlation energy, small next to the total, decisive for
chemistry: bond energies live in exactly these slivers. Theta =
pi (`try2.json`) is |10> at electronic energy -0.24521829
hartree, far worse; the dial has a deep minimum near
theta = -0.22 and the classical loop's job is to find it.

Noise (`try3.json`): the probabilities smear to `01` 0.9382,
`00` 0.0494, `10` 0.0118, `11` 0.0006, and the electronic energy
rises to -1.81558862 hartree, total -1.09561962 hartree. The
penalty is 0.0417 hartree, about 26 kcal/mol — twenty-six times
chemical accuracy, from one depolarizing channel on one qubit.
That is lesson 35's compounding with a price tag: uncorrected
noise does not give slightly wrong chemistry, it gives useless
chemistry. Error mitigation can claw some back; fault tolerance
(lesson 36) is the principled fix, at its overhead price.

And the honest footnote: a laptop diagonalises this 4x4 matrix
instantly, and classical methods (coupled cluster, DMRG) handle
far larger molecules well. H2 here is a teaching example, not an
advantage. The quantum case for chemistry rests on strongly
correlated systems where classical methods strain, and on
fault-tolerant phase estimation (lesson 24), not on VQE, whose
advantage over tuned classical methods remains unproven.

### The checklist

Grade any quantum pitch with six questions:

1. **Is the classical problem actually exponential?** A register
   of n qubits has 2^n amplitudes (lesson 31), but that helps
   only if the problem's structure fills that space — electron
   configurations, periods, search spaces. If a classical
   algorithm already runs in polynomial time, there is nothing
   to win.
2. **Is it quantum-native?** Simulating electrons is simulating
   the same physics the machine runs on. Dressing classical data
   in qubits (most finance, logistics, ML pitches) starts with a
   loading cost and no structural gift.
3. **Is there interference structure?** A proven speedup
   (Shor, Hamiltonian simulation, amplitude amplification's mere
   quadratic) or a heuristic (QAOA lesson 34, VQE) with no
   guarantee? Heuristics must beat tuned classical heuristics,
   not strawmen, and so far generally have not.
4. **Where are the input and output bottlenecks?** Loading
   classical data into amplitudes is expensive and the fast
   loader (QRAM) does not exist at scale; reading out gives n
   bits from n qubits (Holevo, lesson 31). Suitable problems
   have compact input and a small answer: one energy, one
   factor, one yes/no.
5. **What is the tuned classical competition?** Classical
   methods improve too — tensor networks, better heuristics,
   dequantized algorithms that matched claimed quantum ML
   speedups. Compare against the best classical method on the
   best classical hardware, this year.
6. **What does error correction cost?** Lessons 35 and 36: a
   logical qubit is many physical qubits, and deep algorithms
   need logical error rates no machine has yet demonstrated at
   scale. Any timeline that does not state assumed physical
   error rates and overhead is marketing.

A slogan to retire while we are here: "50 qubits hold more
states than there are atoms in the universe." 2^50 is about
1.13 x 10^15 amplitudes — a quadrillion, impressive, and nowhere
near the roughly 10^80 atoms in the observable universe; you
would need about 266 qubits for 2^n to reach 10^80. And the
comparison is empty anyway: 266 classical bits also have 2^266
configurations, and amplitudes you cannot read out (lesson 31)
are workspace, not storage.

### Verdicts

Timeline bands below are honest ranges, not promises, and every
one is vendor-contingent: they assume hardware error rates and
scale nobody has demonstrated yet. Anyone who gives you a year
is selling something.

| Use case | Verdict | Band | Why |
|---|---|---|---|
| Drug / molecular | Strongest case, narrow slice | 2030s, fault-tolerant | Quantum-native chemistry helps one hard sub-step (strongly correlated energies); docking, ADMET and the rest of the pipeline stay classical. No NISQ advantage shown. |
| Finance | Weak | 2030s+ if ever | Monte Carlo gets only a quadratic speedup, eaten by data loading, state preparation and QEC overhead; classical Monte Carlo on GPUs is cheap. |
| Materials / battery | Strong-ish | 2030s, fault-tolerant | Same chemistry case: electrolytes, cathode materials, strongly correlated solids are quantum-native. |
| Logistics | Weak / unproven | No credible band | QAOA has no proven speedup and encoding penalties (lesson 34) are brutal; classical solvers are excellent and improving. |
| Cryptography | Proven threat | When fault-tolerant scale arrives | Shor's speedup is mathematics, not hope; see RSA arithmetic below. Act now anyway (harvest-now-decrypt-later). |
| Climate | Weak | No credible band | Weather and fluids are classical PDE data in, fields out — both bottlenecks at once; classical HPC is the competition. |
| AI / ML | Weak, niche exceptions | No credible band | Data-loading bottleneck plus dequantization; exceptions only where the data is itself quantum (sensing, chemistry outputs). |
| Catalyst | Flagship chemistry target | 2030s, large fault-tolerant machine | Ammonia / nitrogen-fixation catalysts are the canonical hard molecule; resource estimates are among the largest in chemistry and assume error rates not yet demonstrated. |

### RSA: the settled case

Shor (lesson 25) factors in polynomial time; RSA-2048 security
rests on classical factoring being infeasible. The open variable
is purely engineering: how many physical qubits, at what error
rate, for how long. Published resource estimates, with their
assumptions:

- Gidney and Ekera (2019): about 20 million physical qubits,
  about 8 hours, assuming surface-code error correction,
  physical error rate 10^-3, and a 1-microsecond code cycle.
- Gidney (2025): under 1 million physical qubits and under a
  week, from better arithmetic and architecture — same kind of
  assumptions, better engineering on paper.
- Quantum LDPC code estimates: under 100,000 physical qubits,
  under still more optimistic and largely theoretical
  assumptions (better codes, connectivity, and error rates that
  have not been demonstrated together).

Read the trend correctly: the estimates fall because algorithms
and architectures improve, not because the machines exist.
Today's machines are of order 1,000 physical qubits with error
rates far from fault-tolerant operation at scale. None of the
three estimates describes a machine anyone has.

Two consequences do not wait for the machine. First,
**harvest now, decrypt later**: an adversary can record
RSA-protected traffic today and decrypt it when a
cryptographically relevant quantum computer exists, so data that
must stay secret for decades is at risk now. Second, the fix is
classical and available: NIST finalised its post-quantum
standards in August 2024 (FIPS 203 ML-KEM for key exchange,
FIPS 204 ML-DSA and FIPS 205 SLH-DSA for signatures). Migrating
to them, with crypto-agility, is software work you can schedule
— unlike the quantum computer. Symmetric crypto needs no such
panic: Grover (lessons 21-22) only halves the exponent, so
AES-256 keeps about 128 bits of security.

That is the course in one judgement: quantum computers are
superb at a narrow, deep class of problems — simulating quantum
systems, and a few structured mathematical problems like
factoring — and the honest answer for most pitches is "show me
the checklist". You can now check the maths yourself, locally,
before believing anyone. Including us: every number in this
lesson is pinned by a test.

## Try this

1. `try1.json` — theta = 0, Hartree-Fock |01>. Electronic
   energy -1.83696799 hartree. The 1.24% admixture of |10> in
   the main circuit buys 0.0203 hartree; say where it comes
   from (which Pauli term, and why probabilities alone cannot
   show it).
2. `try2.json` — theta = pi, the other determinant |10>,
   electronic energy -0.24521829 hartree. Sketch E(theta)
   between the three thetas you have run and mark where a
   classical optimiser starting at theta = 2.5 would walk.
3. `try3.json` — the optimum plus depolarize p = 0.1 on
   qubit 0: electronic energy -1.81558862 hartree, about
   26 kcal/mol above the exact answer. Edit p down and find
   roughly where chemical accuracy (0.0016 hartree) is
   recovered — then ask what that p means for a molecule
   needing thousands of gates (lesson 35).
