import type { ProgrammingLanguage } from "@prisma/client";

export interface LanguageConfig {
  id: ProgrammingLanguage;
  label: string;
  shortLabel: string;
  monacoLanguage: string;
  defaultFilename: string;
  extension: string;
  isCompiled: boolean;
  starterCode: string;
}

export interface CompilerDiagnostic {
  file: string;
  line: number;
  column: number;
  message: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageConfig[] = [
  {
    id: "CPP20",
    label: "C++20 (g++ 13)",
    shortLabel: "C++20",
    monacoLanguage: "cpp",
    defaultFilename: "main.cpp",
    extension: "cpp",
    isCompiled: true,
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  long long n;
  if (cin >> n) {
    cout << n * (n + 1) / 2 << '\\n';
  } else {
    cout << "Ctrl+Hell C++20 Ready\\n";
  }
  return 0;
}
`,
  },
  {
    id: "CPP23",
    label: "C++23 (g++ 13)",
    shortLabel: "C++23",
    monacoLanguage: "cpp",
    defaultFilename: "main.cpp",
    extension: "cpp",
    isCompiled: true,
    starterCode: `#include <iostream>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  long long n;
  if (cin >> n) {
    cout << n * (n + 1) / 2 << '\\n';
  } else {
    cout << "Ctrl+Hell C++23 Ready\\n";
  }
  return 0;
}
`,
  },
  {
    id: "CPP17",
    label: "C++17 (g++ 13)",
    shortLabel: "C++17",
    monacoLanguage: "cpp",
    defaultFilename: "main.cpp",
    extension: "cpp",
    isCompiled: true,
    starterCode: `#include <iostream>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  long long n;
  if (cin >> n) {
    cout << n * (n + 1) / 2 << '\\n';
  } else {
    cout << "Ctrl+Hell C++17 Ready\\n";
  }
  return 0;
}
`,
  },
  {
    id: "C",
    label: "C17 (gcc 13)",
    shortLabel: "C",
    monacoLanguage: "c",
    defaultFilename: "main.c",
    extension: "c",
    isCompiled: true,
    starterCode: `#include <stdio.h>

int main(void) {
  long long n;
  if (scanf("%lld", &n) == 1) {
    printf("%lld\\n", n * (n + 1) / 2);
  } else {
    printf("Ctrl+Hell C17 Ready\\n");
  }
  return 0;
}
`,
  },
  {
    id: "PYTHON",
    label: "Python 3.12",
    shortLabel: "Python",
    monacoLanguage: "python",
    defaultFilename: "main.py",
    extension: "py",
    isCompiled: false,
    starterCode: `import sys

def solve() -> None:
    data = sys.stdin.read().strip().split()
    if data:
        n = int(data[0])
        print(n * (n + 1) // 2)
    else:
        print("Ctrl+Hell Python 3.12 Ready")

if __name__ == "__main__":
    solve()
`,
  },
  {
    id: "JAVA",
    label: "Java 21 (OpenJDK)",
    shortLabel: "Java",
    monacoLanguage: "java",
    defaultFilename: "Main.java",
    extension: "java",
    isCompiled: true,
    starterCode: `import java.util.Scanner;

public class Main {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in);
    if (sc.hasNextLong()) {
      long n = sc.nextLong();
      System.out.println(n * (n + 1) / 2);
    } else {
      System.out.println("Ctrl+Hell Java 21 Ready");
    }
  }
}
`,
  },
  {
    id: "JAVASCRIPT",
    label: "JavaScript (Node.js)",
    shortLabel: "JS",
    monacoLanguage: "javascript",
    defaultFilename: "main.js",
    extension: "js",
    isCompiled: false,
    starterCode: `const fs = require("fs");

const raw = fs.readFileSync(0, "utf8").trim();
if (raw) {
  const n = BigInt(raw.split(/\\s+/)[0]);
  console.log(((n * (n + 1n)) / 2n).toString());
} else {
  console.log("Ctrl+Hell Node.js Ready");
}
`,
  },
  {
    id: "TYPESCRIPT",
    label: "TypeScript (tsc + Node)",
    shortLabel: "TS",
    monacoLanguage: "typescript",
    defaultFilename: "main.ts",
    extension: "ts",
    isCompiled: true,
    starterCode: `import * as fs from "fs";

const raw: string = fs.readFileSync(0, "utf8").trim();
if (raw.length > 0) {
  const n = Number(raw.split(/\\s+/)[0]);
  console.log((n * (n + 1)) / 2);
} else {
  console.log("Ctrl+Hell TypeScript Ready");
}
`,
  },
  {
    id: "GO",
    label: "Go 1.22",
    shortLabel: "Go",
    monacoLanguage: "go",
    defaultFilename: "main.go",
    extension: "go",
    isCompiled: true,
    starterCode: `package main

import (
	"fmt"
)

func main() {
	var n int64
	if _, err := fmt.Scan(&n); err == nil {
		fmt.Println(n * (n + 1) / 2)
	} else {
		fmt.Println("Ctrl+Hell Go Ready")
	}
}
`,
  },
  {
    id: "RUST",
    label: "Rust (rustc)",
    shortLabel: "Rust",
    monacoLanguage: "rust",
    defaultFilename: "main.rs",
    extension: "rs",
    isCompiled: true,
    starterCode: `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    if let Some(Ok(n)) = input.split_whitespace().next().map(str::parse::<i64>) {
        println!("{}", n * (n + 1) / 2);
    } else {
        println!("Ctrl+Hell Rust Ready");
    }
}
`,
  },
] as const;

export function getLanguageConfig(id: ProgrammingLanguage): LanguageConfig {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.id === id) ?? SUPPORTED_LANGUAGES[0]
  );
}

/**
 * Extracts file, line, column, and message from compiler diagnostics
 * (gcc/g++, javac, tsc, go, rustc) for Monaco marker highlighting.
 */
export function parseCompilerDiagnostics(
  compileOutput: string | null | undefined,
  fallbackFile = "main",
): CompilerDiagnostic[] {
  if (!compileOutput) return [];
  const diagnostics: CompilerDiagnostic[] = [];
  const lines = compileOutput.split("\n");

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // gcc / g++ / go: file.cpp:12:5: error: ...
    const cStyle = line.match(
      /^([a-zA-Z0-9_./-]+\.[a-zA-Z0-9]+):(\d+):(?:(\d+):)?\s*(?:error|warning|fatal error)?:?\s*(.+)$/i,
    );
    if (cStyle && (line.includes("error:") || line.includes("undefined") || cStyle[3])) {
      diagnostics.push({
        file: cStyle[1].split("/").pop() || fallbackFile,
        line: Number(cStyle[2]),
        column: cStyle[3] ? Number(cStyle[3]) : 1,
        message: cStyle[4].trim(),
      });
      continue;
    }

    // TypeScript tsc: main.ts(4,12): error TS2322: ...
    const tsStyle = line.match(
      /^([a-zA-Z0-9_./-]+\.ts)\((\d+),(\d+)\):\s*error\s+TS\d+:\s*(.+)$/,
    );
    if (tsStyle) {
      diagnostics.push({
        file: tsStyle[1].split("/").pop() || fallbackFile,
        line: Number(tsStyle[2]),
        column: Number(tsStyle[3]),
        message: tsStyle[4].trim(),
      });
      continue;
    }

    // Rust rustc: --> main.rs:4:5
    const rustStyle = line.match(/^-->\s*([a-zA-Z0-9_./-]+\.rs):(\d+):(\d+)$/);
    if (rustStyle) {
      diagnostics.push({
        file: rustStyle[1].split("/").pop() || fallbackFile,
        line: Number(rustStyle[2]),
        column: Number(rustStyle[3]),
        message: "Compilation error on this line",
      });
    }
  }

  return diagnostics.slice(0, 20);
}
