import { User } from "../models/User.js";
import { CodingDrillProgress } from "../models/CodingDrillProgress.js";
import { InterviewSet } from "../models/InterviewSet.js";
import { PolishedSentence } from "../models/PolishedSentence.js";
import { CalmSession } from "../models/CalmSession.js";
import { SelfIntro } from "../models/SelfIntro.js";
import { JobApplication } from "../models/JobApplication.js";
import { ResumeDoc } from "../models/ResumeDoc.js";
import { ChallengeRoadmap } from "../models/ChallengeRoadmap.js";
import { Document } from "../models/Document.js";
import { auditResumeForShortlist } from "./resumeBuilderService.js";

const TIER_XP = {
  bronze: 10,
  silver: 25,
  gold: 60,
  platinum: 120
};

const RANK_LADDER = [
  { name: "Rookie Starter", tier: "starter", minXp: 0 },
  { name: "Bronze Coder", tier: "bronze", minXp: 30 },
  { name: "Silver Builder", tier: "silver", minXp: 120 },
  { name: "Gold Engineer", tier: "gold", minXp: 320 },
  { name: "Platinum Architect", tier: "platinum", minXp: 650 }
];

const computeDateStreak = (dates = []) => {
  const dayKeys = new Set(
    dates
      .filter(Boolean)
      .map((d) => {
        const dt = new Date(d);
        return Number.isNaN(dt.getTime()) ? null : dt.toISOString().slice(0, 10);
      })
      .filter(Boolean)
  );
  if (dayKeys.size === 0) return 0;

  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const yesterday = new Date(today.getTime() - 86400000);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  let cursor = dayKeys.has(todayKey)
    ? new Date(todayKey)
    : dayKeys.has(yesterdayKey)
    ? new Date(yesterdayKey)
    : null;

  let streak = 0;
  while (cursor) {
    const k = cursor.toISOString().slice(0, 10);
    if (!dayKeys.has(k)) break;
    streak += 1;
    cursor = new Date(cursor.getTime() - 86400000);
  }
  return streak;
};

/**
 * Compute real-time Bronze, Silver, Gold & Platinum trophies directly from MongoDB user progress
 */
export const computeUserAchievements = async (userId) => {
  const [
    user,
    codingProgress,
    interviewSets,
    polishedSentences,
    calmSessions,
    selfIntrosCount,
    jobApps,
    resumes,
    challenges,
    docsCount
  ] = await Promise.all([
    User.findById(userId).lean(),
    CodingDrillProgress.find({ userId }).lean(),
    InterviewSet.find({ userId }).lean(),
    PolishedSentence.find({ userId }).select("topic createdAt").lean(),
    CalmSession.find({ userId }).select("calmnessScore createdAt").lean(),
    SelfIntro.countDocuments({ userId }),
    JobApplication.find({ userId }).select("status appliedDate").lean(),
    ResumeDoc.find({ userId }).lean(),
    ChallengeRoadmap.find({ userId }).select("days completedTasks currentStreakDays").lean(),
    Document.countDocuments({ userId })
  ]);

  if (!user) {
    throw new Error("User not found");
  }

  // 1. Coding Lab stats
  const solvedDrills = codingProgress.filter((p) => p.lastPassed).length;
  const firstTryTotal = codingProgress.filter((p) => (p.firstTryPasses || 0) > 0).length;
  const firstTryRate = solvedDrills > 0 ? Math.round((firstTryTotal / solvedDrills) * 100) : 0;
  const codingStreak = computeDateStreak(codingProgress.map((p) => p.lastPracticedAt));

  // 2. Interview & Recall stats
  let masteredQs = 0;
  let reviewedQs = 0;
  let mockAttempts = 0;
  for (const s of interviewSets) {
    mockAttempts += Array.isArray(s.attempts) ? s.attempts.length : 0;
    for (const q of s.questions || []) {
      const sr = q.spacedRepetition || {};
      if (sr.status === "mastered") masteredQs += 1;
      if ((sr.reviewCount || 0) > 0) reviewedQs += 1;
    }
  }

  // 3. Communication & Confidence stats
  const englishCount = polishedSentences.length;
  const englishTopics = new Set(polishedSentences.map((p) => p.topic).filter(Boolean)).size;
  const calmCount = calmSessions.length;
  const hasIntro = selfIntrosCount > 0;

  // 4. Career & Job Hunt stats
  const jobsApplied = jobApps.length;
  const callbacksCount = jobApps.filter((j) =>
    ["hr_call", "assignment", "interview", "offer"].includes(j.status)
  ).length;
  const interviewsCount = jobApps.filter((j) =>
    ["interview", "offer"].includes(j.status)
  ).length;
  const offersCount = jobApps.filter((j) => j.status === "offer").length;
  const bestAtsScore = resumes.reduce((best, r) => {
    const score = auditResumeForShortlist(r).score || 0;
    return Math.max(best, score);
  }, 0);

  // 5. Study & Roadmap stats
  const docsCompleted = user.readingStats?.documentsCompleted || 0;
  const roadmapTasksDone = challenges.reduce((sum, c) => sum + (c.completedTasks || 0), 0);
  const roadmapDaysDone = challenges.reduce(
    (sum, c) => sum + (c.days || []).filter((d) => d.isDayCompleted).length,
    0
  );
  const roadmapStreak = challenges.reduce(
    (max, c) => Math.max(max, c.currentStreakDays || 0),
    0
  );

  const defs = [
    // CODING LAB PILLAR
    {
      id: "coding_bronze",
      pillar: "Coding Lab",
      tier: "bronze",
      title: "Code Sparks",
      condition: "Solve 10 Coding Lab drills manually",
      current: solvedDrills,
      target: 10,
      unlocked: solvedDrills >= 10
    },
    {
      id: "coding_silver",
      pillar: "Coding Lab",
      tier: "silver",
      title: "Syntax Builder",
      condition: "Solve 50 manual drills & keep a 3d coding streak",
      current: solvedDrills,
      target: 50,
      unlocked: solvedDrills >= 50 && codingStreak >= 3
    },
    {
      id: "coding_gold",
      pillar: "Coding Lab",
      tier: "gold",
      title: "Muscle Memory Pro",
      condition: "Solve 150 manual drills & keep a 7d coding streak",
      current: solvedDrills,
      target: 150,
      unlocked: solvedDrills >= 150 && codingStreak >= 7
    },
    {
      id: "coding_platinum",
      pillar: "Coding Lab",
      tier: "platinum",
      title: "Grandmaster MERN Dev",
      condition: "300+ drills solved with 14d streak & 70%+ 1st-try rate",
      current: solvedDrills,
      target: 300,
      unlocked: solvedDrills >= 300 && codingStreak >= 14 && firstTryRate >= 70
    },

    // INTERVIEW PREP PILLAR
    {
      id: "interview_bronze",
      pillar: "Interview Prep",
      tier: "bronze",
      title: "Recall Starter",
      condition: "Review 15 Interview Q&A cards in Practice/Sprint",
      current: reviewedQs,
      target: 15,
      unlocked: reviewedQs >= 15
    },
    {
      id: "interview_silver",
      pillar: "Interview Prep",
      tier: "silver",
      title: "Sprint Runner",
      condition: "Master 35 Interview questions (Easy rating)",
      current: masteredQs,
      target: 35,
      unlocked: masteredQs >= 35
    },
    {
      id: "interview_gold",
      pillar: "Interview Prep",
      tier: "gold",
      title: "Interview Ready",
      condition: "Master 100 questions & finish 3 Mock Rounds",
      current: masteredQs,
      target: 100,
      unlocked: masteredQs >= 100 && mockAttempts >= 3
    },
    {
      id: "interview_platinum",
      pillar: "Interview Prep",
      tier: "platinum",
      title: "Technical Ace",
      condition: "Master 200+ Interview questions & 8 Mock Rounds",
      current: masteredQs,
      target: 200,
      unlocked: masteredQs >= 200 && mockAttempts >= 8
    },

    // COMMUNICATION PILLAR
    {
      id: "comm_bronze",
      pillar: "Communication",
      tier: "bronze",
      title: "Clear Voice",
      condition: "Build Self-Intro & polish 5 English lines",
      current: englishCount,
      target: 5,
      unlocked: hasIntro && englishCount >= 5
    },
    {
      id: "comm_silver",
      pillar: "Communication",
      tier: "silver",
      title: "Fluent Builder",
      condition: "Polish 15 sentences across topics & complete 3 Calm drills",
      current: englishCount,
      target: 15,
      unlocked: englishCount >= 15 && calmCount >= 3
    },
    {
      id: "comm_gold",
      pillar: "Communication",
      tier: "gold",
      title: "Calm Under Pressure",
      condition: "30 polished sentences across 10+ topics & 8 Calm drills",
      current: englishCount,
      target: 30,
      unlocked: englishCount >= 30 && englishTopics >= 10 && calmCount >= 8
    },
    {
      id: "comm_platinum",
      pillar: "Communication",
      tier: "platinum",
      title: "Executive Communicator",
      condition: "50+ polished lines & 15+ Calm Interview sessions",
      current: englishCount,
      target: 50,
      unlocked: englishCount >= 50 && calmCount >= 15
    },

    // CAREER & JOB HUNT PILLAR
    {
      id: "career_bronze",
      pillar: "Career & Jobs",
      tier: "bronze",
      title: "First Wave",
      condition: "Reach 80+ ATS Resume Score & log 10 jobs",
      current: jobsApplied,
      target: 10,
      unlocked: bestAtsScore >= 80 && jobsApplied >= 10
    },
    {
      id: "career_silver",
      pillar: "Career & Jobs",
      tier: "silver",
      title: "Consistent Hunter",
      condition: "Log 35 job applications & earn 1+ HR Callback",
      current: jobsApplied,
      target: 35,
      unlocked: jobsApplied >= 35 && callbacksCount >= 1
    },
    {
      id: "career_gold",
      pillar: "Career & Jobs",
      tier: "gold",
      title: "Shortlist Magnet",
      condition: "Log 75 applications & reach 3+ Interviews",
      current: jobsApplied,
      target: 75,
      unlocked: jobsApplied >= 75 && interviewsCount >= 3
    },
    {
      id: "career_platinum",
      pillar: "Career & Jobs",
      tier: "platinum",
      title: "Offer Landed",
      condition: "Achieve Offer status in Job Tracker",
      current: offersCount,
      target: 1,
      unlocked: offersCount >= 1
    },

    // STUDY & CONSISTENCY PILLAR
    {
      id: "study_bronze",
      pillar: "Study & Roadmap",
      tier: "bronze",
      title: "Focused Reader",
      condition: "Upload study notes & finish 5 Roadmap tasks",
      current: roadmapTasksDone,
      target: 5,
      unlocked: docsCount >= 1 && roadmapTasksDone >= 5
    },
    {
      id: "study_silver",
      pillar: "Study & Roadmap",
      tier: "silver",
      title: "Steady Climber",
      condition: "Complete 5 Roadmap days (or 3 study documents)",
      current: roadmapDaysDone,
      target: 5,
      unlocked: roadmapDaysDone >= 5 || docsCompleted >= 3
    },
    {
      id: "study_gold",
      pillar: "Study & Roadmap",
      tier: "gold",
      title: "Streak Keeper",
      condition: "Complete 15 Roadmap days with a 7d streak",
      current: roadmapDaysDone,
      target: 15,
      unlocked: roadmapDaysDone >= 15 && roadmapStreak >= 7
    },
    {
      id: "study_platinum",
      pillar: "Study & Roadmap",
      tier: "platinum",
      title: "30-Day finisher",
      condition: "Complete 30+ Roadmap days or 100+ Roadmap tasks",
      current: roadmapDaysDone,
      target: 30,
      unlocked: roadmapDaysDone >= 30 || roadmapTasksDone >= 100
    }
  ];

  const existingMap = new Map(
    (user.unlockedBadges || []).map((b) => [b.badgeId, b.unlockedAt])
  );
  const newlyUnlocked = [];
  const updatedUnlockedBadges = [...(user.unlockedBadges || [])];

  const trophies = defs.map((def) => {
    const xp = TIER_XP[def.tier];
    const progressPercent = def.target > 0
      ? Math.min(100, Math.round((Math.min(def.current, def.target) / def.target) * 100))
      : def.unlocked ? 100 : 0;

    let unlockedAt = existingMap.get(def.id) || null;
    if (def.unlocked && !unlockedAt) {
      unlockedAt = new Date();
      existingMap.set(def.id, unlockedAt);
      updatedUnlockedBadges.push({ badgeId: def.id, unlockedAt });
      newlyUnlocked.push({
        id: def.id,
        title: def.title,
        tier: def.tier,
        pillar: def.pillar,
        xp
      });
    }

    return {
      ...def,
      xp,
      progressPercent,
      unlockedAt
    };
  });

  if (newlyUnlocked.length > 0) {
    await User.findByIdAndUpdate(userId, { $set: { unlockedBadges: updatedUnlockedBadges } });
  }

  const tierCounts = { bronze: 0, silver: 0, gold: 0, platinum: 0 };
  let totalXp = 0;
  for (const t of trophies) {
    if (t.unlocked) {
      tierCounts[t.tier] += 1;
      totalXp += t.xp;
    }
  }

  let rankIndex = 0;
  for (let i = 0; i < RANK_LADDER.length; i++) {
    if (totalXp >= RANK_LADDER[i].minXp) rankIndex = i;
  }
  const currentRank = RANK_LADDER[rankIndex];
  const nextRank = RANK_LADDER[rankIndex + 1] || null;
  const rankProgressPercent = nextRank
    ? Math.min(
        100,
        Math.round(((totalXp - currentRank.minXp) / (nextRank.minXp - currentRank.minXp)) * 100)
      )
    : 100;

  return {
    summary: {
      totalXp,
      rank: currentRank.name,
      rankTier: currentRank.tier,
      nextRank: nextRank ? { name: nextRank.name, minXp: nextRank.minXp, remainingXp: nextRank.minXp - totalXp } : null,
      rankProgressPercent,
      tierCounts,
      unlockedCount: trophies.filter((t) => t.unlocked).length,
      totalCount: trophies.length
    },
    pillarStats: {
      solvedDrills,
      codingStreak,
      firstTryRate,
      masteredQs,
      reviewedQs,
      mockAttempts,
      englishCount,
      calmCount,
      jobsApplied,
      callbacksCount,
      offersCount,
      bestAtsScore,
      docsCount,
      docsCompleted,
      roadmapDaysDone,
      roadmapTasksDone
    },
    trophies,
    newlyUnlocked
  };
};
