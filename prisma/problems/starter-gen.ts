import type { ProgrammingLanguage } from "@prisma/client";
import type { ProblemSeedSpec } from "./types";

export function buildStarterCodesForProblem(
  problem: ProblemSeedSpec,
): Array<{ language: ProgrammingLanguage; code: string }> {
  const headerComment = `${problem.title} (${problem.difficulty}) — Read from stdin, write to stdout.`;

  return [
    {
      language: "CPP20",
      code: `// ${headerComment}
#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  // TODO: Parse input and print result
  return 0;
}
`,
    },
    {
      language: "CPP23",
      code: `// ${headerComment}
#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  // TODO: Parse input and print result
  return 0;
}
`,
    },
    {
      language: "CPP17",
      code: `// ${headerComment}
#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  // TODO: Parse input and print result
  return 0;
}
`,
    },
    {
      language: "C",
      code: `/* ${headerComment} */
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  /* TODO: Read input via scanf/fgets and print result */
  return 0;
}
`,
    },
    {
      language: "PYTHON",
      code: `# ${headerComment}
import sys

def solve() -> None:
    data = sys.stdin.read().splitlines()
    # TODO: Implement solution and print output

if __name__ == "__main__":
    solve()
`,
    },
    {
      language: "JAVA",
      code: `// ${headerComment}
import java.io.*;
import java.util.*;

public class Main {
  public static void main(String[] args) throws Exception {
    BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
    // TODO: Parse input and print result
  }
}
`,
    },
    {
      language: "JAVASCRIPT",
      code: `// ${headerComment}
const fs = require("fs");

function solve(input) {
  // TODO: Implement solution
}

const raw = fs.readFileSync(0, "utf8");
solve(raw);
`,
    },
    {
      language: "TYPESCRIPT",
      code: `// ${headerComment}
import * as fs from "fs";

function solve(input: string): void {
  // TODO: Implement solution
  void input;
}

const raw: string = fs.readFileSync(0, "utf8");
solve(raw);
`,
    },
    {
      language: "GO",
      code: `// ${headerComment}
package main

import (
	"bufio"
	"os"
)

func main() {
	in := bufio.NewReader(os.Stdin)
	_ = in
	// TODO: Parse input and print result
}
`,
    },
    {
      language: "RUST",
      code: `// ${headerComment}
use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    // TODO: Parse input and print result
}
`,
    },
  ];
}
