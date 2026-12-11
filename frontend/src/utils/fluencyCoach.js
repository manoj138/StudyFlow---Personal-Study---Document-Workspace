const FILLER_PATTERNS = [
  /\bum+\b/gi,
  /\buh+\b/gi,
  /\berr+\b/gi,
  /\byou know\b/gi,
  /\bbasically\b/gi,
  /\bactually\b/gi,
  /\blike\b/gi
];

/**
 * Analyze spoken Self-Introduction transcript for pace (WPM), filler words, and key concept coverage
 */
export const analyzeSpokenFluency = ({
  spokenText = "",
  targetScript = "",
  durationSeconds = 0,
  keyPoints = []
}) => {
  const cleanSpoken = spokenText.trim();
  if (!cleanSpoken) {
    return {
      wordCount: 0,
      wpm: 0,
      paceLabel: "No speech recorded",
      fillerCount: 0,
      coveragePercent: 0,
      matchedPoints: [],
      missedPoints: keyPoints
    };
  }

  const words = cleanSpoken.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const safeMinutes = Math.max(durationSeconds, 3) / 60;
  const wpm = Math.round(wordCount / safeMinutes);

  let paceLabel = "Balanced & Clear (Ideal: 115–145 WPM)";
  if (wpm < 100) paceLabel = "A bit slow — try speaking slightly faster";
  else if (wpm > 155) paceLabel = "A bit fast — add short pauses between sentences";

  let fillerCount = 0;
  for (const pattern of FILLER_PATTERNS) {
    const matches = cleanSpoken.match(pattern);
    if (matches) fillerCount += matches.length;
  }

  const spokenLower = cleanSpoken.toLowerCase();
  const matchedPoints = [];
  const missedPoints = [];

  const checkList = keyPoints.length > 0
    ? keyPoints
    : targetScript
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 5)
        .slice(0, 8);

  for (const item of checkList) {
    const token = String(item).toLowerCase().trim();
    if (!token) continue;
    if (spokenLower.includes(token)) {
      matchedPoints.push(item);
    } else {
      missedPoints.push(item);
    }
  }

  const coveragePercent =
    checkList.length > 0 ? Math.round((matchedPoints.length / checkList.length) * 100) : 75;

  return {
    wordCount,
    wpm,
    durationSec: Math.max(0, Math.round(durationSeconds || 0)),
    paceLabel,
    fillerCount,
    coveragePercent,
    matchedPoints,
    missedPoints
  };
};
