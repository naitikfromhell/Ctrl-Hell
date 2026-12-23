import { describe, expect, it } from "vitest";
import type { ProgrammingLanguage } from "@prisma/client";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";
import { executeInSandbox } from "../../worker/sandbox";

describe("Docker isolated sandbox execution across all languages & security limits", () => {
  it.each(SUPPORTED_LANGUAGES.map((l) => [l.id, l.defaultFilename, l.starterCode] as [ProgrammingLanguage, string, string]))(
    "compiles and executes %s cleanly with stdin",
    async (language, defaultFilename, starterCode) => {
      const result = await executeInSandbox({
        jobId: `test-${language}`,
        userId: null,
        language,
        files: [{ name: defaultFilename, content: starterCode }],
        entryFile: defaultFilename,
        stdin: "10",
        timeoutMs: 5000,
        createdAt: new Date().toISOString(),
      });

      expect(result.verdict).toBe("ACCEPTED");
      expect(result.stdout?.trim()).toBe("55");
      expect(result.executionTimeMs).toBeGreaterThan(0);
    },
    30_000,
  );

  it.each(["CPP17", "CPP20", "CPP23"] as const)(
    "compiles and executes #include<bits/stdc++.h> cleanly in %s",
    async (cppStd) => {
      const result = await executeInSandbox({
        jobId: `test-bits-${cppStd}`,
        userId: null,
        language: cppStd,
        files: [
          {
            name: "main.cpp",
            content: `#include<bits/stdc++.h>\nusing namespace std;\nint main(){\n  int n;\n  cin>>n;\n  cout<<n;\n}\n`,
          },
        ],
        entryFile: "main.cpp",
        stdin: "42",
        timeoutMs: 2500,
        createdAt: new Date().toISOString(),
      });

      expect(result.verdict).toBe("ACCEPTED");
      expect(result.stdout?.trim()).toBe("42");
    },
    20_000,
  );

  it("supports multi-file C++ compilation", async () => {
    const result = await executeInSandbox({
      jobId: "test-multifile-cpp",
      userId: null,
      language: "CPP20",
      files: [
        {
          name: "main.cpp",
          content: `#include <iostream>\n#include "calc.h"\nint main() { std::cout << add_pair(19, 23) << "\\n"; return 0; }`,
        },
        {
          name: "calc.h",
          content: `#pragma once\ninline int add_pair(int a, int b) { return a + b; }`,
        },
      ],
      entryFile: "main.cpp",
      stdin: "",
      timeoutMs: 3000,
      createdAt: new Date().toISOString(),
    });

    expect(result.verdict).toBe("ACCEPTED");
    expect(result.stdout?.trim()).toBe("42");
  }, 20_000);

  it("reports COMPILATION_ERROR with parsed line diagnostics", async () => {
    const result = await executeInSandbox({
      jobId: "test-ce",
      userId: null,
      language: "CPP20",
      files: [
        {
          name: "main.cpp",
          content: `int main() {\n  return unknown_symbol;\n}\n`,
        },
      ],
      entryFile: "main.cpp",
      stdin: "",
      timeoutMs: 2500,
      createdAt: new Date().toISOString(),
    });

    expect(result.verdict).toBe("COMPILATION_ERROR");
    expect(result.compileOutput).toContain("unknown_symbol");
    expect(result.diagnostics?.length).toBeGreaterThan(0);
    expect(result.diagnostics?.[0]?.line).toBe(2);
  }, 20_000);

  it("terminates infinite loops with TIME_LIMIT_EXCEEDED", async () => {
    const result = await executeInSandbox({
      jobId: "test-tle",
      userId: null,
      language: "PYTHON",
      files: [{ name: "main.py", content: "while True:\n    pass\n" }],
      entryFile: "main.py",
      stdin: "",
      timeoutMs: 800,
      createdAt: new Date().toISOString(),
    });

    expect(result.verdict).toBe("TIME_LIMIT_EXCEEDED");
  }, 20_000);

  it("blocks excessive memory allocation safely", async () => {
    const result = await executeInSandbox({
      jobId: "test-mle",
      userId: null,
      language: "PYTHON",
      files: [
        {
          name: "main.py",
          content: "a = bytearray(512 * 1024 * 1024)\nprint(len(a))\n",
        },
      ],
      entryFile: "main.py",
      stdin: "",
      timeoutMs: 3000,
      createdAt: new Date().toISOString(),
    });

    expect(["MEMORY_LIMIT_EXCEEDED", "RUNTIME_ERROR"]).toContain(result.verdict);
  }, 20_000);

  it("enforces non-root user, read-only rootfs, and disabled network", async () => {
    const result = await executeInSandbox({
      jobId: "test-sec",
      userId: null,
      language: "PYTHON",
      files: [
        {
          name: "main.py",
          content: `import os, socket
uid = os.getuid()
ro_blocked = False
try:
    with open("/etc/ctrlhell_probe", "w") as f:
        f.write("x")
except OSError:
    ro_blocked = True

net_blocked = False
try:
    s = socket.create_connection(("1.1.1.1", 80), timeout=1)
    s.close()
except OSError:
    net_blocked = True

print(f"uid={uid} ro={ro_blocked} net={net_blocked}")
`,
        },
      ],
      entryFile: "main.py",
      stdin: "",
      timeoutMs: 3000,
      createdAt: new Date().toISOString(),
    });

    expect(result.verdict).toBe("ACCEPTED");
    expect(result.stdout?.trim()).toBe("uid=10001 ro=True net=True");
  }, 20_000);
});
