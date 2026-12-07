import { generateJsonWithGemini } from "./resumeIntroService.js";

export const DAILY_SPEAKING_TOPICS = [
  {
    id: 1,
    category: "Authentication",
    topic: "How does JWT authentication work?",
    marathiHint: "युझर लॉगिन करतो -> सर्व्हर JWT टोकन देतो -> प्रत्येक प्रोटेक्टेड रिक्वेस्टसोबत टोकन तपासले जाते.",
    starterExample: "User login then server create token and verify it every time"
  },
  {
    id: 2,
    category: "React.js",
    topic: "Explain useEffect hook in simple words.",
    marathiHint: "कंपोनंट रेंडर झाल्यावर API कॉल, टायमर किंवा इव्हेंट्स चालवण्यासाठी वापरतात; dependency array बद्दल सांगा.",
    starterExample: "useEffect run after render and call API one time using empty array"
  },
  {
    id: 3,
    category: "Debugging",
    topic: "Tell me about a bug you fixed recently.",
    marathiHint: "कोणता बग आला होता, तुम्ही Logs/Network मध्ये काय तपासले, आणि तो कसा सोडवला ते सांगा.",
    starterExample: "Yesterday login API fail so I check backend log and fix missing await"
  },
  {
    id: 4,
    category: "Node.js",
    topic: "Why is Node.js fast for I/O tasks?",
    marathiHint: "Event Loop आणि Non-blocking I/O मुळे Node.js एका वेळी अनेक रिक्वेस्ट थांबून न राहता हाताळतो.",
    starterExample: "Node js not wait for database work it use event loop for handle many request"
  },
  {
    id: 5,
    category: "Express.js",
    topic: "What is middleware in Express.js?",
    marathiHint: "रिक्वेस्ट आणि रिस्पॉन्सच्या मध्ये चालणारे फंक्शन (उदा. auth check, logging) जे next() वापरते.",
    starterExample: "Middleware run between request and response and check user token before controller"
  },
  {
    id: 6,
    category: "MongoDB",
    topic: "When do you use indexing in MongoDB?",
    marathiHint: "डेटा शोधण्याचा वेग वाढवण्यासाठी Index वापरतात, पण जास्त Index असल्यास write/insert हळू होऊ शकतो.",
    starterExample: "Index help MongoDB find data fast without scan full collection"
  },
  {
    id: 7,
    category: "Daily Standup",
    topic: "Give a quick daily standup update to your team.",
    marathiHint: "काल काय केले, आज काय करणार आहात आणि काही अडचण (blocker) आहे का ते ३ वाक्यांत सांगा.",
    starterExample: "Yesterday I finish user profile API today I work on frontend page no blocker"
  },
  {
    id: 8,
    category: "React.js",
    topic: "Difference between state and props in React?",
    marathiHint: "Props पालकांकडून (parent) येतात व बदलत नाहीत; State कंपोनंटच्या आत असते व बदलू शकते.",
    starterExample: "Props come from parent and cannot change but state live inside component and update UI"
  },
  {
    id: 9,
    category: "Architecture",
    topic: "How do React and Express communicate in MERN?",
    marathiHint: "React मधून Fetch किंवा Axios ने HTTP रिक्वेस्ट जाते, Express ती प्रोसेस करून MongoDB मधून डेटा आणतो व JSON पाठवतो.",
    starterExample: "React send API request by Axios then Express talk to MongoDB and return JSON"
  },
  {
    id: 10,
    category: "HR Round",
    topic: "Why should we hire you?",
    marathiHint: "तुमचा प्रॅक्टिकल अनुभव, लवकर शिकण्याची वृत्ती आणि टीमला तुम्ही कशी मदत कराल ते सांगा.",
    starterExample: "I have experience in MERN project and I learn fast and work hard for team"
  },
  {
    id: 11,
    category: "Security",
    topic: "How do you store passwords safely in backend?",
    marathiHint: "पासवर्ड सरळ सेव्ह करत नाही; bcrypt ने hash करतो आणि लॉगिनवेळी compare करतो.",
    starterExample: "We never save plain password we hash password using bcrypt before store in database"
  },
  {
    id: 12,
    category: "JavaScript",
    topic: "What is async/await in JavaScript?",
    marathiHint: "Promises सोप्या पद्धतीने वापरण्यासाठी आणि कोड वाचायला सोपा ठेवण्यासाठी async/await वापरतात.",
    starterExample: "Async await help us write promise code clean and easy to read with try catch"
  },
  {
    id: 13,
    category: "HR Round",
    topic: "What do you do when you get stuck on a coding problem?",
    marathiHint: "प्रथम error नीट वाचतो, console/logs पाहतो, docs तपासतो आणि गरज पडल्यास टीममेटशी बोलतो.",
    starterExample: "First I read error message check console log search docs then ask senior if still stuck"
  },
  {
    id: 14,
    category: "Project",
    topic: "Explain your favorite MERN project in 3–4 simple lines.",
    marathiHint: "प्रोजेक्ट कशासाठी आहे, कोणते तंत्रज्ञान वापरले आणि युझरला काय फायदा होतो ते सांगा.",
    starterExample: "I build study platform use React Node MongoDB where student upload PDF and practice interview"
  },
  {
    id: 15,
    category: "React.js",
    topic: "Why are keys important when rendering lists in React?",
    marathiHint: "लिस्टमधील कोणता आयटम बदलला, जोडला किंवा काढला हे ओळखण्यासाठी React ला unique key लागते.",
    starterExample: "Key help React know which list item change or delete so UI update correct"
  }
];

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
