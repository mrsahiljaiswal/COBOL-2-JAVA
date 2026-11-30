"use strict";

const MONTHS = {
  1: "Foundation",
  2: "Core transpiler",
  3: "Hybrid pass and workbench",
  4: "Hardening and defense",
};

const WEEK_DEFS = [
  [1, 1, "Scope lock and benchmark corpus", "Frozen COBOL-85 subset and 15 benchmark programs", [
    ["Install GnuCOBOL and JDK 21 on every machine", "lead"],
    ["Collect 15–25 self-contained batch COBOL programs", "qa"],
    ["Write the in-scope and out-of-scope construct list", "lead"],
    ["Create the Git repository, branch rules, and CI job", "parser"],
  ]],
  [1, 2, "Golden output harness", "GnuCOBOL runner that records stdout and output files", [
    ["Compile the benchmark programs with GnuCOBOL", "qa"],
    ["Build deterministic input files, including numeric edge cases", "qa"],
    ["Record golden stdout, return codes, and file checksums", "qa"],
    ["Hand-translate two small COBOL programs into the target Java style", "emitter"],
  ]],
  [1, 3, "Preprocessor and parser", "Fixed-format normalizer and a COBOL-85 AST", [
    ["Strip columns 1–6 and handle column-7 comments and continuations", "parser"],
    ["Inline COPY copybooks before parse", "parser"],
    ["Wire ProLeap or the ANTLR Cobol85 grammar", "parser"],
    ["Serialize the AST and symbol table to JSON", "lead"],
  ]],
  [1, 4, "Month 1 gate", "One program goes COBOL to Java and matches GnuCOBOL", [
    ["Connect preprocessor, parser, and a minimal IR", "lead"],
    ["Emit Java for MOVE, ADD, COMPUTE, and DISPLAY", "emitter"],
    ["Diff GnuCOBOL output against the compiled Java program", "qa"],
    ["Lock the IR schema between parser and emitter", "parser"],
  ]],
  [2, 5, "WORKING-STORAGE layout", "PIC analyzer and Java field model", [
    ["Parse level numbers into a record tree", "parser"],
    ["Map PIC X(n) to fixed-width padded strings", "parser"],
    ["Map PIC S9(n)V9(m) to BigDecimal with an exact scale", "emitter"],
    ["Turn 88-level names into boolean methods", "emitter"],
  ]],
  [2, 6, "COBOL runtime library", "cobol-runtime-support module with unit tests", [
    ["Add CobolDecimal and fixed-width record helpers", "emitter"],
    ["Match ON SIZE ERROR truncation and overflow", "lead"],
    ["Map OCCURS tables, with 1-based COBOL indexes", "emitter"],
    ["Back REDEFINES with a shared byte view", "lead"],
  ]],
  [2, 7, "Procedure control flow", "Java for IF, EVALUATE, and PERFORM", [
    ["Translate IF and EVALUATE into Java branches", "emitter"],
    ["Translate PERFORM UNTIL and VARYING into loops", "emitter"],
    ["Handle PERFORM THRU paragraph ranges", "parser"],
    ["Isolate GO TO programs behind a dispatch loop", "lead"],
  ]],
  [2, 8, "Month 2 gate", "About 60% of the corpus passes parity tests", [
    ["Map sequential OPEN, READ, WRITE, and CLOSE", "emitter"],
    ["Run the differential suite on the medium programs", "qa"],
    ["Record pass rate and output-match rate for the mid-term review", "lead"],
    ["Freeze the deterministic core before any LLM rewrite", "qa"],
  ]],
  [3, 9, "Subprograms and edited pictures", "CALL USING plus numeric edit masks", [
    ["Support LINKAGE SECTION and CALL USING", "parser"],
    ["Implement edited masks such as PIC Z,ZZ9.99", "emitter"],
    ["Add STRING, UNSTRING, and INSPECT helpers", "emitter"],
    ["Add a multi-module payroll program to the corpus", "qa"],
  ]],
  [3, 10, "Guarded readability pass", "Optional rename pass that rolls back on test failure", [
    ["Keep AST Java as the baseline that always compiles", "lead"],
    ["Add an optional rename and Javadoc pass", "lead"],
    ["Reject the rewrite automatically when parity fails", "qa"],
    ["Map each Java method back to COBOL line numbers", "emitter"],
  ]],
  [3, 11, "Inspection workbench", "Side-by-side COBOL, AST, Java, and diff", [
    ["Accept a program and its input file", "qa"],
    ["Show normalized COBOL, the AST, Java, and the execution diff", "qa"],
    ["Link COBOL paragraphs to the generated methods", "parser"],
    ["Export a downloadable Java project", "emitter"],
  ]],
  [3, 12, "Month 3 gate", "One command converts and verifies a program", [
    ["Connect UI, parser, emitter, compiler, and verifier", "lead"],
    ["Freeze grammar features after this week", "lead"],
    ["Record conversion time and Java runtime on a large file", "qa"],
    ["Emit a warning for every unsupported construct", "parser"],
  ]],
  [4, 13, "Edge-case bug bash", "No silent numeric corruption on the corpus", [
    ["Test negatives, rounding boundaries, empty files, and max lengths", "qa"],
    ["Fix parser edge cases found in the bug bash", "parser"],
    ["Compile generated Java on JDK 21 without warnings", "emitter"],
    ["Raise unit coverage on parser, runtime, and emitter", "lead"],
  ]],
  [4, 14, "Evaluation report", "Pass rate, complexity, and a comparison table", [
    ["Score compile rate and exact output match on 20 programs", "qa"],
    ["Compare rule-based output, LLM-only output, and the hybrid", "lead"],
    ["Time GnuCOBOL against the JVM on a long batch file", "emitter"],
    ["Draft the architecture diagrams for the report", "parser"],
  ]],
  [4, 15, "Package and document", "One command starts the demo environment", [
    ["Write the supported-grammar table and CLI guide", "parser"],
    ["Package the demo so a reviewer can run it", "qa"],
    ["Finish the project report with AST examples and test proof", "lead"],
    ["Record a short backup demo video", "qa"],
  ]],
  [4, 16, "Viva rehearsal", "Live conversion plus individual defense", [
    ["Prepare an unseen COBOL program for a live conversion", "lead"],
    ["Rehearse the end-to-end data flow with every seat", "lead"],
    ["Prepare answers on REDEFINES, COMP-3, and GO TO", "emitter"],
    ["Tag the release the team will demo", "parser"],
  ]],
];

function initialState() {
  return {
    project: {
      name: "COBOL to Java",
      horizon: "16 weeks",
    },
    resources: [],
    members: [
      {
        id: "lead",
        role: "Team lead",
        focus: "IR contract, runtime, reviews",
        name: "",
        email: "",
        status: "active",
        inviteCode: null,
      },
      {
        id: "parser",
        role: "Compiler frontend",
        focus: "Preprocessor, AST, symbol table",
        name: "",
        email: "",
        status: "open",
        inviteCode: null,
      },
      {
        id: "emitter",
        role: "Java backend",
        focus: "Runtime library and code emission",
        name: "",
        email: "",
        status: "open",
        inviteCode: null,
      },
      {
        id: "qa",
        role: "Verification",
        focus: "Corpus, parity harness, workbench",
        name: "",
        email: "",
        status: "open",
        inviteCode: null,
      },
    ],
    weeks: WEEK_DEFS.map(([month, week, title, deliverable, tasks]) => ({
      id: "w" + week,
      month,
      monthLabel: MONTHS[month],
      week,
      title,
      deliverable,
      signedOff: false,
      tasks: tasks.map(([taskTitle, assigneeId], index) => ({
        id: "w" + week + "t" + (index + 1),
        title: taskTitle,
        assigneeId,
        status: "todo",
      })),
    })),
  };
}

module.exports = { initialState, MONTHS };
