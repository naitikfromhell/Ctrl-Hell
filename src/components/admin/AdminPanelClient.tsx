"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Megaphone,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trophy,
  Users,
} from "lucide-react";
import type { AnnouncementSeverity, UserRole } from "@prisma/client";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";

type AdminTab =
  | "health"
  | "problems"
  | "contests"
  | "flagged"
  | "users"
  | "announcements";

interface HealthPayload {
  metrics: {
    totalUsers: number;
    totalProblems: number;
    publishedProblems: number;
    totalSubmissions: number;
    flaggedSubmissions: number;
    totalContests: number;
  };
  queues: {
    judge: Record<string, number>;
    compiler: Record<string, number>;
  };
  recentErrors: Array<{
    id: string;
    language: string;
    verdict: string;
    runtimeError: string | null;
    username: string;
    problemSlug: string;
    problemTitle: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    targetType: string;
    targetId: string;
    actorUsername: string;
    createdAt: string;
  }>;
}

interface AdminProblemRow {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  topics: string[];
  isPublished: boolean;
  referenceLanguage: string;
  testCaseCount: number;
  submissionCount: number;
}

interface AdminContestRow {
  id: string;
  slug: string;
  title: string;
  startsAt: string;
  endsAt: string;
  isRated: boolean;
  isPublished: boolean;
  ratingProcessedAt: string | null;
  phase: string;
  problemCount: number;
  participantCount: number;
}

interface AdminUserRow {
  id: string;
  email: string;
  username: string | null;
  name: string | null;
  role: UserRole;
  xp: number;
  contestRating: number;
  isBanned: boolean;
  submissionCount: number;
}

interface FlaggedSubmissionRow {
  id: string;
  language: string;
  verdict: string;
  code: string;
  flagReason: string | null;
  createdAt: string;
  user: { id: string; username: string | null; email: string };
  problem: { slug: string; title: string };
  contest: { id: string; slug: string; title: string } | null;
}

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  isActive: boolean;
  authorUsername: string;
  createdAt: string;
}

export function AdminPanelClient({
  currentUserId,
  actorLabel,
}: {
  currentUserId: string;
  actorLabel: string;
}) {
  const { pushToast } = useToast();
  const [tab, setTab] = useState<AdminTab>("health");
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [problems, setProblems] = useState<AdminProblemRow[]>([]);
  const [problemSearch, setProblemSearch] = useState("");
  const [contests, setContests] = useState<AdminContestRow[]>([]);
  const [flagged, setFlagged] = useState<FlaggedSubmissionRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [validatingId, setValidatingId] = useState<string | null>(null);

  // Create Problem form state
  const [showProblemForm, setShowProblemForm] = useState(false);
  const [pSlug, setPSlug] = useState("");
  const [pTitle, setPTitle] = useState("");
  const [pDifficulty, setPDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("EASY");
  const [pTopic, setPTopic] = useState("Arrays");
  const [pStatement, setPStatement] = useState("Read two integers A and B and print their product.");
  const [pRefCode, setPRefCode] = useState("a, b = map(int, input().split())\nprint(a * b)");
  const [pTestIn, setPTestIn] = useState("6 7");
  const [pTestOut, setPTestOut] = useState("42");

  // Create Contest form state
  const [showContestForm, setShowContestForm] = useState(false);
  const [cSlug, setCSlug] = useState("");
  const [cTitle, setCTitle] = useState("");
  const [cDesc, setCDesc] = useState("Timed rated algorithmic sprint.");
  const [cProblemSlug, setCProblemSlug] = useState("signal-harmonic-gcd");

  // Create Announcement form state
  const [aTitle, setATitle] = useState("");
  const [aBody, setABody] = useState("");
  const [aSeverity, setASeverity] = useState<AnnouncementSeverity>("INFO");

  const loadTabData = useCallback(async () => {
    if (tab === "health") {
      const r = await fetch("/api/admin/health", { cache: "no-store" });
      if (r.ok) setHealth(await r.json());
    } else if (tab === "problems") {
      const r = await fetch(
        `/api/admin/problems?q=${encodeURIComponent(problemSearch)}`,
        { cache: "no-store" },
      );
      if (r.ok) setProblems((await r.json()).problems ?? []);
    } else if (tab === "contests") {
      const r = await fetch("/api/admin/contests", { cache: "no-store" });
      if (r.ok) setContests((await r.json()).contests ?? []);
    } else if (tab === "flagged") {
      const r = await fetch("/api/admin/submissions/flagged", { cache: "no-store" });
      if (r.ok) setFlagged((await r.json()).submissions ?? []);
    } else if (tab === "users") {
      const r = await fetch(
        `/api/admin/users?q=${encodeURIComponent(userSearch)}`,
        { cache: "no-store" },
      );
      if (r.ok) setUsers((await r.json()).users ?? []);
    } else if (tab === "announcements") {
      const r = await fetch("/api/admin/announcements", { cache: "no-store" });
      if (r.ok) setAnnouncements((await r.json()).announcements ?? []);
    }
  }, [tab, problemSearch, userSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTabData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadTabData]);

  async function togglePublishProblem(p: AdminProblemRow) {
    const res = await fetch(`/api/admin/problems/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !p.isPublished }),
    });
    if (res.ok) {
      setProblems((prev) =>
        prev.map((row) =>
          row.id === p.id ? { ...row, isPublished: !p.isPublished } : row,
        ),
      );
      pushToast({
        variant: "success",
        title: !p.isPublished ? "Problem published" : "Problem unpublished",
      });
    }
  }

  async function validateReference(problemId: string, title: string) {
    setValidatingId(problemId);
    try {
      const res = await fetch(`/api/admin/problems/${problemId}/validate`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast({
          variant: "error",
          title: "Validation enqueue failed",
          description: data.error ?? "Check worker status.",
        });
        setValidatingId(null);
        return;
      }

      const es = new EventSource(`/api/submissions/${data.submissionId}/stream`);
      es.onmessage = (ev) => {
        const snap = JSON.parse(ev.data) as {
          status: string;
          verdict: string;
          passedCount: number;
          totalCount: number;
        };
        if (snap.status === "COMPLETED") {
          es.close();
          setValidatingId(null);
          pushToast({
            variant: snap.verdict === "ACCEPTED" ? "success" : "error",
            title: `${title}: ${snap.verdict}`,
            description: `${snap.passedCount}/${snap.totalCount} test cases passed in Docker sandbox.`,
          });
        }
      };
      es.onerror = () => {
        es.close();
        setValidatingId(null);
      };
    } catch {
      setValidatingId(null);
    }
  }

  async function handleCreateProblem(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/problems", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: pSlug,
        title: pTitle,
        difficulty: pDifficulty,
        topics: [pTopic],
        statement: pStatement,
        inputFormat: "Space-separated values on stdin.",
        outputFormat: "Expected answer on stdout.",
        constraints: "1 <= N <= 10^5",
        editorial: "Compute the answer directly.",
        referenceSolution: pRefCode,
        referenceLanguage: "PYTHON",
        timeComplexity: "O(1)",
        spaceComplexity: "O(1)",
        isPublished: true,
        examples: [
          { input: pTestIn, output: pTestOut, explanation: "Sample case." },
        ],
        hints: ["Read input values cleanly."],
        testCases: [
          { input: pTestIn, expectedOutput: pTestOut, isPublic: true },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({
        variant: "error",
        title: "Create problem failed",
        description: data.error ?? "Invalid problem payload.",
      });
      return;
    }
    pushToast({ variant: "success", title: `Created ${data.problem.slug}` });
    setShowProblemForm(false);
    setPSlug("");
    setPTitle("");
    await loadTabData();
  }

  async function handleCreateContest(e: FormEvent) {
    e.preventDefault();
    const startsAt = new Date(Date.now() + 60_000).toISOString();
    const endsAt = new Date(Date.now() + 7200_000).toISOString();
    const res = await fetch("/api/admin/contests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: cSlug,
        title: cTitle,
        description: cDesc,
        rules: "ICPC penalty rules apply.",
        startsAt,
        endsAt,
        isRated: true,
        penaltyMinutes: 10,
        isPublished: true,
        problems: [{ problemSlug: cProblemSlug, orderLabel: "A", points: 100 }],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({
        variant: "error",
        title: "Create contest failed",
        description: data.error ?? "Check inputs.",
      });
      return;
    }
    pushToast({ variant: "success", title: `Created contest ${data.contest.slug}` });
    setShowContestForm(false);
    setCSlug("");
    setCTitle("");
    await loadTabData();
  }

  async function finalizeRatings(contestId: string) {
    const res = await fetch(`/api/admin/contests/${contestId}/finalize-ratings`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({
        variant: "error",
        title: "Rating finalization skipped",
        description: data.error ?? "Contest must end first.",
      });
      return;
    }
    pushToast({
      variant: "success",
      title: "Ratings finalized",
      description: `Updated ratings for ${data.updatedCount} participants.`,
    });
    await loadTabData();
  }

  async function handleFlaggedAction(
    submissionId: string,
    action: "CLEAR" | "DISQUALIFY",
  ) {
    const res = await fetch(`/api/admin/submissions/${submissionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      setFlagged((prev) => prev.filter((s) => s.id !== submissionId));
      pushToast({ variant: "success", title: `Submission ${action.toLowerCase()}ed` });
    }
  }

  async function updateUser(
    id: string,
    patch: { role?: UserRole; isBanned?: boolean },
  ) {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast({
        variant: "error",
        title: "User update failed",
        description: data.error ?? "Check permissions.",
      });
      return;
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? { ...u, role: data.user.role, isBanned: data.user.isBanned }
          : u,
      ),
    );
    pushToast({ variant: "success", title: "User updated" });
  }

  async function createAnnouncement(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: aTitle,
        body: aBody,
        severity: aSeverity,
        isActive: true,
      }),
    });
    if (res.ok) {
      setATitle("");
      setABody("");
      pushToast({ variant: "success", title: "Announcement published" });
      await loadTabData();
    }
  }

  async function toggleAnnouncement(ann: AnnouncementRow) {
    await fetch(`/api/admin/announcements/${ann.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !ann.isActive }),
    });
    await loadTabData();
  }

  async function deleteAnnouncement(id: string) {
    await fetch(`/api/admin/announcements/${id}`, { method: "DELETE" });
    await loadTabData();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="crimson">RBAC ADMIN PANEL</Badge>
            <span className="font-mono text-xs text-ink-muted">
              Signed in as @{actorLabel}
            </span>
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">
            Platform Command & Moderation
          </h1>
        </div>

        <Button variant="outline" size="sm" onClick={() => void loadTabData()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {(
          [
            { id: "health", label: "Health & Queues", icon: Activity },
            { id: "problems", label: "Problems", icon: CheckCircle2 },
            { id: "contests", label: "Contests", icon: Trophy },
            { id: "flagged", label: "Flagged Review", icon: AlertTriangle },
            { id: "users", label: "Users", icon: Users },
            { id: "announcements", label: "Announcements", icon: Megaphone },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-mono text-xs font-medium cursor-pointer transition-colors ${
                tab === item.id
                  ? "bg-elevated border border-line-strong text-ink"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-crimson" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "health" && health && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Users", value: health.metrics.totalUsers },
              {
                label: "Problems",
                value: `${health.metrics.publishedProblems}/${health.metrics.totalProblems}`,
              },
              { label: "Submissions", value: health.metrics.totalSubmissions },
              { label: "Flagged", value: health.metrics.flaggedSubmissions },
              { label: "Judge Active", value: health.queues.judge.active ?? 0 },
              { label: "Judge Waiting", value: health.queues.judge.waiting ?? 0 },
            ].map((stat) => (
              <Card key={stat.label}>
                <CardContent className="p-4">
                  <p className="font-mono text-[10px] uppercase text-ink-muted">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink">
                    {stat.value}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Execution Failures</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {health.recentErrors.length === 0 ? (
                  <p className="font-mono text-xs text-ink-muted">
                    No runtime/judge errors recorded.
                  </p>
                ) : (
                  health.recentErrors.map((e) => (
                    <div
                      key={e.id}
                      className="rounded border border-line bg-code p-2.5 font-mono text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-ink">
                          @{e.username} · {e.problemTitle} ({e.language})
                        </span>
                        <Badge variant="danger">{e.verdict}</Badge>
                      </div>
                      {e.runtimeError && (
                        <p className="text-[11px] text-ink-muted truncate">
                          {e.runtimeError}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Admin Audit Log</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {health.auditLogs.length === 0 ? (
                  <p className="font-mono text-xs text-ink-muted">
                    No admin audit actions logged yet.
                  </p>
                ) : (
                  health.auditLogs.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded border border-line bg-code px-3 py-2 font-mono text-xs"
                    >
                      <span>
                        <strong className="text-orange">{a.action}</strong>{" "}
                        <span className="text-ink-muted">
                          ({a.targetType}) by @{a.actorUsername}
                        </span>
                      </span>
                      <span className="text-[10px] text-ink-muted">
                        {new Date(a.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === "problems" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Input
              value={problemSearch}
              onChange={(e) => setProblemSearch(e.target.value)}
              placeholder="Filter problems by title or slug..."
              className="max-w-sm"
            />
            <Button onClick={() => setShowProblemForm((s) => !s)} size="sm">
              <Plus className="h-3.5 w-3.5" />
              New Official Problem
            </Button>
          </div>

          {showProblemForm && (
            <Card>
              <CardContent className="p-5">
                <form onSubmit={handleCreateProblem} className="space-y-3">
                  <div className="grid gap-3 md:grid-cols-4">
                    <Input
                      value={pSlug}
                      onChange={(e) => setPSlug(e.target.value)}
                      placeholder="slug-name"
                      required
                    />
                    <Input
                      value={pTitle}
                      onChange={(e) => setPTitle(e.target.value)}
                      placeholder="Problem Title"
                      required
                    />
                    <Select
                      value={pDifficulty}
                      onChange={(e) =>
                        setPDifficulty(e.target.value as "EASY" | "MEDIUM" | "HARD")
                      }
                    >
                      <option value="EASY">EASY</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HARD">HARD</option>
                    </Select>
                    <Input
                      value={pTopic}
                      onChange={(e) => setPTopic(e.target.value)}
                      placeholder="Topic"
                      required
                    />
                  </div>
                  <Textarea
                    rows={2}
                    value={pStatement}
                    onChange={(e) => setPStatement(e.target.value)}
                    required
                  />
                  <div className="grid gap-3 md:grid-cols-3">
                    <Textarea
                      rows={3}
                      value={pRefCode}
                      onChange={(e) => setPRefCode(e.target.value)}
                      placeholder="Python Reference Solution"
                      className="font-mono text-xs"
                    />
                    <Textarea
                      rows={3}
                      value={pTestIn}
                      onChange={(e) => setPTestIn(e.target.value)}
                      placeholder="Public Test Input"
                      className="font-mono text-xs"
                    />
                    <Textarea
                      rows={3}
                      value={pTestOut}
                      onChange={(e) => setPTestOut(e.target.value)}
                      placeholder="Expected Stdout"
                      className="font-mono text-xs"
                    />
                  </div>
                  <Button type="submit" size="sm">
                    Save & Publish Problem
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-0 divide-y divide-line">
              {problems.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">{p.title}</p>
                    <p className="font-mono text-[11px] text-ink-muted">
                      /{p.slug} · {p.difficulty} · {p.testCaseCount} cases ·{" "}
                      {p.submissionCount} subs
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={validatingId === p.id}
                      onClick={() => void validateReference(p.id, p.title)}
                    >
                      <Play className="h-3 w-3" />
                      {validatingId === p.id ? "Validating..." : "Validate Ref"}
                    </Button>
                    <Button
                      size="sm"
                      variant={p.isPublished ? "secondary" : "primary"}
                      onClick={() => void togglePublishProblem(p)}
                    >
                      {p.isPublished ? "Unpublish" : "Publish"}
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "contests" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setShowContestForm((s) => !s)}>
              <Plus className="h-3.5 w-3.5" />
              Create Rated Contest
            </Button>
          </div>

          {showContestForm && (
            <Card>
              <CardContent className="p-5">
                <form onSubmit={handleCreateContest} className="grid gap-3 md:grid-cols-2">
                  <Input
                    value={cSlug}
                    onChange={(e) => setCSlug(e.target.value)}
                    placeholder="contest-slug"
                    required
                  />
                  <Input
                    value={cTitle}
                    onChange={(e) => setCTitle(e.target.value)}
                    placeholder="Contest Title"
                    required
                  />
                  <Input
                    value={cDesc}
                    onChange={(e) => setCDesc(e.target.value)}
                    placeholder="Description"
                    required
                  />
                  <Input
                    value={cProblemSlug}
                    onChange={(e) => setCProblemSlug(e.target.value)}
                    placeholder="Problem A slug"
                    required
                  />
                  <div>
                    <Button type="submit" size="sm">
                      Launch Contest
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-0 divide-y divide-line">
              {contests.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{c.title}</span>
                      <Badge variant="outline">{c.phase}</Badge>
                      {c.ratingProcessedAt && (
                        <Badge variant="success">Ratings Applied</Badge>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-ink-muted">
                      /{c.slug} · {c.problemCount} problems · {c.participantCount} registered
                    </p>
                  </div>

                  {c.phase === "ENDED" && c.isRated && !c.ratingProcessedAt && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void finalizeRatings(c.id)}
                    >
                      Finalize Ratings
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "flagged" && (
        <div className="space-y-4">
          {flagged.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center font-mono text-xs text-ink-muted">
                No flagged submissions pending review.
              </CardContent>
            </Card>
          ) : (
            flagged.map((sub) => (
              <Card key={sub.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-ink">
                        @{sub.user.username ?? sub.user.email}
                      </span>{" "}
                      <span className="text-xs text-ink-secondary">
                        on {sub.problem.title} ({sub.language})
                      </span>
                      {sub.contest && (
                        <Badge variant="orange" className="ml-2">
                          {sub.contest.title}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleFlaggedAction(sub.id, "CLEAR")}
                      >
                        Clear Flag
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          void handleFlaggedAction(sub.id, "DISQUALIFY")
                        }
                      >
                        Disqualify
                      </Button>
                    </div>
                  </div>
                  {sub.flagReason && (
                    <p className="font-mono text-xs text-amber-400">
                      <ShieldAlert className="mr-1 inline h-3.5 w-3.5" />
                      {sub.flagReason}
                    </p>
                  )}
                  <pre className="max-h-40 overflow-auto rounded border border-line bg-code p-3 font-mono text-[11px] text-ink-secondary">
                    {sub.code}
                  </pre>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <Input
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search users by email, username, or name..."
            className="max-w-sm"
          />
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-line bg-elevated/50 text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">XP / Rating</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {users.map((u) => {
                    const isSelf = u.id === currentUserId;
                    return (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-ink">
                            @{u.username ?? "no-handle"}
                          </div>
                          <div className="text-[11px] text-ink-muted">
                            {u.email}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">
                          {u.xp} XP · {u.contestRating}
                        </td>
                        <td className="px-4 py-3">
                          <Select
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) =>
                              void updateUser(u.id, {
                                role: e.target.value as UserRole,
                              })
                            }
                            className="h-8 w-36 text-xs"
                          >
                            <option value="USER">USER</option>
                            <option value="MODERATOR">MODERATOR</option>
                            <option value="ADMIN">ADMIN</option>
                          </Select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant={u.isBanned ? "primary" : "outline"}
                            disabled={isSelf}
                            onClick={() =>
                              void updateUser(u.id, { isBanned: !u.isBanned })
                            }
                          >
                            {isSelf
                              ? "Current Admin"
                              : u.isBanned
                                ? "Unban"
                                : "Suspend"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "announcements" && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <form onSubmit={createAnnouncement} className="grid gap-3 md:grid-cols-4">
                <Input
                  value={aTitle}
                  onChange={(e) => setATitle(e.target.value)}
                  placeholder="Announcement title"
                  required
                />
                <Input
                  value={aBody}
                  onChange={(e) => setABody(e.target.value)}
                  placeholder="Announcement message"
                  className="md:col-span-2"
                  required
                />
                <div className="flex gap-2">
                  <Select
                    value={aSeverity}
                    onChange={(e) =>
                      setASeverity(e.target.value as AnnouncementSeverity)
                    }
                  >
                    <option value="INFO">INFO</option>
                    <option value="CONTEST">CONTEST</option>
                    <option value="WARNING">WARNING</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </Select>
                  <Button type="submit" size="sm">
                    Post
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0 divide-y divide-line">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{a.severity}</Badge>
                      <span className="font-semibold text-ink">{a.title}</span>
                      <Badge variant={a.isActive ? "success" : "danger"}>
                        {a.isActive ? "ACTIVE" : "INACTIVE"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-ink-secondary">{a.body}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void toggleAnnouncement(a)}
                    >
                      {a.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void deleteAnnouncement(a.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
