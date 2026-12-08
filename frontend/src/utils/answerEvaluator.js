/**
 * Client-Side Answer Evaluation & Keyword Analytics
 * Evaluates spoken or typed answer in real-time without blocking server requests.
 */

const STOPWORDS = new Set([
  "the", "and", "is", "in", "it", "to", "of", "for", "with", "on", "that", "this",
  "are", "as", "by", "was", "be", "at", "or", "from", "an", "your", "can", "have",
  "has", "we", "you", "they", "which", "will", "all", "also", "into", "use", "used",
  "using", "when", "what", "how", "why", "where", "who", "more", "then", "their",
  "such", "than", "other", "some", "these", "between", "each", "both", "through"
]);

/**
 * Extracts salient keywords from an ideal answer if none were provided
 */
export const extractKeywords = (text, maxCount = 6) => {
  if (!text) return [];
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9_\-\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOPWORDS.has(w));

  const freq = {};
  for (const w of words) {
    freq[w] = (freq[w] || 0) + 1;
  }

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxCount)
    .map(([w]) => w);
};

const TECH_SYNONYMS = {
  async: ["asynchronous", "nonblocking", "non-blocking"],
  asynchronous: ["async", "nonblocking", "non-blocking"],
  auth: ["authentication", "authorization", "jwt", "token"],
  authentication: ["auth", "login", "jwt", "session"],
  db: ["database", "mongodb", "sql", "storage"],
  database: ["db", "mongodb", "sql", "collection", "schema"],
  middleware: ["middlewares", "interceptor", "next()"],
  middlewares: ["middleware"],
  closure: ["closures", "lexical"],
  closures: ["closure", "lexical"],
  promise: ["promises", "thenable", "async"],
  promises: ["promise"],
  component: ["components"],
  components: ["component"],
  state: ["usestate", "redux", "store"],
  hook: ["hooks", "useeffect", "usestate"],
  hooks: ["hook"],
  api: ["apis", "endpoint", "rest", "route"],
  rest: ["restful", "http", "endpoint"],
  dom: ["virtual dom", "vdom", "reconciliation"],
  render: ["rendering", "rerender", "re-render"],
  cache: ["caching", "redis", "memoization"],
  caching: ["cache", "redis", "memoize"]
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const matchesKeywordSmart = (userLower, kw) => {
  const kwLower = String(kw || "").toLowerCase().trim();
  if (!kwLower) return false;
  if (userLower.includes(kwLower)) return true;

  // Check whole-word stem match (e.g. plural/singular or prefix >= 5 chars)
  const stem = kwLower.length >= 5 ? kwLower.slice(0, -1) : kwLower;
  const wordRegex = new RegExp(`\\b${escapeRegex(stem)}[a-z0-9]*\\b`, "i");
  if (wordRegex.test(userLower)) return true;

  // Check tech synonyms
  const syns = TECH_SYNONYMS[kwLower];
  if (syns && syns.some((s) => userLower.includes(s))) return true;

  return false;
};

/**
 * Computes live match score and keyword analysis
 */
export const computeLiveScore = (idealAnswer = "", userAnswer = "", expectedKeywords = []) => {
  if (!userAnswer || userAnswer.trim().length === 0) {
    const fallbackKws = expectedKeywords.length > 0 ? expectedKeywords : extractKeywords(idealAnswer);
    return {
      score: 0,
      matchedKeywords: [],
      missedKeywords: fallbackKws,
      grade: "Not Answered",
      feedback: "Speak or type your answer to evaluate concept coverage.",
      color: "slate",
      wordCount: 0
    };
  }

  const userLower = userAnswer.toLowerCase();
  const keywords = expectedKeywords.length > 0 ? expectedKeywords : extractKeywords(idealAnswer, 5);

  const matched = [];
  const missed = [];

  for (const kw of keywords) {
    if (matchesKeywordSmart(userLower, kw)) {
      matched.push(kw);
    } else {
      missed.push(kw);
    }
  }

  // 1. Keyword coverage weight (70%)
  const keywordRatio = keywords.length > 0 ? matched.length / keywords.length : 0.5;

  // 2. Length/detail ratio weight (30%)
  const idealWords = idealAnswer.trim().split(/\s+/).filter(Boolean).length;
  const userWords = userAnswer.trim().split(/\s+/).filter(Boolean).length;
  const targetMinWords = Math.max(12, Math.round(idealWords * 0.35));
  const lengthRatio = Math.min(1, userWords / targetMinWords);

  const rawScore = Math.round(keywordRatio * 70 + lengthRatio * 30);
  const score = Math.max(0, Math.min(100, rawScore));

  let grade = "Needs More Detail";
  let color = "rose";
  let feedback = `Brief answer. Try covering key concepts: ${missed.slice(0, 3).join(", ") || "core definition & example"}.`;

  if (score >= 85) {
    grade = "Excellent Coverage";
    color = "emerald";
    feedback = "Strong explanation covering almost all core technical concepts.";
  } else if (score >= 65) {
    grade = "Good Answer";
    color = "indigo";
    feedback = missed.length
      ? `Good structure! Mentioning ${missed.slice(0, 3).join(", ")} will make it even stronger.`
      : "Good explanation with clear technical coverage.";
  } else if (score >= 40) {
    grade = "Partially Covered";
    color = "amber";
    feedback = `Decent start, but missed key concepts: ${missed.slice(0, 3).join(", ") || "detail"}.`;
  }

  return {
    score,
    matchedKeywords: matched,
    missedKeywords: missed,
    grade,
    feedback,
    color,
    wordCount: userWords
  };
};

