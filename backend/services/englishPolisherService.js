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

  const applyFix = (regex, replacement, fromLabel, toLabel, reasonMarathi) => {
    if (regex.test(text)) {
      text = text.replace(regex, replacement);
      mistakesFixed.push({ from: fromLabel, to: toLabel, reasonMarathi });
    }
  };

  // Fix lowercase standalone "i"
  applyFix(
    /\bi\b/g,
    "I",
    "i",
    "I",
    "इंग्रजीत 'I' (मी) नेहमी कॅपिटल अक्षरात लिहितात."
  );

  // Common spoken tense / verb / connector improvements
  applyFix(
    /\bi am agree\b/gi,
    "I agree",
    "I am agree",
    "I agree",
    "'agree' हे क्रियापद आहे, त्यामुळे 'I am agree' ऐवजी थेट 'I agree' वापरावे."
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
    "भूतकाळाबद्दल ('Yesterday') बोलताना क्रियापदाचे भूतकाळी रूप (उदा. fixed, worked, built) वापरावे."
  );
  applyFix(
    /\bnode js\b/gi,
    "Node.js",
    "node js",
    "Node.js",
    "टेक्नॉलॉजीचे अचूक नाव 'Node.js' असे लिहावे."
  );
  applyFix(
    /\bdont\b/gi,
    "don't",
    "dont",
    "don't",
    "नकारार्थी वाक्यात 'don't' असा योग्य apostrophe वापरावा."
  );
  applyFix(
    /\bfor handle\b/gi,
    "to handle",
    "for handle",
    "to handle",
    "उद्देश सांगताना 'for + verb' ऐवजी 'to + verb' (उदा. to handle) वापरतात."
  );
  applyFix(
    /\buser login then\b/gi,
    "When a user logs in,",
    "User login then",
    "When a user logs in,",
    "दोन घटना जोडताना नुसते 'then' वापरण्याऐवजी 'When a user logs in,' असे जोडल्यास वाक्य नैसर्गिक वाटते."
  );
  applyFix(
    /\btoday I work on\b/gi,
    "Today, I am working on",
    "Today I work on",
    "Today, I am working on",
    "आजच्या चालू कामाबद्दल सांगताना 'I am working on...' वापरतात."
  );
  applyFix(
    /\bi build\b/gi,
    "I built",
    "I build",
    "I built",
    "तुम्ही बनवलेल्या प्रोजेक्टबद्दल सांगताना 'I built...' (भूतकाळ) वापरावे."
  );
  applyFix(
    /\bi complete\b/gi,
    "I completed",
    "I complete",
    "I completed",
    "शिक्षण पूर्ण झाल्याचे सांगताना 'I completed' (भूतकाळ) वापरावे."
  );
  applyFix(
    /\bdiscuss about\b/gi,
    "discuss",
    "discuss about",
    "discuss",
    "'discuss' नंतर 'about' लावत नाहीत — थेट 'discuss this topic' असे बोलतात."
  );
  applyFix(
    /\brevert back\b/gi,
    "reply",
    "revert back",
    "reply",
    "'revert back' ऐवजी सोपे व अचूक 'reply' किंवा 'get back to you' वापरावे."
  );
  applyFix(
    /\bmore better\b/gi,
    "much better",
    "more better",
    "much better",
    "'better' आधी 'more' लावत नाहीत; 'much better' बरोबर आहे."
  );
  applyFix(
    /\bdidn'?t went\b/gi,
    "didn't go",
    "didn't went",
    "didn't go",
    "'did / didn't' सोबत नेहमी क्रियापदाचे पहिले रूप ('go') वापरतात."
  );
  applyFix(
    /\bi am having\b/gi,
    "I have",
    "I am having",
    "I have",
    "अनुभव किंवा कौशल्य सांगताना 'I am having' ऐवजी 'I have' वापरणे जास्त योग्य आहे."
  );
  applyFix(
    /\bi am improve\b/gi,
    "I am improving",
    "I am improve",
    "I am improving",
    "'am' नंतर चालू क्रिया सांगताना क्रियापदाला '-ing' ('improving') लावतात."
  );
  applyFix(
    /\bvery much good\b/gi,
    "very good",
    "very much good",
    "very good",
    "'very much good' ऐवजी फक्त 'very good' किंवा 'really good' वापरावे."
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
      reasonMarathi: "तुमचे वाक्य आधीपासूनच सोपे आणि स्पष्ट आहे; फक्त कॅपिटलायझेशन व विरामचिन्हे व्यवस्थित केली आहेत."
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
    marathiMeaning: "हे वाक्य सोप्या, नैसर्गिक आणि इंटरव्ह्यूमध्ये आत्मविश्वासाने बोलता येईल अशा इंग्लिशमध्ये सुधारले आहे."
  };
};

/**
 * Polish broken/informal English sentences into Easy & Correct Spoken English with Marathi explanations
 */
export const polishEnglishSentence = async ({ originalText, topic = "General Speaking" }) => {
  const cleanOriginal = String(originalText || "").trim();
  if (!cleanOriginal) {
    throw new Error("Please speak or type a sentence to polish.");
  }

  const prompt = `
You are a kind, practical Spoken English & Technical Interview Coach for Marathi/Indian software developers.
A developer wrote or spoke the sentence below on the topic: "${topic}".
Your job is to fix grammar, tense, articles (a/an/the), prepositions, and sentence flow while keeping the meaning 100% the same.

CRITICAL RULES:
1. "easyEnglish" MUST use VERY SIMPLE, EASY, EVERYDAY ENGLISH words (never use heavy/fancy words like "leverage", "utilize", "facilitate", "subsequently"). It should sound natural when spoken aloud in an interview or team call.
2. "proEnglish" can be a slightly sharper, confident corporate version (still clear and easy to say).
3. "mistakesFixed" must list 1 to 4 exact changes made, with short, super-clear explanations in MARATHI ("reasonMarathi") so the user understands why it changed and learns!
4. "marathiMeaning" must be a 1-sentence Marathi meaning of the final corrected sentence.

RETURN ONLY VALID JSON (no markdown code fences, no prose outside JSON):
{
  "easyEnglish": "Simple, natural, grammatically correct spoken English version",
  "proEnglish": "Slightly more polished corporate version",
  "mistakesFixed": [
    {
      "from": "wrong or awkward phrase from input",
      "to": "corrected easy phrase",
      "reasonMarathi": "मराठीत साधे स्पष्टीकरण (उदा. भूतकाळ, a/the आर्टिकल, किंवा शब्दक्रम)"
    }
  ],
  "marathiMeaning": "सुधारलेल्या इंग्लिश वाक्याचा सोपा मराठी अर्थ."
}

USER INPUT:
${cleanOriginal.slice(0, 3000)}
`;

  const aiResult = await generateJsonWithGemini(prompt);
  if (aiResult && aiResult.easyEnglish) {
    return {
      topic,
      originalText: cleanOriginal,
      easyEnglish: String(aiResult.easyEnglish).trim(),
      proEnglish: String(aiResult.proEnglish || aiResult.easyEnglish).trim(),
      mistakesFixed: Array.isArray(aiResult.mistakesFixed) ? aiResult.mistakesFixed.slice(0, 5) : [],
      marathiMeaning: String(aiResult.marathiMeaning || "").trim()
    };
  }

  console.log("[English Polisher] Using offline rule-based sentence polisher fallback.");
  return polishSentenceHeuristic(cleanOriginal, topic);
};
