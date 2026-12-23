import { createHash } from "node:crypto";
import type { Prisma, SubmissionVerdict } from "@prisma/client";
import { prisma } from "./prisma";
import { createNotification } from "./notifications";
import { getHellRankForXp } from "./hell-rank";

export type ContestPhase = "UPCOMING" | "LIVE" | "ENDED";

const PENALTY_VERDICTS = new Set<SubmissionVerdict>([
  "WRONG_ANSWER",
  "TIME_LIMIT_EXCEEDED",
  "MEMORY_LIMIT_EXCEEDED",
  "RUNTIME_ERROR",
  "OUTPUT_LIMIT_EXCEEDED",
]);

export function getContestPhase(
  contest: { startsAt: Date; endsAt: Date },
  now: Date = new Date(),
): ContestPhase {
  if (now.getTime() < contest.startsAt.getTime()) return "UPCOMING";
  if (now.getTime() <= contest.endsAt.getTime()) return "LIVE";
  return "ENDED";
}

/**
 * Normalizes source code by stripping comments and collapsing whitespace for
 * basic duplicate-submission flagging within the same contest. This is an
 * integrity signal for moderator review—not a claim of perfect plagiarism detection.
 */
export function normalizeCodeFingerprint(code: string): {
  normalizedLength: number;
  fingerprint: string;
} {
  const stripped = code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/#.*$/gm, "")
    .replace(/\s+/g, "");
  const fingerprint = createHash("sha256").update(stripped).digest("hex");
  return { normalizedLength: stripped.length, fingerprint };
}

export async function checkContestSubmissionIntegrity(params: {
  contestId: string;
  problemId: string;
  userId: string;
  code: string;
}): Promise<{ isFlagged: boolean; flagReason: string | null }> {
  const target = normalizeCodeFingerprint(params.code);
  if (target.normalizedLength < 45) {
    return { isFlagged: false, flagReason: null };
  }

  const peerSubmissions = await prisma.submission.findMany({
    where: {
      contestId: params.contestId,
      problemId: params.problemId,
      userId: { not: params.userId },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      userId: true,
      code: true,
    },
  });

  for (const peer of peerSubmissions) {
    const peerFp = normalizeCodeFingerprint(peer.code);
    if (peerFp.fingerprint === target.fingerprint) {
      return {
        isFlagged: true,
        flagReason:
          "Exact normalized code match detected against another participant in the same contest (flagged for manual review).",
      };
    }
  }

  return { isFlagged: false, flagReason: null };
}

export async function recalculateContestStandings(
  tx: Prisma.TransactionClient,
  contestId: string,
) {
  await tx.$queryRaw`SELECT id FROM "Contest" WHERE id = ${contestId} FOR UPDATE`;
  const contest = await tx.contest.findUnique({
    where: { id: contestId },
    select: {
      id: true,
      startsAt: true,
      endsAt: true,
      penaltyMinutes: true,
      problems: { select: { problemId: true, points: true } },
      participants: {
        select: { id: true, userId: true, registeredAt: true },
      },
    },
  });

  if (!contest) return;

  const pointsByProblem = new Map(
    contest.problems.map((p) => [p.problemId, p.points]),
  );

  const submissions = await tx.submission.findMany({
    where: {
      contestId,
      isFlagged: false,
      createdAt: {
        gte: contest.startsAt,
        lte: contest.endsAt,
      },
    },
    orderBy: { createdAt: "asc" },
    select: {
      userId: true,
      problemId: true,
      verdict: true,
      createdAt: true,
    },
  });

  const userProblemState = new Map<
    string,
    Map<string, { solved: boolean; wrongCount: number; penaltyAdded: number }>
  >();

  for (const sub of submissions) {
    if (!pointsByProblem.has(sub.problemId)) continue;
    let probMap = userProblemState.get(sub.userId);
    if (!probMap) {
      probMap = new Map();
      userProblemState.set(sub.userId, probMap);
    }

    const st = probMap.get(sub.problemId) ?? {
      solved: false,
      wrongCount: 0,
      penaltyAdded: 0,
    };

    if (st.solved) continue;

    if (sub.verdict === "ACCEPTED") {
      const minutes = Math.max(
        0,
        Math.floor(
          (sub.createdAt.getTime() - contest.startsAt.getTime()) / 60_000,
        ),
      );
      st.solved = true;
      st.penaltyAdded = minutes + st.wrongCount * contest.penaltyMinutes;
      probMap.set(sub.problemId, st);
    } else if (PENALTY_VERDICTS.has(sub.verdict)) {
      st.wrongCount += 1;
      probMap.set(sub.problemId, st);
    }
  }

  const computed = contest.participants.map((p) => {
    const probMap = userProblemState.get(p.userId);
    let score = 0;
    let penalty = 0;
    if (probMap) {
      for (const [problemId, st] of probMap.entries()) {
        if (st.solved) {
          score += pointsByProblem.get(problemId) ?? 0;
          penalty += st.penaltyAdded;
        }
      }
    }
    return {
      participantId: p.id,
      userId: p.userId,
      registeredAt: p.registeredAt,
      score,
      penalty,
    };
  });

  computed.sort(
    (a, b) =>
      b.score - a.score ||
      a.penalty - b.penalty ||
      a.registeredAt.getTime() - b.registeredAt.getTime(),
  );

  let currentRank = 1;
  for (let i = 0; i < computed.length; i += 1) {
    if (
      i > 0 &&
      (computed[i].score !== computed[i - 1].score ||
        computed[i].penalty !== computed[i - 1].penalty)
    ) {
      currentRank = i + 1;
    }

    await tx.contestParticipant.update({
      where: { id: computed[i].participantId },
      data: {
        score: computed[i].score,
        penalty: computed[i].penalty,
        rank: currentRank,
      },
    });
  }
}

/**
 * Pure multi-player Codeforces-style expected-rank Elo rating update.
 */
export function computeEloContestRatings(
  entries: Array<{ userId: string; rank: number; currentRating: number }>,
): Array<{
  userId: string;
  ratingBefore: number;
  ratingAfter: number;
  delta: number;
}> {
  if (entries.length === 0) return [];
  if (entries.length === 1) {
    const only = entries[0];
    return [
      {
        userId: only.userId,
        ratingBefore: only.currentRating,
        ratingAfter: only.currentRating,
        delta: 0,
      },
    ];
  }

  function expectedRankFor(rating: number, index: number): number {
    let seed = 1;
    for (let j = 0; j < entries.length; j += 1) {
      if (j === index) continue;
      const other = entries[j].currentRating;
      seed += 1 / (1 + Math.pow(10, (rating - other) / 400));
    }
    return seed;
  }

  const rawDeltas = entries.map((entry, idx) => {
    const expectedSeed = expectedRankFor(entry.currentRating, idx);
    const geometricTarget = Math.sqrt(expectedSeed * Math.max(1, entry.rank));

    let low = 100;
    let high = 4000;
    for (let iter = 0; iter < 32; iter += 1) {
      const mid = (low + high) / 2;
      if (expectedRankFor(mid, idx) < geometricTarget) {
        high = mid;
      } else {
        low = mid;
      }
    }

    const perfRating = (low + high) / 2;
    const rawDelta = Math.round((perfRating - entry.currentRating) / 2);
    return Math.max(-150, Math.min(150, rawDelta));
  });

  // Zero-sum inflation clamp
  const avgDelta = Math.round(
    rawDeltas.reduce((acc, d) => acc + d, 0) / rawDeltas.length,
  );

  return entries.map((entry, idx) => {
    const delta = rawDeltas[idx] - avgDelta;
    const ratingAfter = Math.max(100, entry.currentRating + delta);
    return {
      userId: entry.userId,
      ratingBefore: entry.currentRating,
      ratingAfter,
      delta: ratingAfter - entry.currentRating,
    };
  });
}

export async function finalizeContestRatings(contestId: string): Promise<{
  processed: boolean;
  updatedCount: number;
  reason?: string;
}> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Contest" WHERE id = ${contestId} FOR UPDATE`;
    const contest = await tx.contest.findUnique({
      where: { id: contestId },
      select: {
        id: true,
        slug: true,
        title: true,
        endsAt: true,
        isRated: true,
        ratingProcessedAt: true,
      },
    });

    if (!contest) {
      return { processed: false, updatedCount: 0, reason: "Contest not found." };
    }
    if (!contest.isRated) {
      return { processed: false, updatedCount: 0, reason: "Contest is unrated." };
    }
    if (contest.ratingProcessedAt) {
      return { processed: false, updatedCount: 0, reason: "Already finalized." };
    }
    if (Date.now() <= contest.endsAt.getTime()) {
      return { processed: false, updatedCount: 0, reason: "Contest has not ended yet." };
    }

    // Never finalize ratings while a submission received during the contest is
    // still in flight. A later refresh/finalization will retry.
    const pending = await tx.submission.count({ where: {
      contestId, verdict: { in: ["QUEUED", "RUNNING"] },
    } });
    if (pending) return { processed: false, updatedCount: 0, reason: "Contest judging is still in progress." };

    await recalculateContestStandings(tx, contest.id);
    // Lock user rows in deterministic order before reading their ratings.
    await tx.$queryRaw`SELECT u.id FROM "User" u JOIN "ContestParticipant" cp ON cp."userId" = u.id WHERE cp."contestId" = ${contestId} ORDER BY u.id FOR UPDATE OF u`;

    const participants = await tx.contestParticipant.findMany({
      where: { contestId: contest.id },
      orderBy: [{ rank: "asc" }, { registeredAt: "asc" }],
      select: {
        id: true,
        userId: true,
        rank: true,
        score: true,
        user: { select: { contestRating: true, maxContestRating: true } },
      },
    });

    // Rate participants who scored > 0 or submitted at least once
    const activeSubmitters = await tx.submission.findMany({
      where: { contestId: contest.id, isFlagged: false },
      distinct: ["userId"],
      select: { userId: true },
    });
    const activeSet = new Set(activeSubmitters.map((s) => s.userId));
    const eligible = participants.filter((p) => activeSet.has(p.userId));

    const updates = computeEloContestRatings(
      eligible.map((p, idx) => ({
        userId: p.userId,
        rank: p.rank ?? idx + 1,
        currentRating: p.user.contestRating,
      })),
    );

    const updateMap = new Map(updates.map((u) => [u.userId, u]));
    const arenaAchievement = await tx.achievement.findUnique({
      where: { slug: "arena-contender" },
      select: { id: true, xpBonus: true },
    });

    for (const p of eligible) {
      const ratingUpdate = updateMap.get(p.userId);
      if (!ratingUpdate) continue;

      await tx.contestParticipant.update({
        where: { id: p.id },
        data: {
          ratingBefore: ratingUpdate.ratingBefore,
          ratingAfter: ratingUpdate.ratingAfter,
        },
      });

      const nextMax = Math.max(p.user.maxContestRating, ratingUpdate.ratingAfter);
      await tx.user.update({
        where: { id: p.userId },
        data: {
          contestRating: ratingUpdate.ratingAfter,
          maxContestRating: nextMax,
        },
      });

      if (arenaAchievement) {
        const existingAch = await tx.userAchievement.findUnique({
          where: {
            userId_achievementId: {
              userId: p.userId,
              achievementId: arenaAchievement.id,
            },
          },
        });
        if (!existingAch) {
          await tx.userAchievement.create({
            data: { userId: p.userId, achievementId: arenaAchievement.id },
          });
          const updatedUser = await tx.user.update({
            where: { id: p.userId },
            data: { xp: { increment: arenaAchievement.xpBonus } },
            select: { xp: true },
          });
          await tx.user.update({ where: { id: p.userId }, data: { hellRankLevel: getHellRankForXp(updatedUser.xp).level } });
        }
      }

      const sign = ratingUpdate.delta >= 0 ? "+" : "";
      await createNotification(tx, {
        userId: p.userId,
        type: "CONTEST_RATING",
        title: `Rating Updated — ${contest.title}`,
        message: `Rank #${p.rank ?? "-"} · ${ratingUpdate.ratingBefore} -> ${ratingUpdate.ratingAfter} (${sign}${ratingUpdate.delta})`,
        linkUrl: `/contests/${contest.slug}`,
      });
    }

    await tx.contest.update({
      where: { id: contest.id },
      data: { ratingProcessedAt: new Date() },
    });

    return { processed: true, updatedCount: updates.length };
  }, { timeout: 30_000, maxWait: 10_000 });
}

export async function listContests(userId?: string | null) {
  const contests = await prisma.contest.findMany({
    where: { isPublished: true },
    orderBy: [{ startsAt: "desc" }],
    include: {
      _count: {
        select: { problems: true, participants: true },
      },
      ...(userId
        ? {
            participants: {
              where: { userId },
              select: { id: true, score: true, rank: true },
            },
          }
        : {}),
    },
  });

  const now = new Date();
  return contests.map((c) => {
    const phase = getContestPhase(c, now);
    const myEntry =
      "participants" in c && Array.isArray(c.participants)
        ? c.participants[0]
        : undefined;
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      startsAt: c.startsAt.toISOString(),
      endsAt: c.endsAt.toISOString(),
      isRated: c.isRated,
      penaltyMinutes: c.penaltyMinutes,
      phase,
      problemCount: c._count.problems,
      participantCount: c._count.participants,
      isRegistered: Boolean(myEntry),
      myRank: myEntry?.rank ?? null,
      myScore: myEntry?.score ?? null,
    };
  });
}

export async function getContestDetailForUser(
  slug: string,
  userId?: string | null,
  isAdmin = false,
) {
  const contest = await prisma.contest.findUnique({
    where: { slug },
    include: {
      problems: {
        orderBy: { orderLabel: "asc" },
        include: {
          problem: {
            select: {
              id: true,
              slug: true,
              title: true,
              difficulty: true,
              topics: true,
            },
          },
        },
      },
      _count: { select: { participants: true } },
    },
  });

  if (!contest || (!contest.isPublished && !isAdmin)) {
    return null;
  }

  let phase = getContestPhase(contest);
  if (phase === "ENDED" && contest.isRated && !contest.ratingProcessedAt) {
    await finalizeContestRatings(contest.id);
    phase = "ENDED";
  }

  const revealProblems = phase !== "UPCOMING" || isAdmin;

  const [participant, standingsRows, userContestSubs] = await Promise.all([
    userId
      ? prisma.contestParticipant.findUnique({
          where: { contestId_userId: { contestId: contest.id, userId } },
          select: {
            id: true,
            score: true,
            penalty: true,
            rank: true,
            ratingBefore: true,
            ratingAfter: true,
            registeredAt: true,
          },
        })
      : null,
    prisma.contestParticipant.findMany({
      where: { contestId: contest.id },
      orderBy: [{ score: "desc" }, { penalty: "asc" }, { registeredAt: "asc" }],
      take: 100,
      select: {
        rank: true,
        score: true,
        penalty: true,
        ratingBefore: true,
        ratingAfter: true,
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            contestRating: true,
            isProfilePublic: true,
          },
        },
      },
    }),
    userId
      ? prisma.submission.findMany({
          where: { contestId: contest.id, userId },
          orderBy: { createdAt: "desc" },
          take: 30,
          select: {
            id: true,
            problemId: true,
            language: true,
            verdict: true,
            passedCount: true,
            totalCount: true,
            executionTimeMs: true,
            isFlagged: true,
            createdAt: true,
            problem: { select: { slug: true, title: true } },
          },
        })
      : [],
  ]);

  const mySolvedProblemIds = new Set(
    userContestSubs
      .filter((s) => s.verdict === "ACCEPTED" && !s.isFlagged)
      .map((s) => s.problemId),
  );

  return {
    id: contest.id,
    slug: contest.slug,
    title: contest.title,
    description: contest.description,
    rules: contest.rules,
    startsAt: contest.startsAt.toISOString(),
    endsAt: contest.endsAt.toISOString(),
    isRated: contest.isRated,
    penaltyMinutes: contest.penaltyMinutes,
    ratingProcessedAt: contest.ratingProcessedAt?.toISOString() ?? null,
    phase,
    revealProblems,
    participantCount: contest._count.participants,
    myParticipation: participant
      ? {
          score: participant.score,
          penalty: participant.penalty,
          rank: participant.rank,
          ratingBefore: participant.ratingBefore,
          ratingAfter: participant.ratingAfter,
          registeredAt: participant.registeredAt.toISOString(),
        }
      : null,
    problems: revealProblems
      ? contest.problems.map((cp) => ({
          orderLabel: cp.orderLabel,
          points: cp.points,
          slug: cp.problem.slug,
          title: cp.problem.title,
          difficulty: cp.problem.difficulty,
          topics: cp.problem.topics,
          solvedInContest: mySolvedProblemIds.has(cp.problem.id),
        }))
      : [],
    lockedProblemCount: contest.problems.length,
    standings: standingsRows.map((row, idx) => ({
      rank: row.rank ?? idx + 1,
      username: row.user.username,
      name: row.user.isProfilePublic ? row.user.name : null,
      contestRating: row.user.contestRating,
      score: row.score,
      penalty: row.penalty,
      ratingBefore: row.ratingBefore,
      ratingAfter: row.ratingAfter,
    })),
    mySubmissions: userContestSubs.map((s) => ({
      id: s.id,
      problemSlug: s.problem.slug,
      problemTitle: s.problem.title,
      language: s.language,
      verdict: s.verdict,
      passedCount: s.passedCount,
      totalCount: s.totalCount,
      executionTimeMs: s.executionTimeMs,
      isFlagged: s.isFlagged,
      createdAt: s.createdAt.toISOString(),
    })),
  };
}
