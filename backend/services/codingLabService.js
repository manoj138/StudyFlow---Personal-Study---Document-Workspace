import mongoose from "mongoose";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { CODING_TRACKS, CODING_LAB_DRILLS } from "../data/codingLabDrills.js";
import { CODING_LAB_FORMAT_PROMPT, CODING_LAB_PARSER_RULES } from "../data/codingLabFormatPrompt.js";
import { CodingStack } from "../models/CodingStack.js";
import { CodingDrillProgress } from "../models/CodingDrillProgress.js";
import { CustomCodingDrill } from "../models/CustomCodingDrill.js";
import { User } from "../models/User.js";

const VALID_MODES = ["write_scratch", "bug_hunt", "fill_logic"];
const VALID_DIFFICULTIES = ["easy", "medium", "hard"];
const VALID_LANGUAGES = ["javascript", "typescript"];

const toLocalDayKey = (dateVal = new Date()) => {
  const d = new Date(dateVal);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

const hashString = (str = "") => {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
};

const calculateManualCodingStreak = (progressDocs) => {
  const dates = progressDocs.map((p) => p.lastPracticedAt).filter(Boolean);
  if (dates.length === 0) return 0;

  const uniqueDays = new Set(dates.map(toLocalDayKey));
  let streak = 0;
  const cursor = new Date();

  for (let i = 0; i < 365; i++) {
    const key = toLocalDayKey(cursor);
    if (uniqueDays.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
};

const extractJsonObject = (rawText = "") => {
  const firstBrace = rawText.indexOf("{");
  const lastBrace = rawText.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  return JSON.parse(rawText.slice(firstBrace, lastBrace + 1));
};

const isValidTestSuiteSyntax = (testSuiteCode = "") => {
  if (!testSuiteCode || typeof testSuiteCode !== "string") return false;
  try {
    const fn = new Function(
      "assert",
      "wait",
      "createMockExpress",
      "runAggregation",
      `"use strict"; return (${testSuiteCode});`
    );
    return typeof fn === "function";
  } catch {
    return false;
  }
};

const detectPrimaryFunctionName = (code = "") => {
  const fnMatch =
    code.match(/(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/) ||
    code.match(/(?:export\s+)?(?:const|let)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:async\s*)?\(/);
  return fnMatch ? fnMatch[1] : "";
};

const buildFallbackTestsForCode = (fnName = "", mode = "write_scratch", starterCode = "") => {
  const safeStarterCheck =
    mode === "bug_hunt" && starterCode
      ? `{
    name: "Code was modified from the broken starter",
    run: () => {
      assert.ok(__USER_CODE__.trim().length >= 15, "Write a valid fix");
    }
  },`
      : "";

  if (fnName) {
    return `[
  {
    name: "${fnName} is defined as a function",
    run: () => {
      assert.strictEqual(typeof ${fnName}, "function", "Expected ${fnName} to be a function");
    }
  },
  ${safeStarterCheck}
  {
    name: "Implementation is complete without TODO placeholders",
    run: () => {
      assert.ok(!__USER_CODE__.includes("TODO:"), "Replace all TODO placeholders with real code");
    }
  }
]`;
  }

  return `[
  {
    name: "Code compiles and has no remaining TODO placeholders",
    run: () => {
      assert.ok(!__USER_CODE__.includes("TODO:"), "Replace all TODO placeholders with real code");
      assert.ok(__USER_CODE__.trim().length >= 15, "Write full implementation");
    }
  }
]`;
};

const makeStarterFromSolution = (code = "", mode = "write_scratch") => {
  const fnName = detectPrimaryFunctionName(code);
  const lines = code.replace(/\r\n/g, "\n").split("\n");

  if (mode === "fill_logic" && lines.length >= 4) {
    let blanked = 0;
    return lines
      .map((line, idx) => {
        const trimmed = line.trim();
        const isInterior = idx > 0 && idx < lines.length - 1;
        if (
          isInterior &&
          blanked < 2 &&
          trimmed.length > 8 &&
          !trimmed.startsWith("//") &&
          !trimmed.startsWith("}") &&
          /(\breturn\b|\bawait\b|\bif\s*\(|\bconst\b|\blet\b)/.test(trimmed)
        ) {
          blanked++;
          const indent = line.match(/^\s*/)?.[0] || "";
          return `${indent}// TODO: Rewrite missing logic line ${blanked} manually`;
        }
        return line;
      })
      .join("\n");
  }

  if (mode === "write_scratch" && fnName) {
    const sigMatch = code.match(
      new RegExp(
        `((?:export\\s+)?(?:async\\s+)?function\\s+${fnName}\\s*\\([^)]*\\)|(?:const|let)\\s+${fnName}\\s*=\\s*(?:async\\s*)?\\([^)]*\\)\\s*=>)`
      )
    );
    if (sigMatch) {
      return `${sigMatch[1]} {\n  // Rewrite ${fnName} manually from memory\n  \n}`;
    }
  }

  return code;
};

/**
 * Deterministic 400-500+ Task Markdown Parser (zero AI calls, runs in milliseconds)
 */
export const parseCodingLabMarkdown = (
  mdText = "",
  { defaultLanguage = "javascript", defaultMode = "write_scratch" } = {}
) => {
  const normalized = String(mdText || "").replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");

  // Split into task sections at `## ` headings outside code fences
  const sections = [];
  let current = null;
  let inFence = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      inFence = !inFence;
    }
    if (!inFence && /^##\s+/.test(trimmed)) {
      if (current) sections.push(current);
      current = {
        rawTitle: trimmed.replace(/^##\s+/, "").trim(),
        lines: []
      };
      continue;
    }
    if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  const parsedDrills = [];

  for (const sec of sections) {
    const title = sec.rawTitle.replace(/^\d+[\).:\-\s]+/, "").trim() || sec.rawTitle;
    let mode = VALID_MODES.includes(defaultMode) ? defaultMode : "write_scratch";
    let difficulty = "medium";
    let language = VALID_LANGUAGES.includes(defaultLanguage) ? defaultLanguage : "javascript";
    let hints = [];
    const englishLines = [];
    const marathiLines = [];

    let starterCode = "";
    let solutionCode = "";
    let testsCode = "";
    const extraCodeBlocks = [];

    let activeSub = "meta"; // meta | english | marathi | starter | solution | tests | hints
    let blockFenceOpen = false;
    let blockFenceLang = "";
    let blockBuffer = [];

    for (const line of sec.lines) {
      const trimmed = line.trim();

      if (trimmed.startsWith("```")) {
        if (blockFenceOpen) {
          const codeBody = blockBuffer.join("\n").trim();
          if (blockFenceLang === "ts" || blockFenceLang === "typescript") {
            language = "typescript";
          }
          if (activeSub === "starter" && !starterCode) starterCode = codeBody;
          else if (activeSub === "solution" && !solutionCode) solutionCode = codeBody;
          else if (activeSub === "tests" && !testsCode) testsCode = codeBody;
          else extraCodeBlocks.push(codeBody);

          blockBuffer = [];
          blockFenceOpen = false;
          blockFenceLang = "";
        } else {
          blockFenceOpen = true;
          blockFenceLang = trimmed.replace(/^```/, "").trim().toLowerCase();
        }
        continue;
      }

      if (blockFenceOpen) {
        blockBuffer.push(line);
        continue;
      }

      // Subheadings inside a task
      if (/^###\s+starter/i.test(trimmed)) {
        activeSub = "starter";
        continue;
      }
      if (/^###\s+solution/i.test(trimmed)) {
        activeSub = "solution";
        continue;
      }
      if (/^###\s+tests?/i.test(trimmed)) {
        activeSub = "tests";
        continue;
      }
      if (/^###\s+hints?/i.test(trimmed)) {
        activeSub = "hints";
        continue;
      }
      if (/^###\s+/i.test(trimmed)) {
        activeSub = "meta";
        continue;
      }

      // Metadata lines
      const modeMatch = trimmed.match(/^Mode\s*:\s*(.+)$/i);
      if (modeMatch) {
        const m = modeMatch[1].trim().toLowerCase().replace(/\s+/g, "_");
        if (VALID_MODES.includes(m)) mode = m;
        continue;
      }

      const diffMatch = trimmed.match(/^Difficulty\s*:\s*(.+)$/i);
      if (diffMatch) {
        const d = diffMatch[1].trim().toLowerCase();
        if (VALID_DIFFICULTIES.includes(d)) difficulty = d;
        continue;
      }

      const langMatch = trimmed.match(/^Language\s*:\s*(.+)$/i);
      if (langMatch) {
        const l = langMatch[1].trim().toLowerCase();
        if (l === "ts" || l === "typescript") language = "typescript";
        else if (l === "js" || l === "javascript") language = "javascript";
        continue;
      }

      const hintsInlineMatch = trimmed.match(/^Hints?\s*:\s*(.+)$/i);
      if (hintsInlineMatch) {
        hints = hintsInlineMatch[1]
          .split("|")
          .map((h) => h.trim())
          .filter(Boolean);
        continue;
      }

      const engMatch = trimmed.match(/^English\s*:\s*(.*)$/i);
      if (engMatch) {
        activeSub = "english";
        if (engMatch[1].trim()) englishLines.push(engMatch[1].trim());
        continue;
      }

      const marMatch = trimmed.match(/^(?:Marathi|मराठी)\s*:\s*(.*)$/i);
      if (marMatch) {
        activeSub = "marathi";
        if (marMatch[1].trim()) marathiLines.push(marMatch[1].trim());
        continue;
      }

      if (trimmed === "---") continue;

      if (activeSub === "hints" && /^[-*]\s+/.test(trimmed)) {
        hints.push(trimmed.replace(/^[-*]\s+/, "").trim());
      } else if (activeSub === "marathi" && trimmed) {
        marathiLines.push(trimmed);
      } else if ((activeSub === "english" || activeSub === "meta") && trimmed) {
        englishLines.push(trimmed);
      }
    }

    if (!solutionCode && extraCodeBlocks.length > 0) {
      solutionCode = extraCodeBlocks[extraCodeBlocks.length - 1];
    }
    if (!starterCode && extraCodeBlocks.length > 1) {
      starterCode = extraCodeBlocks[0];
    }
    if (!starterCode && solutionCode) {
      starterCode = makeStarterFromSolution(solutionCode, mode);
    }
    if (!solutionCode && starterCode) {
      solutionCode = starterCode;
    }

    if (!starterCode || !solutionCode) continue;

    const fnName = detectPrimaryFunctionName(solutionCode) || detectPrimaryFunctionName(starterCode);
    const validTests = isValidTestSuiteSyntax(testsCode)
      ? testsCode
      : buildFallbackTestsForCode(fnName, mode, starterCode);

    parsedDrills.push({
      title: title.slice(0, 140),
      mode,
      difficulty,
      language,
      estimatedMinutes: difficulty === "hard" ? 15 : difficulty === "easy" ? 8 : 10,
      prompt: englishLines.join("\n").trim() || `Complete "${title}" manually without AI.`,
      marathiExplanation: marathiLines.join("\n").trim(),
      functionName: fnName,
      starterCode,
      referenceSolution: solutionCode,
      hints: hints.slice(0, 4),
      testSuiteCode: validTests
    });
  }

  return parsedDrills;
};

const serializeDrill = (drill, progressMap, { includeSolution = false, includeCode = true } = {}) => {
  const prog = progressMap.get(drill.id) || null;
  const now = Date.now();
  const isDue = prog
    ? Boolean(prog.lastPracticedAt && new Date(prog.nextReviewDate).getTime() <= now)
    : false;

  const base = {
    id: drill.id,
    stackId: drill.stackId || drill.track || "javascript",
    stackName: drill.stackName || "",
    track: drill.track || "javascript",
    language: drill.language || "javascript",
    title: drill.title,
    mode: drill.mode,
    difficulty: drill.difficulty || "medium",
    estimatedMinutes: drill.estimatedMinutes || 10,
    prompt: drill.prompt,
    marathiExplanation: drill.marathiExplanation || "",
    functionName: drill.functionName || "",
    hints: Array.isArray(drill.hints) ? drill.hints : [],
    isCustom: Boolean(drill.isCustom),
    sourceType: drill.sourceType || "builtin",
    createdAt: drill.createdAt || null,
    progress: prog
      ? {
          attempts: prog.attempts,
          passedCount: prog.passedCount,
          firstTryPasses: prog.firstTryPasses,
          bestDurationSeconds: prog.bestDurationSeconds,
          lastDurationSeconds: prog.lastDurationSeconds,
          pasteBlockedCount: prog.pasteBlockedCount,
          hintsUsedCount: prog.hintsUsedCount,
          lastPassed: prog.lastPassed,
          lastPracticedAt: prog.lastPracticedAt,
          nextReviewDate: prog.nextReviewDate,
          intervalDays: prog.intervalDays,
          isDue
        }
      : null
  };

  if (includeCode) {
    base.starterCode = drill.starterCode;
    base.testSuiteCode = drill.testSuiteCode;
    if (base.progress && prog) {
      base.progress.lastSubmittedCode = prog.lastSubmittedCode;
    }
  }

  if (includeSolution) {
    base.referenceSolution = drill.referenceSolution;
  }
  return base;
};

const formatCustomDrill = (doc) => ({
  id: `custom_${doc._id.toString()}`,
  _id: doc._id.toString(),
  stackId: doc.stackId || doc.track || "javascript",
  stackName: doc.stackName || "",
  track: doc.track || "javascript",
  language: doc.language || "javascript",
  title: doc.title,
  mode: doc.mode,
  difficulty: doc.difficulty,
  estimatedMinutes: doc.estimatedMinutes,
  prompt: doc.prompt,
  marathiExplanation: doc.marathiExplanation || "",
  functionName: doc.functionName || "",
  starterCode: doc.starterCode,
  referenceSolution: doc.referenceSolution,
  hints: doc.hints || [],
  testSuiteCode: doc.testSuiteCode,
  sourceType: doc.sourceType || "vibe",
  isCustom: true,
  createdAt: doc.createdAt
});

export const resolveStackForUser = async (userId, stackId) => {
  if (stackId && mongoose.Types.ObjectId.isValid(stackId)) {
    const customStack = await CodingStack.findOne({ _id: stackId, userId }).lean();
    if (customStack) {
      return {
        id: customStack._id.toString(),
        name: customStack.name,
        language: customStack.language || "javascript",
        isCustomStack: true
      };
    }
  }
  return null;
};

const getOrCreateDefaultStack = async (userId, preferredName = "General Practice", language = "javascript") => {
  const existing = await CodingStack.findOne({ userId }).sort({ createdAt: 1 }).lean();
  if (existing) {
    return {
      id: existing._id.toString(),
      name: existing.name,
      language: existing.language || "javascript",
      isCustomStack: true
    };
  }
  const created = await CodingStack.create({
    userId,
    name: preferredName,
    language,
    color: "#6366F1",
    description: "Personal manual coding practice stack"
  });
  return {
    id: created._id.toString(),
    name: created.name,
    language: created.language,
    isCustomStack: true
  };
};

export const seedStarterCodingPack = async (userId) => {
  let createdStacks = 0;
  let createdDrills = 0;

  for (const trackMeta of CODING_TRACKS) {
    let stackDoc = await CodingStack.findOne({
      userId,
      name: { $regex: `^${trackMeta.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }
    });

    if (!stackDoc) {
      stackDoc = await CodingStack.create({
        userId,
        name: trackMeta.label,
        language: trackMeta.language || "javascript",
        color: "#6366F1",
        description: trackMeta.description || ""
      });
      createdStacks++;
    }

    const stackId = stackDoc._id.toString();
    const drillsForTrack = CODING_LAB_DRILLS.filter((d) => d.track === trackMeta.id);

    for (const d of drillsForTrack) {
      const exists = await CustomCodingDrill.findOne({
        userId,
        stackId,
        title: d.title
      }).lean();
      if (!exists) {
        await CustomCodingDrill.create({
          userId,
          stackId,
          stackName: stackDoc.name,
          track: stackDoc.name,
          language: d.language || stackDoc.language,
          title: d.title,
          mode: d.mode,
          difficulty: d.difficulty,
          estimatedMinutes: d.estimatedMinutes,
          prompt: d.prompt,
          marathiExplanation: d.marathiExplanation || "",
          functionName: d.functionName || "",
          starterCode: d.starterCode,
          referenceSolution: d.referenceSolution,
          hints: d.hints || [],
          testSuiteCode: d.testSuiteCode,
          sourceType: "markdown"
        });
        createdDrills++;
      }
    }
  }

  return { createdStacks, createdDrills };
};

export const createCodingStack = async (userId, { name, language = "javascript", color = "#6366F1", description = "" }) => {
  const cleanName = String(name || "").trim();
  const cleanLang = VALID_LANGUAGES.includes(language) ? language : "javascript";

  const existing = await CodingStack.findOne({
    userId,
    name: { $regex: `^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" }
  }).lean();
  if (existing) {
    throw new Error(`A stack named "${existing.name}" already exists.`);
  }

  const stack = await CodingStack.create({
    userId,
    name: cleanName,
    language: cleanLang,
    color: color || "#6366F1",
    description: String(description || "").trim()
  });

  return stack;
};

export const deleteCodingStack = async (userId, stackId) => {
  if (!mongoose.Types.ObjectId.isValid(stackId)) {
    return null;
  }
  const deleted = await CodingStack.findOneAndDelete({ _id: stackId, userId });
  if (!deleted) return null;

  await Promise.all([
    CustomCodingDrill.deleteMany({ userId, stackId: deleted._id.toString() }),
    CodingDrillProgress.deleteMany({ userId, stackId: deleted._id.toString() })
  ]);

  return deleted;
};

export const importMarkdownDrills = async (
  userId,
  { stackId, newStackName = "", newStackLanguage = "javascript", mdText, defaultMode = "write_scratch" }
) => {
  let stackInfo = await resolveStackForUser(userId, stackId);
  if (!stackInfo && String(newStackName || "").trim()) {
    const created = await createCodingStack(userId, {
      name: String(newStackName).trim(),
      language: newStackLanguage
    });
    stackInfo = {
      id: created._id.toString(),
      name: created.name,
      language: created.language || "javascript",
      isCustomStack: true
    };
  }
  if (!stackInfo) {
    throw new Error("Please select a Stack or enter a new Stack name.");
  }

  const parsed = parseCodingLabMarkdown(mdText, {
    defaultLanguage: stackInfo.language,
    defaultMode
  });

  if (parsed.length === 0) {
    throw new Error(
      "Could not detect any tasks. Make sure each task uses '## Title' with '### Starter' and '### Solution' ``` code blocks."
    );
  }

  const docsToInsert = parsed.map((d) => ({
    userId,
    stackId: stackInfo.id,
    stackName: stackInfo.name,
    track: stackInfo.isCustomStack ? stackInfo.name : stackInfo.id,
    language: d.language || stackInfo.language,
    title: d.title,
    mode: d.mode,
    difficulty: d.difficulty,
    estimatedMinutes: d.estimatedMinutes,
    prompt: d.prompt,
    marathiExplanation: d.marathiExplanation,
    functionName: d.functionName,
    starterCode: d.starterCode,
    referenceSolution: d.referenceSolution,
    hints: d.hints,
    testSuiteCode: d.testSuiteCode,
    sourceType: "markdown"
  }));

  const inserted = await CustomCodingDrill.insertMany(docsToInsert, { ordered: false });

  return {
    stack: stackInfo,
    importedCount: inserted.length
  };
};

export const getDrillForUser = async (userId, drillId, { includeSolution = false } = {}) => {
  const builtIn = CODING_LAB_DRILLS.find((d) => d.id === drillId);
  let drill = builtIn || null;

  if (!drill && typeof drillId === "string" && drillId.startsWith("custom_")) {
    const rawId = drillId.slice(7);
    if (mongoose.Types.ObjectId.isValid(rawId)) {
      const customDoc = await CustomCodingDrill.findOne({ _id: rawId, userId }).lean();
      if (customDoc) {
        drill = formatCustomDrill(customDoc);
      }
    }
  }

  if (!drill) return null;

  const progress = await CodingDrillProgress.findOne({ userId, drillId: drill.id }).lean();
  const progressMap = new Map();
  if (progress) progressMap.set(drill.id, progress);

  // Find next unsolved or next drill in the same stack
  const stackId = drill.stackId || drill.track;
  const customInStack = await CustomCodingDrill.find({ userId, stackId })
    .select("_id title")
    .sort({ createdAt: 1 })
    .lean();

  const stackIds = [
    ...CODING_LAB_DRILLS.filter((d) => d.stackId === stackId).map((d) => d.id),
    ...customInStack.map((c) => `custom_${c._id.toString()}`)
  ];

  let nextDrillId = null;
  if (stackIds.length > 1) {
    const idx = stackIds.indexOf(drill.id);
    nextDrillId = idx !== -1 ? stackIds[(idx + 1) % stackIds.length] : stackIds[0];
  }

  const serialized = serializeDrill(drill, progressMap, { includeSolution, includeCode: true });
  return { ...serialized, nextDrillId };
};

export const getCodingLabOverview = async (
  userId,
  { stackId = "all", mode = "all", filter = "all", search = "", page = 1, limit = 24 } = {}
) => {
  const [progressDocs, customStacks, customDocs] = await Promise.all([
    CodingDrillProgress.find({ userId }).select("-lastSubmittedCode").lean(),
    CodingStack.find({ userId }).sort({ createdAt: -1 }).lean(),
    CustomCodingDrill.find({ userId })
      .select("-starterCode -referenceSolution -testSuiteCode -sourceSnippet")
      .sort({ createdAt: -1 })
      .lean()
  ]);

  const progressMap = new Map(progressDocs.map((p) => [p.drillId, p]));
  const allDrills = customDocs
    .map(formatCustomDrill)
    .map((d) => serializeDrill(d, progressMap, { includeCode: false }));

  const now = Date.now();
  const msPerDay = 86400000;

  const allStackDefs = customStacks.map((s) => ({
    id: s._id.toString(),
    stackId: s._id.toString(),
    label: s.name,
    short: s.language === "typescript" ? "TS" : "JS",
    language: s.language || "javascript",
    color: s.color || "#6366F1",
    description: s.description || "Custom Markdown Stack",
    isCustomStack: true
  }));

  // Build per-stack Rustiness Radar
  const radar = allStackDefs.map((stackMeta) => {
    const stackDrills = allDrills.filter((d) => d.stackId === stackMeta.id);
    const stackProg = progressDocs.filter(
      (p) => (p.stackId === stackMeta.id || p.track === stackMeta.id) && p.lastPracticedAt
    );

    let latestPracticedAt = null;
    for (const p of stackProg) {
      const ts = new Date(p.lastPracticedAt).getTime();
      if (!latestPracticedAt || ts > latestPracticedAt) {
        latestPracticedAt = ts;
      }
    }

    const daysSinceLastCode =
      latestPracticedAt !== null ? Math.max(0, Math.floor((now - latestPracticedAt) / msPerDay)) : null;

    let rustStatus = "untouched";
    if (daysSinceLastCode !== null) {
      if (daysSinceLastCode <= 3) rustStatus = "fresh";
      else if (daysSinceLastCode <= 10) rustStatus = "warming";
      else rustStatus = "rusty";
    }

    const completedDrills = stackDrills.filter((d) => d.progress?.lastPassed).length;
    const totalAttempts = stackProg.reduce((acc, p) => acc + (p.attempts || 0), 0);
    const totalFirstTry = stackProg.reduce((acc, p) => acc + (p.firstTryPasses || 0), 0);
    const firstTryRate = totalAttempts > 0 ? Math.round((totalFirstTry / totalAttempts) * 100) : 0;

    return {
      ...stackMeta,
      totalDrills: stackDrills.length,
      completedDrills,
      daysSinceLastCode,
      lastPracticedAt: latestPracticedAt ? new Date(latestPracticedAt) : null,
      rustStatus,
      firstTryRate
    };
  });

  // Sort stacks by urgency (custom stacks with drills & rustiest stacks prioritized)
  const dateSeed = hashString(toLocalDayKey());
  const nonEmptyStacks = radar.filter((s) => s.totalDrills > 0);
  const stackPriority = [...nonEmptyStacks].sort((a, b) => {
    const scoreA = a.daysSinceLastCode === null ? 9999 : a.daysSinceLastCode;
    const scoreB = b.daysSinceLastCode === null ? 9999 : b.daysSinceLastCode;
    if (scoreB !== scoreA) return scoreB - scoreA;
    // Prioritize custom stacks if tied
    if (a.isCustomStack !== b.isCustomStack) return a.isCustomStack ? -1 : 1;
    return 0;
  });

  const dueDrills = allDrills.filter((d) => d.progress?.isDue);
  const dailySprint = [];
  const pickedIds = new Set();

  if (dueDrills.length > 0) {
    const duePick = dueDrills[dateSeed % dueDrills.length];
    dailySprint.push(duePick);
    pickedIds.add(duePick.id);
  }

  for (const st of stackPriority) {
    if (dailySprint.length >= 2) break;
    const candidates = allDrills.filter((d) => d.stackId === st.id && !pickedIds.has(d.id));
    if (candidates.length === 0) continue;

    const unsolved = candidates.filter((d) => !d.progress?.lastPassed);
    const pool = unsolved.length > 0 ? unsolved : candidates;
    const pick = pool[(dateSeed + dailySprint.length) % pool.length];
    if (pick) {
      dailySprint.push(pick);
      pickedIds.add(pick.id);
    }
  }

  // Filtering + Pagination for 400-500+ tasks
  const cleanSearch = String(search || "").trim().toLowerCase();
  const filteredDrills = allDrills.filter((d) => {
    if (stackId !== "all" && d.stackId !== stackId) return false;
    if (mode !== "all" && d.mode !== mode) return false;
    if (filter === "due" && !d.progress?.isDue) return false;
    if (filter === "unsolved" && d.progress?.lastPassed) return false;
    if (filter === "custom" && !d.isCustom) return false;
    if (cleanSearch) {
      const hay = `${d.title} ${d.prompt} ${d.stackName || d.track}`.toLowerCase();
      if (!hay.includes(cleanSearch)) return false;
    }
    return true;
  });

  const safeLimit = Math.min(60, Math.max(6, parseInt(limit, 10) || 24));
  const totalFiltered = filteredDrills.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / safeLimit));
  const safePage = Math.min(totalPages, Math.max(1, parseInt(page, 10) || 1));
  const pagedDrills = filteredDrills.slice((safePage - 1) * safeLimit, safePage * safeLimit);

  const totalSolved = allDrills.filter((d) => d.progress?.lastPassed).length;
  const totalAttemptsAll = progressDocs.reduce((acc, p) => acc + (p.attempts || 0), 0);
  const totalFirstTryAll = progressDocs.reduce((acc, p) => acc + (p.firstTryPasses || 0), 0);

  return {
    stats: {
      streakDays: calculateManualCodingStreak(progressDocs),
      totalSolved,
      totalDrills: allDrills.length,
      dueCount: dueDrills.length,
      customCount: customDocs.length,
      firstTryRate: totalAttemptsAll > 0 ? Math.round((totalFirstTryAll / totalAttemptsAll) * 100) : 0,
      mostRustyTrack: stackPriority[0] || null
    },
    radar,
    dailySprint,
    drills: pagedDrills,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: totalFiltered,
      totalPages
    },
    formatPrompt: CODING_LAB_FORMAT_PROMPT,
    parserRules: CODING_LAB_PARSER_RULES
  };
};

export const recordDrillSubmission = async (
  userId,
  drillId,
  { code = "", passed = false, durationSeconds = 0, pasteBlockedCount = 0, hintsUsedCount = 0, usedSolution = false }
) => {
  const drill = await getDrillForUser(userId, drillId, { includeSolution: false });
  if (!drill) return null;

  const cleanDuration = Math.max(0, Math.min(7200, Math.floor(Number(durationSeconds) || 0)));
  const cleanPasteBlocked = Math.max(0, Math.floor(Number(pasteBlockedCount) || 0));
  const cleanHints = Math.max(0, Math.floor(Number(hintsUsedCount) || 0));
  const now = new Date();

  let doc = await CodingDrillProgress.findOne({ userId, drillId: drill.id });
  if (!doc) {
    try {
      doc = await CodingDrillProgress.create({
        userId,
        drillId: drill.id,
        stackId: drill.stackId || drill.track,
        track: drill.track,
        mode: drill.mode
      });
    } catch (err) {
      if (err?.code === 11000) {
        doc = await CodingDrillProgress.findOne({ userId, drillId: drill.id });
      } else {
        throw err;
      }
    }
  }

  const isFirstAttemptPass = Boolean(passed) && doc.attempts === 0 && !usedSolution && cleanHints === 0;
  doc.stackId = drill.stackId || drill.track;
  doc.attempts += 1;
  doc.lastSubmittedCode = String(code || "").slice(0, 30000);
  doc.lastDurationSeconds = cleanDuration;
  doc.pasteBlockedCount = Math.max(doc.pasteBlockedCount, cleanPasteBlocked);
  doc.hintsUsedCount = Math.max(doc.hintsUsedCount, cleanHints);
  doc.lastPracticedAt = now;
  doc.lastPassed = Boolean(passed);

  if (passed) {
    doc.passedCount += 1;
    if (isFirstAttemptPass) {
      doc.firstTryPasses += 1;
    }
    if (cleanDuration > 0 && (doc.bestDurationSeconds === null || cleanDuration < doc.bestDurationSeconds)) {
      doc.bestDurationSeconds = cleanDuration;
    }

    const prevInterval = doc.intervalDays || 0;
    let nextInterval = 1;
    if (usedSolution) {
      nextInterval = 1;
    } else if (prevInterval === 0) {
      nextInterval = isFirstAttemptPass ? 3 : 1;
    } else if (prevInterval === 1) {
      nextInterval = 3;
    } else {
      nextInterval = Math.min(30, Math.round(prevInterval * (isFirstAttemptPass ? 2.2 : 1.7)));
    }
    doc.intervalDays = nextInterval;
    doc.nextReviewDate = new Date(now.getTime() + nextInterval * 86400000);
  } else {
    doc.intervalDays = 0;
    doc.nextReviewDate = new Date(now.getTime() + 12 * 3600000);
  }

  await doc.save();

  await User.findByIdAndUpdate(userId, {
    $set: { "readingStats.lastActiveDate": now }
  });

  return doc;
};

const buildDeterministicVibeDrill = ({ code, title, stackInfo, mode }) => {
  const fnName = detectPrimaryFunctionName(code);
  const starterCode = makeStarterFromSolution(code, mode);
  const cleanName = fnName || "solution";

  return {
    title: title || (fnName ? `Practice: ${fnName}` : "Custom Vibe-Code Drill"),
    mode,
    difficulty: "medium",
    estimatedMinutes: 10,
    prompt: `Practice rewriting/completing "${cleanName}" manually without AI assistance.`,
    marathiExplanation: `हा कोड तुम्ही AI मधून घेतला होता — आता स्वतः हाताने लिहून syntax व logic पक्का करा.`,
    functionName: fnName,
    starterCode,
    referenceSolution: code,
    hints: [
      `Review ${cleanName} inputs, null checks, and error handling first.`,
      "Use Unlock Solution only after making at least one manual attempt."
    ],
    testSuiteCode: buildFallbackTestsForCode(fnName, mode, starterCode)
  };
};

export const convertVibeCodeToDrill = async (
  userId,
  { code, title = "", stackId = "", mode = "fill_logic" }
) => {
  const cleanCode = String(code || "").trim();
  const stackInfo =
    (await resolveStackForUser(userId, stackId)) ||
    (await getOrCreateDefaultStack(userId, "Vibe Practice", "javascript"));
  const cleanMode = VALID_MODES.includes(mode) ? mode : "fill_logic";
  const cleanTitle = String(title || "").trim();

  let generated = null;
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    const models = ["gemini-2.0-flash", "gemini-1.5-flash"];
    const genAI = new GoogleGenerativeAI(apiKey);
    const prompt = `Convert this MERN code snippet into a manual practice drill.
Stack: ${stackInfo.name} (${stackInfo.language})
Mode: ${cleanMode}
Title hint: ${cleanTitle || "Auto-detect"}

Original Code:
${cleanCode.slice(0, 6000)}

Return ONLY valid JSON:
{
  "title": "Short practical title",
  "prompt": "Clear English requirement",
  "marathiExplanation": "Simple Marathi explanation in Devanagari",
  "functionName": "Primary function name",
  "starterCode": "Clean runnable starter code",
  "referenceSolution": "Working solution",
  "hints": ["Hint 1", "Hint 2"],
  "testSuiteCode": "Valid JS array literal: [{ name: '...', run: async () => { assert.strictEqual(..., ...); } }]"
}`;

    for (const modelName of models) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: { temperature: 0.2, maxOutputTokens: 4096 }
        });
        const res = await model.generateContent(prompt);
        const parsed = extractJsonObject(res?.response?.text() || "");
        if (
          parsed &&
          parsed.starterCode &&
          parsed.referenceSolution &&
          parsed.testSuiteCode &&
          isValidTestSuiteSyntax(parsed.testSuiteCode)
        ) {
          generated = {
            title: cleanTitle || String(parsed.title || "Custom Practice Drill").slice(0, 120),
            mode: cleanMode,
            difficulty: "medium",
            estimatedMinutes: 10,
            prompt: String(parsed.prompt || "Complete the drill manually without AI.").trim(),
            marathiExplanation: String(parsed.marathiExplanation || "").trim(),
            functionName: String(parsed.functionName || "").trim(),
            starterCode: String(parsed.starterCode),
            referenceSolution: String(parsed.referenceSolution),
            hints: Array.isArray(parsed.hints) ? parsed.hints.map(String).slice(0, 4) : [],
            testSuiteCode: String(parsed.testSuiteCode)
          };
          break;
        }
      } catch (err) {
        console.warn(`[CodingLab Vibe Convert] ${modelName} failed:`, err.message);
      }
    }
  }

  if (!generated) {
    generated = buildDeterministicVibeDrill({
      code: cleanCode,
      title: cleanTitle,
      stackInfo,
      mode: cleanMode
    });
  }

  const saved = await CustomCodingDrill.create({
    userId,
    stackId: stackInfo.id,
    stackName: stackInfo.name,
    track: stackInfo.isCustomStack ? stackInfo.name : stackInfo.id,
    language: stackInfo.language,
    ...generated,
    sourceType: "vibe",
    sourceSnippet: cleanCode.slice(0, 12000)
  });

  return serializeDrill(formatCustomDrill(saved), new Map(), { includeSolution: false, includeCode: false });
};
