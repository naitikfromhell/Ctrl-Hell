"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Code2, Plus, Terminal } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";

interface CustomProblemSummary {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  topics: string[];
  testCaseCount: number;
}

export default function CustomProblemsPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [mine, setMine] = useState<CustomProblemSummary[]>([]);
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [topic, setTopic] = useState("Arrays");
  const [statement, setStatement] = useState("");
  const [inputFormat, setInputFormat] = useState("Standard input integers.");
  const [outputFormat, setOutputFormat] = useState("Single output integer.");
  const [constraints, setConstraints] = useState("1 <= n <= 10^5");
  const [sampleIn, setSampleIn] = useState("5 7");
  const [sampleOut, setSampleOut] = useState("12");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/problems/custom")
      .then((r) => (r.ok ? r.json() : { problems: [] }))
      .then((d) => setMine(d.problems ?? []))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/problems/custom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          difficulty,
          topics: [topic],
          statement,
          inputFormat,
          outputFormat,
          constraints,
          testCases: [
            {
              input: sampleIn,
              expectedOutput: sampleOut,
              isPublic: true,
              explanation: "Custom sample case",
            },
          ],
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        pushToast({
          variant: "error",
          title: "Creation failed",
          description: payload.error ?? "Check all required fields.",
        });
        return;
      }
      pushToast({
        variant: "success",
        title: "Custom problem created",
        description: `Opening ${payload.problem.title}...`,
      });
      router.push(`/problems/${payload.problem.slug}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-line pb-5">
        <span className="font-mono text-xs uppercase tracking-widest text-crimson">
          Sandbox Authoring
        </span>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">
          Custom Practice Problems
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Author private coding drills with custom test cases and test your solutions in the isolated Docker judge.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4 text-crimson" />
            Create Custom Problem
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="md:col-span-1">
                <label className="mb-1 block font-mono text-xs text-ink-secondary">
                  Title
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Custom Two-Sum Drill"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs text-ink-secondary">
                  Difficulty
                </label>
                <Select
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as "EASY" | "MEDIUM" | "HARD")
                  }
                >
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs text-ink-secondary">
                  Topic
                </label>
                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-xs text-ink-secondary">
                Problem Statement
              </label>
              <Textarea
                rows={4}
                value={statement}
                onChange={(e) => setStatement(e.target.value)}
                placeholder="Describe the problem clearly..."
                required
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-xs text-ink-secondary">
                  Input Format
                </label>
                <Input
                  value={inputFormat}
                  onChange={(e) => setInputFormat(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs text-ink-secondary">
                  Output Format
                </label>
                <Input
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs text-ink-secondary">
                  Constraints
                </label>
                <Input
                  value={constraints}
                  onChange={(e) => setConstraints(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-xs text-ink-secondary">
                  Test Case Stdin
                </label>
                <Textarea
                  rows={3}
                  value={sampleIn}
                  onChange={(e) => setSampleIn(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs text-ink-secondary">
                  Expected Stdout
                </label>
                <Textarea
                  rows={3}
                  value={sampleOut}
                  onChange={(e) => setSampleOut(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create & Launch Workspace"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {mine.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Terminal className="h-4 w-4 text-orange" />
              Your Custom Problems
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-line">
            {mine.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-5 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <Code2 className="h-4 w-4 text-crimson" />
                  <Link
                    href={`/problems/${p.slug}`}
                    className="font-medium text-ink hover:text-crimson"
                  >
                    {p.title}
                  </Link>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{p.difficulty}</Badge>
                  <span className="font-mono text-xs text-ink-muted">
                    {p.testCaseCount} case(s)
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
