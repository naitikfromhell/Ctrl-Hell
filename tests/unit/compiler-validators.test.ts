import { describe, expect, it } from "vitest";
import { compilerRunSchema } from "@/lib/validators/compiler";
import { parseCompilerDiagnostics } from "@/lib/languages";

describe("compiler validators and diagnostics", () => {
  it("accepts valid multi-file compiler payload", () => {
    const res = compilerRunSchema.safeParse({
      language: "CPP20",
      files: [
        { name: "main.cpp", content: '#include "helper.h"\nint main(){return 0;}' },
        { name: "helper.h", content: "#pragma once\n" },
      ],
      entryFile: "main.cpp",
      stdin: "42",
      timeoutMs: 2500,
    });
    expect(res.success).toBe(true);
  });

  it("rejects path traversal, missing entryFile, and duplicate filenames", () => {
    const traversal = compilerRunSchema.safeParse({
      language: "PYTHON",
      files: [{ name: "../../etc/passwd", content: "print(1)" }],
      entryFile: "../../etc/passwd",
    });
    expect(traversal.success).toBe(false);

    const missingEntry = compilerRunSchema.safeParse({
      language: "PYTHON",
      files: [{ name: "main.py", content: "print(1)" }],
      entryFile: "other.py",
    });
    expect(missingEntry.success).toBe(false);

    const dupFiles = compilerRunSchema.safeParse({
      language: "PYTHON",
      files: [
        { name: "main.py", content: "print(1)" },
        { name: "main.py", content: "print(2)" },
      ],
      entryFile: "main.py",
    });
    expect(dupFiles.success).toBe(false);
  });

  it("parses line-numbered diagnostics from g++, tsc, and rustc", () => {
    const cppErr = `main.cpp:7:5: error: 'undeclared_var' was not declared in this scope`;
    const cppParsed = parseCompilerDiagnostics(cppErr, "main.cpp");
    expect(cppParsed[0]).toMatchObject({
      file: "main.cpp",
      line: 7,
      column: 5,
    });

    const tsErr = `main.ts(4,12): error TS2322: Type 'string' is not assignable to type 'number'.`;
    const tsParsed = parseCompilerDiagnostics(tsErr, "main.ts");
    expect(tsParsed[0]).toMatchObject({
      file: "main.ts",
      line: 4,
      column: 12,
    });

    const rsErr = `error[E0425]: cannot find value \`x\` in this scope\n --> main.rs:3:20`;
    const rsParsed = parseCompilerDiagnostics(rsErr, "main.rs");
    expect(rsParsed[0]).toMatchObject({
      file: "main.rs",
      line: 3,
      column: 20,
    });
  });
});
