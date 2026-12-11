import mongoose from "mongoose";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { InterviewSet } from "../models/InterviewSet.js";
import { SelfIntro } from "../models/SelfIntro.js";
import { Document } from "../models/Document.js";

const COMMON_TECH_TERMS = [
  "javascript",
  "typescript",
  "react",
  "next",
  "nextjs",
  "node",
  "nodejs",
  "express",
  "mongodb",
  "mongoose",
  "mysql",
  "postgresql",
  "sql",
  "sqlite",
  "redis",
  "docker",
  "git",
  "rest",
  "graphql",
  "jwt",
  "oauth",
  "tailwind",
  "redux",
  "dsa",
  "java",
  "python",
  "android",
  "kotlin",
  "testing",
  "jest",
  "cypress",
  "microservices",
  "aws",
  "ci/cd",
  "html",
  "css"
];

/**
 * Extract high-signal technical keywords from a Job Description
 */
export const extractJdKeywords = (jdText = "", roleText = "") => {
  const combined = `${roleText} ${jdText}`.toLowerCase();
  const matched = [];
  for (const term of COMMON_TECH_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "i");
    if (regex.test(combined) && !matched.includes(term)) {
      matched.push(term);
    }
  }
  return matched.slice(0, 12);
};

/**
 * Gather user's weakest / unmastered InterviewSet questions ranked by JD relevance & low score
 */
export const gatherUserWeakQuestions = async (userId, jdKeywords = [], limit = 5) => {
  const sets = await InterviewSet.find({ userId }).lean();
  const candidates = [];

  for (const set of sets) {
    const lowestScoreByQId = {};
    for (const att of set.attempts || []) {
      for (const r of att.results || []) {
        const qId = r.questionId?.toString();
        if (!qId) continue;
        if (lowestScoreByQId[qId] === undefined || r.score < lowestScoreByQId[qId]) {
          lowestScoreByQId[qId] = r.score;
        }
      }
    }

    for (const q of set.questions || []) {
      const qId = q._id?.toString();
      const lastScore = qId && lowestScoreByQId[qId] !== undefined ? lowestScoreByQId[qId] : null;
      const status = q.spacedRepetition?.status || "new";
      if (status === "mastered" && (lastScore === null || lastScore >= 85)) continue;

      const haystack = `${q.question} ${q.category} ${(q.keywords || []).join(" ")} ${set.topic || ""}`.toLowerCase();
      const jdHits = jdKeywords.reduce((acc, kw) => (haystack.includes(kw) ? acc + 1 : acc), 0);

      let priority = jdHits * 30;
      if (lastScore !== null && lastScore < 75) priority += 100 - lastScore;
      if (status === "learning" || status === "review") priority += 20;
      if (q.difficulty === "hard") priority += 10;

      candidates.push({
        question: q.question,
        answer: q.answer,
        marathiHint: q.marathiExplanation || "",
        category: q.category || set.topic || "Technical",
        lastScore,
        priority
      });
    }
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return candidates.slice(0, limit).map(({ priority, ...rest }) => rest);
};

/**
 * Gather SelfIntro project pitches & JD-relevant Library documents
 */
export const gatherProjectAndDocContext = async (userId, selfIntroId, jdKeywords = []) => {
  let introDoc = null;
  if (selfIntroId && mongoose.Types.ObjectId.isValid(selfIntroId)) {
    introDoc = await SelfIntro.findOne({ _id: selfIntroId, userId }).lean();
  }
  if (!introDoc) {
    introDoc = await SelfIntro.findOne({ userId }).sort({ updatedAt: -1 }).lean();
  }

  const docs = await Document.find({ userId })
    .select("_id title fileType aiSummary")
    .sort({ updatedAt: -1 })
    .limit(20)
    .lean();

  const relatedDocs = docs
    .map((d) => {
      const text = `${d.title} ${d.aiSummary || ""}`.toLowerCase();
      const hits = jdKeywords.reduce((acc, kw) => (text.includes(kw) ? acc + 1 : acc), 0);
      return {
        documentId: d._id,
        title: d.title,
        fileType: d.fileType,
        hits
      };
    })
    .filter((d) => d.hits > 0 || docs.length <= 4)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 4)
    .map(({ hits, ...rest }) => rest);

  return { introDoc, relatedDocs };
};

const buildFallbackBriefing = ({
  companyName,
  targetRole,
  jdKeywords,
  introDoc,
  userName
}) => {
  const cleanName = userName ? userName.split(" ")[0] : "Manoj";
  const topStack = jdKeywords.length > 0 ? jdKeywords.slice(0, 4).join(", ") : "JavaScript, React, Node.js, MongoDB";
  const skills = introDoc?.extractedProfile?.skills?.slice(0, 5)?.join(", ") || topStack;

  const openingHook = {
    script30s:
      introDoc?.scripts?.short30s ||
      `Hi, I'm ${cleanName}, a ${targetRole} focused on ${skills}. I've built full-stack applications with clean REST APIs, authentication, and responsive UIs, and I'm excited to contribute to ${companyName}'s engineering team right away.`,
    cueBullets:
      introDoc?.scripts?.cuePoints?.slice(0, 4)?.map((c) => `${c.step}: ${c.cue}`) || [
        `Role Fit: ${targetRole}`,
        `Core Stack: ${skills}`,
        `Key Project: End-to-end architecture + deployment`,
        `Goal: Contribute quickly at ${companyName}`
      ]
  };

  const trapQuestions = [
    {
      question: `How does ${jdKeywords[0] ? jdKeywords[0].toUpperCase() : "JavaScript"} handle async execution under load?`,
      crispAnswer: "Walk through Call Stack → Web APIs → Microtask Queue (Promises) → Macrotask Queue (timers/I/O), noting non-blocking I/O.",
      avoidMistake: "Avoid saying 'JavaScript is multi-threaded' — JS runtime is single-threaded with async offloading.",
      marathiHint: "आधी Call Stack, नंतर Microtask (Promises), आणि शेवटी Macrotask चालतो हे क्रमाने सांगा."
    },
    {
      question: "How do you secure authentication tokens in production (JWT + Refresh)?",
      crispAnswer: "Short-lived Access Token + HTTP-only Secure Cookie Refresh Token with rotation and server-side revocation on logout.",
      avoidMistake: "Don't store sensitive long-lived tokens blindly in plain localStorage without mentioning XSS risk.",
      marathiHint: "HTTP-only cookie मुळे XSS पासून सुरक्षा मिळते हे नक्की नमूद करा."
    },
    {
      question: "How would you debug a sudden slow database query in production?",
      crispAnswer: "Inspect query plan with explain(), add compound indexes on filter/sort fields, paginate results, and check N+1 loops.",
      avoidMistake: "Avoid vague 'upgrade server RAM' before checking missing indexes and query structure.",
      marathiHint: "प्रथम explain(), नंतर proper Index आणि Pagination सांगणे महत्त्वाचे."
    },
    {
      question: "What happens if your API succeeds for payment/order but client network drops mid-response?",
      crispAnswer: "Use idempotency keys on POST/payment endpoints + database transactions/webhooks so retries never create duplicate writes.",
      avoidMistake: "Don't ignore duplicate-submission edge cases.",
      marathiHint: "Idempotency key आणि transaction मुळे duplicate data टळतो."
    },
    {
      question: `Why do you want to join ${companyName} as a ${targetRole}?`,
      crispAnswer: `Align your real stack (${topStack}) with ${companyName}'s product domain and emphasize ownership, fast learning, and shipping cleanly.`,
      avoidMistake: "Avoid generic 'I need a job / good salary' answers.",
      marathiHint: "कंपनीचे काम + तुमचा stack कसा उपयोगी ठरेल ते जोडून सांगा."
    }
  ];

  const projectDefense =
    Array.isArray(introDoc?.projectPitches) && introDoc.projectPitches.length > 0
      ? introDoc.projectPitches.slice(0, 2).map((p) => ({
          projectName: p.name,
          pitch: p.pitch60s,
          toughCrossQuestion: `In ${p.name}, how would you scale it to 10,000 concurrent users and prevent bottlenecks?`,
          suggestedAnswer: "Add DB indexes on hot queries, cache frequent reads (Redis), move heavy tasks to queues, and enforce rate limiting."
        }))
      : [
          {
            projectName: "Primary Full-Stack Project",
            pitch: "Built a modular full-stack web app with JWT auth, structured API validation, and responsive frontend state management.",
            toughCrossQuestion: "Why did you choose this database and how did you handle error/loading edge cases?",
            suggestedAnswer: "Mention schema flexibility vs relational integrity, centralized Express error middleware, and optimistic UI/loading states."
          }
        ];

  const questionsToAskHr = [
    `What does the first 60 days look like for a ${targetRole} joining ${companyName}?`,
    "Which core codebase or product challenge is the team focusing on this quarter?",
    "How are code reviews and mentorship structured for junior/new engineers?"
  ];

  return { openingHook, trapQuestions, projectDefense, questionsToAskHr };
};

/**
 * Generate full Emergency Pre-Interview War-Room Briefing
 */
export const buildWarRoomBriefing = async ({
  userId,
  companyName,
  targetRole = "Software Developer",
  minutesAvailable = 30,
  jobDescription = "",
  selfIntroId = "",
  userName = "Manoj"
}) => {
  const validMinutes = [15, 30, 60].includes(Number(minutesAvailable)) ? Number(minutesAvailable) : 30;
  const jdKeywords = extractJdKeywords(jobDescription, targetRole);
  const weakLimit = validMinutes === 15 ? 4 : validMinutes === 60 ? 7 : 5;

  const [weakQuestions, { introDoc, relatedDocs }] = await Promise.all([
    gatherUserWeakQuestions(userId, jdKeywords, weakLimit),
    gatherProjectAndDocContext(userId, selfIntroId, jdKeywords)
  ]);

  const fallback = buildFallbackBriefing({
    companyName,
    targetRole,
    jdKeywords,
    introDoc,
    userName
  });

  let openingHook = fallback.openingHook;
  let trapQuestions = fallback.trapQuestions;
  let projectDefense = fallback.projectDefense;
  let questionsToAskHr = fallback.questionsToAskHr;

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && jobDescription.trim().length >= 20) {
    const modelsToTry = [
      "gemini-flash-latest",
      "gemini-2.0-flash",
      "gemini-1.5-flash",
      "gemini-flash-lite-latest"
    ];
    const genAI = new GoogleGenerativeAI(apiKey);
    const projectSummary = (introDoc?.projectPitches || [])
      .slice(0, 2)
      .map((p) => `${p.name} (${(p.techStack || []).join(", ")}): ${p.pitch60s}`)
      .join("\n");

    const prompt = `
      You are an elite last-minute Pre-Interview War-Room Strategist.
      Candidate: ${userName}, Role: ${targetRole}, Company: ${companyName}, Time Before Interview: ${validMinutes} minutes.
      JD Keywords detected: ${jdKeywords.join(", ") || "Full Stack"}
      Candidate Projects:\n${projectSummary || "MERN / Full-Stack Projects"}
      Job Description:\n${jobDescription.slice(0, 4500)}

      Return ONLY valid JSON with these exact keys (concise, high-signal for rapid ${validMinutes}-min revision):
      {
        "openingHook": {
          "script30s": "Tailored 30-second Tell Me About Yourself script for ${companyName}",
          "cueBullets": ["Cue 1", "Cue 2", "Cue 3", "Cue 4"]
        },
        "trapQuestions": [
          {
            "question": "Top likely trap technical/behavioral question from this JD",
            "crispAnswer": "2-3 sentence exact technical answer",
            "avoidMistake": "1 common fresher mistake to avoid",
            "marathiHint": "1 short Marathi memory cue in Devanagari"
          }
        ],
        "projectDefense": [
          {
            "projectName": "Project Name",
            "pitch": "Crisp 2-sentence defense tailored to this JD",
            "toughCrossQuestion": "1 hard architecture/edge-case question interviewer may ask",
            "suggestedAnswer": "Exact concise senior-style answer"
          }
        ],
        "questionsToAskHr": ["Smart question 1", "Smart question 2", "Smart question 3"]
      }
      Provide exactly 5 trapQuestions. Do NOT wrap in markdown code fences.
    `;

    for (const modelName of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const cleanJson = result.response.text().replace(/```json/gi, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(cleanJson);

        if (parsed.openingHook?.script30s) openingHook = parsed.openingHook;
        if (Array.isArray(parsed.trapQuestions) && parsed.trapQuestions.length > 0) {
          const validTraps = parsed.trapQuestions
            .map((t) => ({
              question: String(t?.question || "").trim(),
              crispAnswer: String(t?.crispAnswer || "").trim(),
              avoidMistake: String(t?.avoidMistake || "").trim(),
              marathiHint: String(t?.marathiHint || "").trim()
            }))
            .filter((t) => t.question && t.crispAnswer)
            .slice(0, 5);
          if (validTraps.length > 0) trapQuestions = validTraps;
        }
        if (Array.isArray(parsed.projectDefense) && parsed.projectDefense.length > 0) {
          const validDefense = parsed.projectDefense
            .map((p) => ({
              projectName: String(p?.projectName || "").trim(),
              pitch: String(p?.pitch || "").trim(),
              toughCrossQuestion: String(p?.toughCrossQuestion || "").trim(),
              suggestedAnswer: String(p?.suggestedAnswer || "").trim()
            }))
            .filter((p) => p.projectName && p.pitch)
            .slice(0, 3);
          if (validDefense.length > 0) projectDefense = validDefense;
        }
        if (Array.isArray(parsed.questionsToAskHr) && parsed.questionsToAskHr.length > 0) {
          questionsToAskHr = parsed.questionsToAskHr.slice(0, 4);
        }
        break;
      } catch (err) {
        console.warn(`[WarRoom AI] Model ${modelName} fallback:`, err?.message || err);
      }
    }
  }

  const checklist = [
    { label: "Review 30-sec Opening Hook aloud once", done: false },
    { label: "Check mic, camera, quiet lighting & Resume PDF tab", done: false },
    { label: "Skim Weak-Spot answers & Project Cross-Questions", done: false },
    { label: "Pick 2 smart questions to ask the interviewer at the end", done: false }
  ];

  return {
    companyName: companyName.trim(),
    targetRole: targetRole.trim() || "Software Developer",
    minutesAvailable: validMinutes,
    jobDescription: jobDescription.trim(),
    matchedKeywords: jdKeywords,
    openingHook,
    weakQuestions,
    trapQuestions,
    projectDefense,
    relatedDocs,
    questionsToAskHr,
    checklist
  };
};
