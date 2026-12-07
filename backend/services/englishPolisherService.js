import { generateJsonWithGemini } from "./resumeIntroService.js";
import { DAILY_SPEAKING_TOPICS } from "../data/englishSpeakingTopics.js";

export { DAILY_SPEAKING_TOPICS };

/**
 * Deterministically pick today's speaking topic with optional offset for shuffling
 */
export const getDailySpeakingTopic = (offset = 0) => {
  const daysSinceEpoch = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  const safeOffset = Number.isFinite(Number(offset)) ? Number(offset) : 0;
  const idx = ((daysSinceEpoch + safeOffset) % DAILY_SPEAKING_TOPICS.length + DAILY_SPEAKING_TOPICS.length) % DAILY_SPEAKING_TOPICS.length;
  return {
    ...DAILY_SPEAKING_TOPICS[idx],
    totalTopics: DAILY_SPEAKING_TOPICS.length
  };
};

/**
 * Deterministic rule-based polisher fallback when AI is unreachable
 */
const polishSentenceHeuristic = (originalText, topic = "") => {
  let text = String(originalText || "").trim().replace(/\s+/g, " ");
  const mistakesFixed = [];

  const applyFix = (regex, replacement, fromLabel, toLabel, reason) => {
    if (regex.test(text)) {
      text = text.replace(regex, replacement);
      mistakesFixed.push({ from: fromLabel, to: toLabel, reason });
    }
  };

  // Fix lowercase standalone "i"
  applyFix(
    /\bi\b/g,
    "I",
    "i",
    "I",
    "In English, the word 'I' is always written with a capital letter."
  );

  // Common spoken tense / verb / connector improvements
  applyFix(
    /\bi am agree\b/gi,
    "I agree",
    "I am agree",
    "I agree",
    "'agree' is already an action verb, so say 'I agree' instead of 'I am agree'."
  );
  applyFix(
    /\byesterday I (\w+)\b/gi,
    (full, verb) => {
      const pastMap = {
        fix: "fixed",
        finish: "finished",
        work: "worked",
        create: "created",
        build: "built",
        make: "made",
        solve: "solved",
        push: "pushed",
        check: "checked",
        test: "tested",
        learn: "learned"
      };
      const lowerVerb = verb.toLowerCase();
      return `Yesterday, I ${pastMap[lowerVerb] || verb}`;
    },
    "Yesterday I + present verb",
    "Yesterday, I + past tense verb",
    "When talking about the past ('Yesterday'), use the past-tense verb form (e.g., fixed, worked, built)."
  );
  applyFix(
    /\bnode js\b/gi,
    "Node.js",
    "node js",
    "Node.js",
    "Use the standard spelling 'Node.js' when naming the runtime."
  );
  applyFix(
    /\bdont\b/gi,
    "don't",
    "dont",
    "don't",
    "Include the apostrophe in 'don't' for clean written English."
  );
  applyFix(
    /\bfor handle\b/gi,
    "to handle",
    "for handle",
    "to handle",
    "To state purpose, use 'to + base verb' ('to handle') instead of 'for + verb'."
  );
  applyFix(
    /\buser login then\b/gi,
    "When a user logs in,",
    "User login then",
    "When a user logs in,",
    "Connecting actions with 'When a user logs in,' sounds much more natural than 'then'."
  );
  applyFix(
    /\btoday I work on\b/gi,
    "Today, I am working on",
    "Today I work on",
    "Today, I am working on",
    "Use 'I am working on...' to describe work currently in progress."
  );
  applyFix(
    /\bi build\b/gi,
    "I built",
    "I build",
    "I built",
    "Use the past tense 'I built...' when describing a project you already created."
  );
  applyFix(
    /\bi complete\b/gi,
    "I completed",
    "I complete",
    "I completed",
    "Use the past tense 'I completed' for finished degrees or tasks."
  );
  applyFix(
    /\bdiscuss about\b/gi,
    "discuss",
    "discuss about",
    "discuss",
    "Do not add 'about' after 'discuss' — say 'discuss this topic' directly."
  );
  applyFix(
    /\brevert back\b/gi,
    "reply",
    "revert back",
    "reply",
    "Use simple, natural words like 'reply' or 'get back to you' instead of 'revert back'."
  );
  applyFix(
    /\bmore better\b/gi,
    "much better",
    "more better",
    "much better",
    "Never put 'more' before 'better'; say 'much better' instead."
  );
  applyFix(
    /\bdidn'?t went\b/gi,
    "didn't go",
    "didn't went",
    "didn't go",
    "After 'did' or 'didn't', always use the base verb form ('go', not 'went')."
  );
  applyFix(
    /\bi am having\b/gi,
    "I have",
    "I am having",
    "I have",
    "Use 'I have' instead of 'I am having' when talking about skills or experience."
  );
  applyFix(
    /\bi am improve\b/gi,
    "I am improving",
    "I am improve",
    "I am improving",
    "After 'I am', add '-ing' to show an ongoing action ('I am improving')."
  );
  applyFix(
    /\bvery much good\b/gi,
    "very good",
    "very much good",
    "very good",
    "Keep it natural by saying 'very good' or 'really good' instead of 'very much good'."
  );

  // Capitalize first character & ensure ending punctuation
  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
    if (!/[.!?]$/.test(text)) {
      text += ".";
    }
  }

  if (mistakesFixed.length === 0) {
    mistakesFixed.push({
      from: "Raw spoken phrasing",
      to: "Clean punctuation & capitalization",
      reason: "Your sentence is already clear and easy to follow; only capitalization and punctuation were tidied up."
    });
  }

  const proEnglish = text
    .replace(/\bmake\b/gi, "create")
    .replace(/\bfix\b/gi, "resolve")
    .replace(/\bcheck\b/gi, "verify");

  return {
    topic: topic || "General Speaking",
    originalText: originalText.trim(),
    easyEnglish: text,
    proEnglish: proEnglish !== text ? proEnglish : text,
    mistakesFixed,
    meaning: "Polished into clear, natural spoken English you can say confidently in interviews."
  };
};

/**
 * Polish broken/informal English sentences into Easy & Correct Spoken English with simple English explanations
 */
export const polishEnglishSentence = async ({ originalText, topic = "General Speaking" }) => {
  const cleanOriginal = String(originalText || "").trim();
  if (!cleanOriginal) {
    throw new Error("Please speak or type a sentence to polish.");
  }

  const prompt = `
You are a kind, practical Spoken English & Technical Interview Coach for software developers.
A developer wrote or spoke the sentence below on the topic: "${topic}".
Your job is to fix grammar, tense, articles (a/an/the), prepositions, and sentence flow while keeping the meaning 100% the same.

CRITICAL RULES:
1. "easyEnglish" MUST use VERY SIMPLE, EASY, EVERYDAY ENGLISH words (never use heavy/fancy words like "leverage", "utilize", "facilitate", "subsequently"). It should sound natural when spoken aloud in an interview or team call.
2. "proEnglish" can be a slightly sharper, confident corporate version (still clear and easy to say).
3. "mistakesFixed" must list 1 to 4 exact changes made, with short, beginner-friendly explanations in SIMPLE ENGLISH ("reason") — zero non-English words.
4. "meaning" must be a 1-sentence simple English takeaway explaining why the corrected sentence works well.

RETURN ONLY VALID JSON (no markdown code fences, no prose outside JSON):
{
  "easyEnglish": "Simple, natural, grammatically correct spoken English version",
  "proEnglish": "Slightly more polished corporate version",
  "mistakesFixed": [
    {
      "from": "wrong or awkward phrase from input",
      "to": "corrected easy phrase",
      "reason": "Short explanation in simple English (e.g., Use past tense 'built' for finished work)"
    }
  ],
  "meaning": "One clear sentence summarizing the takeaway in simple English."
}

USER INPUT:
${cleanOriginal.slice(0, 3000)}
`;

  const aiResult = await generateJsonWithGemini(prompt);
  if (aiResult && aiResult.easyEnglish) {
    const normalizedFixes = Array.isArray(aiResult.mistakesFixed)
      ? aiResult.mistakesFixed.slice(0, 5).map((f) => ({
          from: String(f.from || "").trim(),
          to: String(f.to || "").trim(),
          reason: String(f.reason || f.reasonMarathi || "").trim()
        }))
      : [];

    return {
      topic,
      originalText: cleanOriginal,
      easyEnglish: String(aiResult.easyEnglish).trim(),
      proEnglish: String(aiResult.proEnglish || aiResult.easyEnglish).trim(),
      mistakesFixed: normalizedFixes,
      meaning: String(aiResult.meaning || aiResult.marathiMeaning || "").trim()
    };
  }

  console.log("[English Polisher] Using offline rule-based sentence polisher fallback.");
  return polishSentenceHeuristic(cleanOriginal, topic);
};
