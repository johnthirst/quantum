// verify.mjs - local mirror of IonQ's documented preflight checks.
//
// IonQ's own verify (dry_run + server-side preflight validation)
// requires an API key. This module runs the equivalent documented
// checks locally, with no key and no network: payload shape, gate
// legality, gateset rules, parameter ranges. It cannot know IonQ's
// queue, compiler output, or a rule changed yesterday.
//
// Lab extensions (clbits, measure, reset, channels, conditions,
// noise) are checked for local legality - ranges, fields, the
// density-matrix qubit limit - and reported as a warning, never
// silently passed: IonQ's ionq.circuit.v1 does not accept them, so
// a circuit using them runs in this lab only. A named IonQ noise
// model is a failure: it is not emulated, here or anywhere in the
// lab, and claiming otherwise would be a lie about hardware.
//
// Returns a list of { ok, label, detail }. ok === false is a
// failure; ok === "warn" is advisory and never blocks.

const QIS = new Set(["x", "y", "z", "h", "s", "t", "rx", "ry", "rz",
                     "cnot", "swap"]);
const NATIVE = new Set(["gpi", "gpi2", "ms"]);
const LAB = new Set(["measure", "reset", "bit_flip", "phase_flip",
                     "depolarize"]);
const CHANNELS = new Set(["bit_flip", "phase_flip", "depolarize"]);
const BACKENDS = new Set(["simulator", "qpu.forte-1",
                          "qpu.forte-enterprise-1",
                          "qpu.forte-enterprise-3"]);
const GATE_FIELDS = new Set(["gate", "target", "targets", "control",
                             "controls", "rotation", "phase",
                             "phases", "angle", "clbit", "p",
                             "condition"]);
const INPUT_FIELDS = new Set(["qubits", "gateset", "circuit",
                              "clbits", "noise"]);
const NOISE_FIELDS = new Set(["depolarizing_1q", "depolarizing_2q",
                              "readout_error"]);
const DENSITY_QUBIT_LIMIT = 10;

export function verifyIonqPayload(job) {
  const checks = [];
  const add = (ok, label, detail = "") => checks.push({ ok, label, detail });

  if (!job || typeof job !== "object") {
    add(false, "payload is a JSON object");
    return checks;
  }
  add(job.type === "ionq.circuit.v1", "type is ionq.circuit.v1",
      `got ${JSON.stringify(job.type)}`);
  add(BACKENDS.has(job.backend), "backend is a known IonQ target",
      `got ${JSON.stringify(job.backend)}`);
  if (job.shots !== undefined) {
    add(Number.isInteger(job.shots) && job.shots >= 1 &&
        job.shots <= 1000000,
        "shots within 1..1000000", `got ${job.shots}`);
  }
  const input = job.input;
  if (!input || typeof input !== "object") {
    add(false, "input object present");
    return checks;
  }
  for (const key of Object.keys(input)) {
    if (!INPUT_FIELDS.has(key)) {
      add(false, `unknown input field "${key}"`,
          "allowed: qubits, gateset, circuit, clbits, noise");
    }
  }
  const qubits = input.qubits;
  add(Number.isInteger(qubits) && qubits >= 1,
      "qubits is a positive integer", `got ${qubits}`);

  // Lab extensions in the input object. `lab` collects the feature
  // names for one warning at the end; `mixed` mirrors the engine's
  // density-matrix test (clbits > 0, or a noise object at all).
  const lab = [];
  const noteLab = (feature) => {
    if (!lab.includes(feature)) lab.push(feature);
  };
  let mixed = false;
  const clbits = input.clbits === undefined ? 0 : input.clbits;
  if (input.clbits !== undefined) {
    noteLab("clbits");
    add(Number.isInteger(clbits) && clbits >= 0 && clbits <= 8,
        "clbits within 0..8 (lab extension)", `got ${input.clbits}`);
    if (Number.isInteger(clbits) && clbits > 0) mixed = true;
  }
  if (input.noise !== undefined) {
    noteLab("noise");
    mixed = true;
    const noise = input.noise;
    if (!noise || typeof noise !== "object" || Array.isArray(noise)) {
      add(false, "noise is an object of probabilities (lab extension)",
          `got ${JSON.stringify(noise)}`);
    } else {
      for (const [key, value] of Object.entries(noise)) {
        if (key === "model") {
          add(false,
              `named IonQ noise model ${JSON.stringify(value)} ` +
              "is not emulated",
              "this lab does not model IonQ hardware; use the " +
              "lab-extension noise probabilities instead");
        } else if (!NOISE_FIELDS.has(key)) {
          add(false, `unknown noise field "${key}"`,
              "allowed: depolarizing_1q, depolarizing_2q, " +
              "readout_error");
        } else if (typeof value !== "number" ||
                   !Number.isFinite(value) || value < 0 || value > 1) {
          add(false, `noise "${key}" within 0..1`, `got ${value}`);
        }
      }
    }
  }

  const gateset = input.gateset === undefined ? "qis" : input.gateset;
  add(gateset === "qis" || gateset === "native",
      "gateset is qis or native", `got ${JSON.stringify(input.gateset)}`);
  if (!Array.isArray(input.circuit)) {
    add(false, "circuit is a list of gates");
    return checks;
  }

  let problems = 0;
  const problem = (label, detail) => { problems++; add(false, label, detail); };
  input.circuit.forEach((op, i) => {
    const at = `gate ${i + 1}`;
    if (!op || typeof op.gate !== "string") {
      problem(at, "missing gate name");
      return;
    }
    for (const key of Object.keys(op)) {
      if (!GATE_FIELDS.has(key)) problem(at, `unknown field "${key}"`);
    }
    const native = NATIVE.has(op.gate);
    const labGate = LAB.has(op.gate);
    if (!native && !labGate && !QIS.has(op.gate)) {
      problem(at, `unsupported gate '${op.gate}'`);
      return;
    }
    if (labGate) {
      noteLab(op.gate);
      mixed = true;
    }
    if (!labGate && gateset === "native" && !native) {
      problem(at, `'${op.gate}' is not a native gate (gatesets cannot mix)`);
    }
    if (!labGate && gateset === "qis" && native) {
      problem(at, `'${op.gate}' requires gateset native`);
    }
    const inRange = (q) => Number.isInteger(q) && q >= 0 && q < qubits;
    const clbitInRange = (c) =>
      Number.isInteger(c) && c >= 0 && c < clbits;

    if (op.condition !== undefined) {
      noteLab("condition");
      mixed = true;
      const condition = op.condition;
      if (!condition || typeof condition !== "object" ||
          Object.keys(condition).sort().join(",") !== "clbit,value" ||
          !clbitInRange(condition.clbit) ||
          (condition.value !== 0 && condition.value !== 1)) {
        problem(at, `'${op.gate}' condition must name a declared ` +
                `clbit (0..${clbits - 1}) and a value of 0 or 1`);
      }
    }

    if (labGate) {
      if (op.control !== undefined || op.controls !== undefined ||
          op.targets !== undefined || op.rotation !== undefined ||
          op.phase !== undefined || op.phases !== undefined ||
          op.angle !== undefined) {
        problem(at, `'${op.gate}' takes only "target"` +
                (op.gate === "measure" ? ' and "clbit"'
                  : CHANNELS.has(op.gate) ? ' and "p"' : "") +
                ' (plus an optional "condition")');
      }
      if (!inRange(op.target)) problem(at, "target out of range");
      if (op.gate === "measure") {
        if (op.p !== undefined) {
          problem(at, "'measure' does not take a \"p\" field");
        }
        if (!clbitInRange(op.clbit)) {
          problem(at, `measure clbit ${op.clbit} out of range for ` +
                  `${clbits} declared clbit(s)`);
        }
      } else if (CHANNELS.has(op.gate)) {
        if (op.clbit !== undefined) {
          problem(at, `'${op.gate}' does not take a "clbit" field`);
        }
        if (typeof op.p !== "number" || !Number.isFinite(op.p) ||
            op.p < 0 || op.p > 1) {
          problem(at, `'${op.gate}' "p" must be between 0 and 1, ` +
                  `got ${op.p}`);
        }
      } else if (op.clbit !== undefined || op.p !== undefined) {
        problem(at, "'reset' takes only \"target\" " +
                "(no \"clbit\" or \"p\" field)");
      }
      return;
    }
    if (op.clbit !== undefined || op.p !== undefined) {
      problem(at, `'${op.gate}' does not take "clbit"/"p" fields ` +
              "(those belong to measure and the channel gates)");
    }
    if (op.gate === "swap" || op.gate === "ms") {
      if (!Array.isArray(op.targets) || op.targets.length !== 2 ||
          !op.targets.every(inRange) || op.targets[0] === op.targets[1]) {
        problem(at, `'${op.gate}' needs two distinct in-range targets`);
      }
      if (op.control !== undefined || op.controls !== undefined) {
        problem(at, `'${op.gate}' cannot be controlled`);
      }
    } else {
      if (!inRange(op.target)) problem(at, "target out of range");
      const controls = op.controls !== undefined ? op.controls
        : op.control !== undefined ? [op.control] : [];
      if (!Array.isArray(controls) || !controls.every(inRange) ||
          new Set(controls).size !== controls.length ||
          controls.includes(op.target)) {
        problem(at, "controls must be distinct, in range, not the target");
      }
      if (op.gate === "cnot" && controls.length !== 1) {
        problem(at, "cnot requires exactly one control");
      }
    }
    if (["rx", "ry", "rz"].includes(op.gate) &&
        !(typeof op.rotation === "number" && Number.isFinite(op.rotation))) {
      problem(at, `'${op.gate}' requires a finite rotation in radians`);
    }
    if (["gpi", "gpi2"].includes(op.gate) &&
        !(typeof op.phase === "number" && op.phase >= -1 && op.phase <= 1)) {
      problem(at, `'${op.gate}' phase must be -1..1 turns`);
    }
    if (op.gate === "ms") {
      if (!Array.isArray(op.phases) || op.phases.length !== 2 ||
          op.phases.some((p) => !(p >= -1 && p <= 1))) {
        problem(at, "ms phases must be two values in -1..1 turns");
      }
      if (op.angle !== undefined && !(op.angle >= 0 && op.angle <= 0.25)) {
        problem(at, "ms angle must be 0..0.25 turns");
      }
    }
  });
  if (!problems) {
    add(true, `all ${input.circuit.length} gates legal for ${gateset} gateset` +
        (lab.length ? " plus lab extensions" : ""));
  }
  if (mixed && Number.isInteger(qubits) &&
      qubits > DENSITY_QUBIT_LIMIT) {
    add(false,
        `density-matrix limit is ${DENSITY_QUBIT_LIMIT} qubits for ` +
        "noise / mid-circuit measurement circuits",
        `this circuit has ${qubits} qubits; pure circuits run to 16`);
  } else if (!mixed && Number.isInteger(qubits) && qubits > 16) {
    add("warn", "more than 16 qubits",
        "local simulator stops at 16; IonQ targets accept more");
  }
  if (lab.length) {
    add("warn",
        `lab extension(s) IonQ does not accept: ${lab.join(", ")}`,
        "ionq.circuit.v1 has no clbits, measure, reset, channels, " +
        "conditions or noise; this circuit runs in the local lab only");
  }
  if (gateset === "native" &&
      typeof job.backend === "string" && job.backend.startsWith("qpu.forte")) {
    add("warn", "native gates on a Forte target",
        "Forte systems use zz instead of ms; IonQ preflight decides");
  }
  return checks;
}

export function verifyPassed(checks) {
  return checks.every((c) => c.ok !== false);
}
