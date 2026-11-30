"use strict";

const PHASES = [
  {
    month: 1,
    name: "Read",
    weeks: "1–4",
    summary: "Papers, articles, and the language specs, in the order the argument needs.",
  },
  {
    month: 2,
    name: "Score",
    weeks: "5–8",
    summary: "Run the models and the benchmarks. A published number is not ours until we reproduce it, or write down why we could not.",
  },
  {
    month: 3,
    name: "Build",
    weeks: "9–12",
    summary: "Parser, runtime, and emitter. The model does not get to invent structure or arithmetic.",
  },
  {
    month: 4,
    name: "Defend",
    weeks: "13–16",
    summary: "The guarded rewrite, the comparison table, the report, and the viva.",
  },
];

const WEEK_DEFS = [
  [1, 1, "The clashes that have no Java statement", "A one-page construct map the four seats agree on", "What in COBOL has no Java statement?", [
    ["Read Sneed, Migrating from COBOL to Java", "lead", "paper", "sneed", "Write down REDEFINES, packed decimal, PERFORM THRU, and GO TO, and the warning that a faithful translation becomes JOBOL."],
    ["Read the Enterprise COBOL language reference on PICTURE, REDEFINES, PERFORM, and ON SIZE ERROR", "parser", "spec", "lrm", "Mark the COBOL-85 subset we will freeze. Dialect beyond that list is a warning, not a surprise."],
    ["Read IBM’s COBOL-to-Java type map and the BigDecimal contract", "emitter", "spec", "map", "Adopt the table: COMP-3 and zoned decimal to BigDecimal, COMP-5 to integers, groups to byte arrays. Scale is part of the type."],
    ["Read the GnuCOBOL guides and install the compiler", "qa", "spec", "gnucobol", "GnuCOBOL is the left side of every later score. Note where it is not a z/OS runtime."],
  ]],
  [1, 2, "The numbers the papers actually published", "A score sheet: each published figure, and the corpus it was measured on", "Where do rules beat models, and where do models beat rules?", [
    ["Read the ICSE-SEIP 2026 watsonx paper", "lead", "paper", "icse26", "Record the class-designer setup and the median functional score, about 75%. The model fills methods. It does not invent the classes."],
    ["Read the AISM 2026 comparison of COBOL4J, XMainframe, and Qwen", "parser", "paper", "aism26", "Record COBOL4J at 86.4% functional pass, XMainframe near 55%, and the finding that a refactor broke correctness about half the time."],
    ["Read Gandhi, logically correct then readable Java", "emitter", "paper", "gandhi", "Record 81.99% execution accuracy and the corpus: short CodeNet samples, not multi-copybook batch jobs."],
    ["Read Lost in Translation", "qa", "paper", "lost", "List the bug classes the harness must catch: types, control flow, libraries, and I/O. Compiling is not a match."],
  ]],
  [1, 3, "What counts as evidence", "The three checks this project will run, written down", "What evidence shows the Java matches the COBOL?", [
    ["Read K-COBAgent", "lead", "paper", "kcob", "Note the order we will copy: lookup, then deterministic rules, then an LLM fallback, at most three tries against a GnuCOBOL oracle."],
    ["Read AlphaTrans", "parser", "paper", "alpha", "Translation order is the call graph. Leaves move before callers. Cycles and global state still need a shared context object."],
    ["Read the IBM testing paper", "emitter", "paper", "test2504", "COBOL inputs become JUnit on the Java side. Note path explosion on deep loops so we do not promise symbolic tests for every program."],
    ["Read the validation paper, then the quality paper beside it", "qa", "paper", "val2506", "A mock has to sit on a real boundary. The quality paper’s judge model will not catch a one-cent bug, so it is not one of our three checks."],
  ]],
  [1, 4, "Articles against the papers", "A gap note: the sentence this project exists to prove", "Which claims are product narrative, and which have a number?", [
    ["Read the IBM modernization article, then check it against the ICSE paper", "lead", "article", "ibm-blog", "Use the article as the vendor primary source. Every score in our gap note comes from the paper, not the blog."],
    ["Read the Granite open-source article and the granite.20b.code.cobol model card", "parser", "article", "granite-blog", "Keep the Apache models and the product COBOL model apart. The article does not publish a COBOL-to-Java pass rate."],
    ["Read the XMainframe paper", "emitter", "paper", "xmain", "Domain pretraining, public weights, and about 55% functional accuracy on the published set. This is a baseline, not the translator."],
    ["Read Code Reborn as a claim, not as a result", "qa", "paper", "reborn", "Complexity and accuracy headlines stay unpublished until we can reproduce them on our corpus."],
  ]],
  [2, 5, "Stand up the benches", "Cob2Java-Bench, COBOLEval, and COBOL-JavaTrans all run on our machines", "Can we score a translation the way the papers did?", [
    ["Bring up Cob2Java-Bench", "qa", "bench", "bench", "Two columns from the first run: compile rate, and exact stdout. The published runs already show those numbers far apart."],
    ["Bring up COBOLEval", "parser", "bench", "eval", "146 small GnuCOBOL tasks. Use them to shake out MOVE, arithmetic, and tables, not as a stand-in for a payroll system."],
    ["Bring up COBOL-JavaTrans", "emitter", "bench", "coder", "143 paired COBOL and Java tasks. This is the set COBOL-Coder’s Pass@1 was reported on."],
    ["Freeze the scorecard", "lead", "build", "", "Columns are compile, exact stdout, functional pass, and the corpus name. A number with no corpus is not entered."],
  ]],
  [2, 6, "The rule-based baseline", "One scorecard row for opensource COBOL4J, next to the published 86.4%", "What does a translator that is not a model score on our harness?", [
    ["Run opensource COBOL4J and record compile rate and exact-output rate", "qa", "bench", "c4j", "Put our rates beside the published 86.4% functional pass. Do not average this row with the model rows."],
    ["Read libcobj for COMP-3 and PIC X while the baseline runs", "emitter", "repo", "c4j", "Note the behavior our runtime has to match, and the fact that the emitted Java is verbose on purpose."],
    ["List the constructs COBOL4J accepts", "parser", "repo", "c4j", "Each construct is in our week-1 subset, or it is an explicit refusal. No silent gaps."],
    ["Enter the baseline row on the scorecard", "lead", "bench", "c4j", "This row is the number the later hybrid has to beat on correctness, not on style."],
  ]],
  [2, 7, "Open models, same tasks", "Four model rows, each marked reproduced or could-not-run", "Do the published model scores hold when we run them?", [
    ["Run COBOL-Coder 14B on COBOL-JavaTrans", "lead", "model", "cobcoder-model", "Record Pass@1. The reported figure stays a citation until this run exists, or the reason it could not run is written down."],
    ["Run DeepSeek-Coder-V2-Lite on the same pairs", "emitter", "model", "deepseek", "Same tasks, same columns. This is the untuned comparison, not a fine-tune."],
    ["Run XMainframe-7B and write the delta from about 55%", "parser", "model", "xmain-model", "If we cannot run the AISM set, say so and cite 55% as theirs. Do not present it as our measurement."],
    ["Run Granite-Code-Instruct as the open baseline", "qa", "model", "granite", "Keep this row distinct from granite.20b.code.cobol, which we read in week 4 and cannot download."],
  ]],
  [2, 8, "Compile rate is not a match", "A frontier-model row with both numbers, and a list of harness failures", "What happens when the check is exact stdout, not javac?", [
    ["Run one frontier model through Cob2Java-Bench", "qa", "bench", "frontier", "Record compile rate and exact stdout separately. Published runs put exact match far below the compile rate."],
    ["Write the rule the build will obey", "lead", "build", "frontier", "A model may rename and restructure only after the deterministic Java already passes the diff."],
    ["Read the false-failures article and audit the red results", "emitter", "article", "false-fail", "Log any failure that was a compiler flag, a missing library, or the runner. Those do not count against the translator."],
    ["Freeze the models allowed in the readability pass", "parser", "model", "frontier", "Everything not on this list stays out of the compiler."],
  ]],
  [3, 9, "An AST the model is not allowed to invent", "One COBOL-85 program serialized as AST plus symbol table", "Can we hand a later pass a fixed structure?", [
    ["Parse a fixed-format program with ProLeap, after column cleanup and COPY inlining", "parser", "repo", "proleap", "The ICSE paper’s lesson: the model receives signatures. It does not design the classes."],
    ["Lock the IR JSON the emitter is allowed to read", "lead", "build", "icse26", "Parser and emitter sign the schema. A readability pass may not add fields the symbol table does not have."],
    ["Hand-translate two small programs into the target Java style", "emitter", "build", "", "This is the style guide for the emitter: BigDecimal, fixed-width strings, no double."],
    ["Record GnuCOBOL golden output for the first 15 programs", "qa", "bench", "card", "Stdout, return codes, and file checksums. CardDemo batch programs are in scope. CICS is not."],
  ]],
  [3, 10, "Decimals that survive a round trip", "CobolDecimal tests for scale, truncation, and ON SIZE ERROR", "Can a PIC with an implied decimal round-trip?", [
    ["Map PIC S9(n)V9(m) to BigDecimal with scale m", "emitter", "spec", "bigdec", "RoundingMode DOWN unless the statement says ROUNDED. Equality checks normalize scale first."],
    ["Build the record tree: level numbers, PIC X(n), and 88-levels", "parser", "spec", "lrm", "Fixed-width padded strings, and 88-level names as boolean methods."],
    ["Implement ON SIZE ERROR and REDEFINES as a shared byte view", "lead", "paper", "sneed", "One overlay, one byte array. Two Java fields that happen to share a name are not REDEFINES."],
    ["Add the numeric edges to the harness", "qa", "bench", "gnucobol", "Negatives, nines, rounding boundaries, empty files, and maximum lengths. No silent numeric corruption."],
  ]],
  [3, 11, "Control flow the models flatten", "IF, EVALUATE, PERFORM, and one GO TO program matching GnuCOBOL", "Where is a Java loop honest, and where do we need a dispatch loop?", [
    ["Extract the paragraph graph and PERFORM THRU ranges", "parser", "repo", "rekt", "Use cobol-rekt as the reference for the control-flow graph, not as a frontend we ship."],
    ["Emit IF, EVALUATE, and PERFORM UNTIL / VARYING", "emitter", "build", "", "Loops only where the graph is reducible. Fall-through stays fall-through."],
    ["Keep GO TO behind a dispatch loop", "lead", "build", "sneed", "A readability pass may not turn paragraphs into methods that do not fall through."],
    ["Run the differential suite on the medium programs", "qa", "bench", "bench", "Record pass rate and exact-output rate. This is the month-3 checkpoint, not a demo."],
  ]],
  [3, 12, "One command, one score", "A reviewer can convert a program and see the diff without us", "Can the pipeline be run, not narrated?", [
    ["Connect preprocessor, parser, emitter, compiler, and verifier", "lead", "build", "", "One command. Grammar features freeze at the end of this week."],
    ["Record conversion time, compile rate, and exact-output match", "qa", "bench", "bench", "This row goes on the scorecard as our system, before any model rewrite."],
    ["Emit a downloadable Java project", "emitter", "spec", "poet", "JavaPoet prints the Java. It does not decide COBOL semantics."],
    ["Warn on every construct outside the week-1 list", "parser", "build", "lrm", "Unsupported means a message, never a guessed translation."],
  ]],
  [4, 13, "A rewrite that is allowed to fail", "A rename and Javadoc pass that rolls back when the diff goes red", "Can a model make the Java readable without changing the result?", [
    ["Add the optional rename pass on top of the AST Java", "lead", "model", "frontier", "The deterministic Java remains the baseline that always compiles. AISM’s refactor broke correctness about half the time."],
    ["Reject the rewrite automatically when parity fails", "qa", "bench", "aism26", "Keep both outputs. The report should be able to show a rollback, not only a success."],
    ["Map each generated method back to COBOL line numbers", "emitter", "build", "", "A diff has to point at the paragraph that produced it."],
    ["Confirm the model never receives arithmetic to rewrite", "parser", "build", "map", "COMP-3 stays BigDecimal. The pass may rename. It may not recompute."],
  ]],
  [4, 14, "Three rows, one corpus", "The comparison table the report will print", "On our programs, how do rules, a model alone, and the hybrid compare?", [
    ["Score compile rate and exact output match on 20 programs", "qa", "bench", "bench", "Same corpus for all three rows. No mixing COBOL-JavaTrans scores into this table."],
    ["Fill the rule-based, model-only, and hybrid columns", "lead", "bench", "aism26", "Cite AISM as prior work. Our cells are our measurements, including cells we could not run."],
    ["Time GnuCOBOL against the JVM on one long batch file", "emitter", "bench", "gnucobol", "One file, both runtimes, the commands logged. This is a measurement, not a claim that Java is faster."],
    ["Draw the pipeline with the gate in front of the model", "parser", "build", "icse26", "The diagram has to show where a failing diff throws the rewrite away."],
  ]],
  [4, 15, "Write from the library", "Report draft, and a demo a reviewer can start with one command", "Can a reader see which paper, model, and score each claim comes from?", [
    ["Draft the report: gap, pipeline, score table, citations", "lead", "build", "", "Every number is either reproduced on our scorecard or marked as cited from a named paper."],
    ["Write the supported-grammar table and the CLI guide", "parser", "spec", "lrm", "The table is the week-1 list, updated only where a later week explicitly added a construct."],
    ["Package the demo and record a short backup video", "qa", "build", "", "The video is the fallback if the live conversion fails. It uses the same command as the package."],
    ["Decide Spring Batch only if the semantics are already green", "emitter", "spec", "batch", "If the diff is not green, the report says the structure is later work. Do not restyle a wrong program."],
  ]],
  [4, 16, "Defend the decisions", "A tagged release, and a live conversion of a program nobody practiced", "Can each seat defend the decision they own?", [
    ["Prepare an unseen COBOL program and convert it live", "lead", "build", "", "The program is not one of the twenty scored in week 14. The team has not walked it beforehand."],
    ["Walk the AST and the symbol table on that program", "parser", "build", "proleap", "Show COPY resolution and one construct we refused, with the warning."],
    ["Defend REDEFINES, COMP-3, and GO TO from the spec and from Sneed", "emitter", "paper", "sneed", "Answers cite the language reference and the type map, not a secondary blog."],
    ["Walk the scorecard, including every cited number", "qa", "bench", "bench", "For each cell: reproduced, or cited, and from which paper or article. No cell without a source."],
  ]],
];

function initialState() {
  return {
    project: {
      name: "COBOL to Java",
      horizon: "16 weeks",
      planVersion: 2,
    },
    phases: PHASES,
    resources: [],
    members: [
      {
        id: "lead",
        role: "Team lead",
        focus: "The argument, the scorecard, and the gate in front of the model",
        name: "",
        email: "",
        status: "active",
        inviteCode: null,
      },
      {
        id: "parser",
        role: "Compiler frontend",
        focus: "Grammar, the AST, and the structure the model is not allowed to invent",
        name: "",
        email: "",
        status: "open",
        inviteCode: null,
      },
      {
        id: "emitter",
        role: "Java backend",
        focus: "Types, the runtime, and Java that has to match GnuCOBOL",
        name: "",
        email: "",
        status: "open",
        inviteCode: null,
      },
      {
        id: "qa",
        role: "Verification",
        focus: "The harness, the reproduced scores, and the diff that can veto a rewrite",
        name: "",
        email: "",
        status: "open",
        inviteCode: null,
      },
    ],
    weeks: WEEK_DEFS.map(([month, week, title, deliverable, question, tasks]) => ({
      id: "w" + week,
      month,
      monthLabel: PHASES[month - 1].name,
      week,
      title,
      deliverable,
      question,
      signedOff: false,
      tasks: tasks.map(([taskTitle, assigneeId, kind, ref, detail], index) => ({
        id: "w" + week + "t" + (index + 1),
        title: taskTitle,
        assigneeId,
        status: "todo",
        kind,
        ref,
        detail,
      })),
    })),
  };
}

module.exports = { initialState, PHASES };
