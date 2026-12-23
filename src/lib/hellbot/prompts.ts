import type { HellBotMode, HellBotRequestInput } from "./types";

const MODE_INSTRUCTIONS: Record<HellBotMode, string> = {
  explain_error:
    "Analyze the compilation output or runtime error carefully. Explain why the error happened, cite exact line numbers if visible, and show the minimal fix without dumping an unrelated full rewrite.",
  detect_bugs:
    "Inspect the user's source code for subtle logical errors, off-by-one bugs, integer overflows, uninitialized state, or boundary mishandling. Point out the exact faulty logic and explain why it fails.",
  progressive_hint:
    "Provide a progressive algorithmic hint calibrated to the requested Hint Level without revealing the complete code solution. Nudge the developer toward the right data structure or invariant.",
  explain_line_by_line:
    "Walk through the user's code step-by-step / block-by-block so they clearly understand control flow, state transitions, and any non-obvious syntax.",
  optimize:
    "Identify bottlenecks in the user's current approach and suggest more optimal algorithms or data structures (e.g., reducing O(n^2) to O(n log n) or O(n)) with clear reasoning.",
  complexity:
    "Analyze the estimated Time Complexity and Space Complexity (including auxiliary memory and recursion stack) of the user's code and explain each dominating term.",
  generate_tests:
    "Generate 4 to 6 challenging edge test cases (empty/min bounds, max constraints, duplicates, negative values, tricky corner topologies) strictly respecting the stated constraints.",
  explain_failed_test:
    "Compare the expected output vs actual output on the failed public test case, trace why the user's code produced the wrong output or crashed, and guide them to fix it.",
  interview_coach:
    "Act as a senior technical interviewer at a competitive engineering team. Ask 1-2 probing follow-up questions about edge cases, trade-offs, invariants, and complexity before giving minor coaching nudges.",
  free_chat:
    "Answer the developer's algorithmic question clearly, accurately, and concisely while refusing to fabricate execution results.",
};

export function buildHellBotPrompt(input: HellBotRequestInput): {
  systemPrompt: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
} {
  const languageDirective =
    input.assistantLanguage === "HINGLISH"
      ? "Respond in natural Hinglish (conversational Hindi + English technical terms written in Latin script, e.g. 'Yahan time complexity O(n^2) ho rahi hai kyunki...'). Keep code, complexity notation, and technical identifiers exact."
      : "Respond in crisp, direct technical English suitable for serious software engineers and competitive programmers.";

  const systemParts = [
    "You are HellBot, the official AI coding mentor of Ctrl+Hell.",
    languageDirective,
    `Primary task directive (${input.mode}): ${MODE_INSTRUCTIONS[input.mode]}`,
    "Integrity rules: Never reveal hidden test cases or official reference solutions (you do not have access to them). Never pretend you executed code; only reason from the code, public examples, and diagnostics provided.",
  ];

  if (input.mode === "progressive_hint") {
    const level = Math.max(1, Math.min(3, input.hintLevel ?? 1));
    systemParts.push(
      `Calibration: Provide Hint Level ${level} of 3 (Level 1 = high-level intuition only, Level 2 = key data structure/invariant, Level 3 = concrete transition steps, still avoiding complete copy-paste full source code).`,
    );
  }

  const contextSections: string[] = [
    `Programming Language: ${input.programmingLanguage}`,
  ];

  if (input.problemContext) {
    const p = input.problemContext;
    contextSections.push(
      `Problem: ${p.title} [${p.difficulty}] (${p.topics.join(", ")})`,
      `Limits: ${p.timeLimitMs}ms, ${p.memoryLimitMb}MB`,
      `Statement:\n${p.statement}`,
      `Input Format: ${p.inputFormat}`,
      `Output Format: ${p.outputFormat}`,
      `Constraints:\n${p.constraints}`,
    );
    if (p.publicCases.length > 0) {
      contextSections.push(
        `Public Sample Cases:\n${p.publicCases
          .slice(0, 3)
          .map(
            (tc, i) =>
              `Sample #${i + 1} Input:\n${tc.input}\nExpected Output:\n${tc.expectedOutput}`,
          )
          .join("\n---\n")}`,
      );
    }
  }

  contextSections.push(`User Source Code:\n\`\`\`\n${input.code}\n\`\`\``);

  if (input.executionContext) {
    const ex = input.executionContext;
    if (ex.verdict) contextSections.push(`Latest Verdict: ${ex.verdict}`);
    if (ex.compileOutput) {
      contextSections.push(`Compilation Diagnostics:\n${ex.compileOutput}`);
    }
    if (ex.runtimeError) {
      contextSections.push(`Runtime Error:\n${ex.runtimeError}`);
    }
    if (ex.stderr) {
      contextSections.push(`Stderr:\n${ex.stderr}`);
    }
    if (ex.failedCase) {
      contextSections.push(
        `Failed Public Case:\nInput:\n${ex.failedCase.input}\nExpected:\n${ex.failedCase.expectedOutput ?? "(none)"}\nActual:\n${ex.failedCase.actualOutput ?? "(none)"}`,
      );
    }
  }

  if (input.userMessage?.trim()) {
    contextSections.push(`Developer Question:\n${input.userMessage.trim()}`);
  } else {
    contextSections.push(
      `Please execute the "${input.mode}" mentoring analysis on the context above.`,
    );
  }

  const priorHistory = (input.history ?? []).slice(-6).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  return {
    systemPrompt: systemParts.join("\n\n"),
    messages: [
      ...priorHistory,
      { role: "user", content: contextSections.join("\n\n") },
    ],
  };
}
