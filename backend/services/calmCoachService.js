import { polishEnglishSentence } from "./englishPolisherService.js";
import { PANIC_RESCUE_PHRASES, BUILT_IN_ANTI_PANIC_DRILLS } from "../data/calmAntiPanicDrills.js";

export { PANIC_RESCUE_PHRASES, BUILT_IN_ANTI_PANIC_DRILLS };

/**
 * Convert any InterviewSet or SelfIntro question dynamically into a 3-Step Formula Anti-Panic card
 */
export const buildFormulaCardFromQuestion = (qObj, idx = 0) => {
  const questionText = String(qObj?.question || "").replace(/```[\s\S]*?```/g, "").trim();
  const cleanAnswer = String(qObj?.answer || "")
    .replace(/```[\s\S]*?```/g, " (using clean code logic) ")
    .replace(/[`*_#]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const sentences = cleanAnswer
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  const step1Meaning = sentences[0] || cleanAnswer.slice(0, 140) || "Explain what this concept means in one simple sentence.";
  const step2Example = sentences[1] || `For example, we use ${qObj?.category || "this"} in real web apps to handle user workflows cleanly.`;
  const step3Benefit = sentences[2] || "Overall, this improves code clarity, speed, and reliability.";

  const words = step1Meaning.split(/\s+/).filter(Boolean);
  const starterPhrase =
    words.length >= 4
      ? `Start with: "${words.slice(0, 8).join(" ")}..."`
      : `Start with: "Basically, ${questionText.replace(/\?$/, "")} works by..."`;

  const quickHint = `Explain '${qObj?.category || "this topic"}' in 3 easy parts: 1) Simple meaning, 2) Project example, 3) Why it helps.`;

  return {
    id: qObj?._id ? String(qObj._id) : `custom-${idx}`,
    category: qObj?.category || "General",
    question: questionText,
    quickHint,
    starterPhrase,
    step1Meaning,
    step2Example,
    step3Benefit,
    easyEnglishAnswer: cleanAnswer || `${step1Meaning} ${step2Example} ${step3Benefit}`
  };
};

/**
 * Evaluate a completed Non-Stop Simulator or Freeze Drill session cleanly
 * Reuses polishEnglishSentence (with safe handling when an answer was silent/skipped)
 */
export const evaluateCalmSimulatorSession = async ({ items = [] }) => {
  const safeItems = Array.isArray(items) ? items : [];
  const evaluatedResults = [];

  for (const item of safeItems) {
    const question = String(item.question || "Technical Question").trim();
    const spokenText = String(item.spokenText || "").trim();
    const reactionTimeSec = Math.max(0, Number(item.reactionTimeSec) || 0);
    const wpm = Math.max(0, Number(item.wpm) || 0);
    const startedWithin5Sec = reactionTimeSec > 0 && reactionTimeSec <= 5.5;

    let easyPolishedText = "No speech was recorded — use a Panic Rescue Phrase next time so there is no silence!";
    if (spokenText.split(/\s+/).filter(Boolean).length >= 3) {
      try {
        const polished = await polishEnglishSentence({
          originalText: spokenText,
          topic: question
        });
        easyPolishedText = polished.easyEnglish || spokenText;
      } catch {
        easyPolishedText = spokenText;
      }
    } else if (spokenText.length > 0) {
      easyPolishedText = spokenText;
    }

    evaluatedResults.push({
      question,
      reactionTimeSec: Number(reactionTimeSec.toFixed(1)),
      spokenText: spokenText || "(Silent / Skipped)",
      easyPolishedText,
      wpm,
      startedWithin5Sec
    });
  }

  const spokenEntries = evaluatedResults.filter((r) => r.spokenText !== "(Silent / Skipped)");
  const avgReactionTimeSec =
    spokenEntries.length > 0
      ? Math.round(
          (spokenEntries.reduce((sum, r) => sum + r.reactionTimeSec, 0) /
            spokenEntries.length) *
            10
        ) / 10
      : 0;

  // Score calculation (0-100): Participation (45%) + Fast Start <=5s (35%) + Healthy Pace (20%)
  const participationRatio = evaluatedResults.length > 0 ? spokenEntries.length / evaluatedResults.length : 0;
  const fastStartCount = spokenEntries.filter((r) => r.startedWithin5Sec).length;
  const fastStartRatio = evaluatedResults.length > 0 ? fastStartCount / evaluatedResults.length : 0;
  const steadyPaceCount = spokenEntries.filter((r) => r.wpm >= 75 && r.wpm <= 165).length;
  const paceRatio = evaluatedResults.length > 0 ? steadyPaceCount / evaluatedResults.length : 0;

  const calmnessScore = Math.min(
    100,
    Math.round(participationRatio * 45 + fastStartRatio * 35 + paceRatio * 20)
  );

  return {
    questionsCount: evaluatedResults.length,
    avgReactionTimeSec,
    calmnessScore,
    results: evaluatedResults
  };
};
