import { CalmSession } from "../models/CalmSession.js";
import { InterviewSet } from "../models/InterviewSet.js";
import { SelfIntro } from "../models/SelfIntro.js";
import {
  PANIC_RESCUE_PHRASES,
  BUILT_IN_ANTI_PANIC_DRILLS,
  buildFormulaCardFromQuestion,
  evaluateCalmSimulatorSession
} from "../services/calmCoachService.js";

/**
 * Fetch Anti-Panic drill questions (built-in + user's saved InterviewSets/SelfIntro),
 * Rescue Phrases, Pre-Interview Warm-Up Intro, and past Calmness progress
 */
export const getCalmDrillPack = async (req, res, next) => {
  try {
    const [sets, latestIntro, recentSessions] = await Promise.all([
      InterviewSet.find({ userId: req.user._id }).sort({ updatedAt: -1 }).limit(3),
      SelfIntro.findOne({ userId: req.user._id }).sort({ createdAt: -1 }),
      CalmSession.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(10)
    ]);

    const seenQuestions = new Set(
      BUILT_IN_ANTI_PANIC_DRILLS.map((d) => d.question.toLowerCase())
    );
    const customDrills = [];

    // Pull up to 6 cross/HR questions from user's uploaded Resume SelfIntro if available
    if (latestIntro) {
      const resumeQs = [
        ...(latestIntro.crossQuestions || []),
        ...(latestIntro.hrQuestions || [])
      ].slice(0, 6);

      for (let i = 0; i < resumeQs.length; i++) {
        const card = buildFormulaCardFromQuestion(resumeQs[i], i);
        if (card.question.length > 5 && !seenQuestions.has(card.question.toLowerCase())) {
          seenQuestions.add(card.question.toLowerCase());
          customDrills.push(card);
        }
      }
    }

    // Pull up to 12 questions from user's InterviewSets (prioritizing non-mastered cards)
    for (const set of sets) {
      const candidates = (set.questions || [])
        .filter((q) => q.spacedRepetition?.status !== "mastered")
        .slice(0, 5);
      for (let i = 0; i < candidates.length; i++) {
        const card = buildFormulaCardFromQuestion(candidates[i], customDrills.length);
        if (card.question.length > 5 && !seenQuestions.has(card.question.toLowerCase())) {
          seenQuestions.add(card.question.toLowerCase());
          customDrills.push(card);
        }
        if (customDrills.length >= 15) break;
      }
      if (customDrills.length >= 15) break;
    }

    // Interleave custom questions & built-in essentials so user practices both
    const drills = [...BUILT_IN_ANTI_PANIC_DRILLS, ...customDrills];

    const fallbackIntro =
      BUILT_IN_ANTI_PANIC_DRILLS.find((d) => d.id === "builtin-intro")?.easyEnglishAnswer ||
      "Good morning! I am a Full Stack Developer with practical experience in React, Node.js, and MongoDB.";

    const selfIntroWarmup =
      latestIntro?.scripts?.standard60s ||
      latestIntro?.scripts?.short30s ||
      fallbackIntro;

    res.json({
      success: true,
      selfIntroWarmup,
      rescuePhrases: PANIC_RESCUE_PHRASES,
      drills,
      recentSessions
    });
  } catch (error) {
    console.error("[Calm Coach Controller - getCalmDrillPack]:", error);
    next(error);
  }
};

/**
 * Evaluate and save a Simulator or Freeze Drill session
 */
export const submitCalmSession = async (req, res, next) => {
  try {
    const { mode = "simulator", items = [] } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Session must contain at least one practiced question."
      });
    }

    const validMode = ["freeze_drill", "simulator"].includes(mode) ? mode : "simulator";
    const evaluation = await evaluateCalmSimulatorSession({ items });

    const session = await CalmSession.create({
      userId: req.user._id,
      mode: validMode,
      ...evaluation
    });

    res.status(201).json({
      success: true,
      message: "Session analyzed & saved!",
      session
    });
  } catch (error) {
    console.error("[Calm Coach Controller - submitCalmSession]:", error);
    next(error);
  }
};
