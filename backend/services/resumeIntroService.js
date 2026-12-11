import { GoogleGenerativeAI } from "@google/generative-ai";
import { extractTextFromFile, extractKeywordsHeuristic } from "./interviewService.js";

export { extractTextFromFile };

const GEMINI_MODELS = [
  "gemini-flash-latest",
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.8-flash",
  "gemini-3.5-flash",
  "gemini-1.5-flash",
  "gemini-2.0-flash"
];

const KNOWN_TECH_SKILLS = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express.js", "MongoDB", "Mongoose",
  "SQL", "MySQL", "PostgreSQL", "HTML", "CSS", "Tailwind CSS", "Redux", "REST API", "GraphQL",
  "Python", "Java", "Kotlin", "Android", "Git", "GitHub", "Docker", "AWS", "Redis",
  "Socket.IO", "JWT", "Firebase", "Playwright", "Selenium", "Jest", "C++", "DSA"
];

/**
 * Shared helper to call Gemini models and parse JSON safely
 */
export const generateJsonWithGemini = async (prompt) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const genAI = new GoogleGenerativeAI(apiKey);
  for (const modelName of GEMINI_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 8192
        }
      });

      const result = await model.generateContent(prompt);
      const text = result?.response?.text();
      if (!text) continue;

      const cleanJson = text
        .replace(/```(?:json)?/gi, "")
        .replace(/```/g, "")
        .trim();

      const parsed = JSON.parse(cleanJson);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    } catch (err) {
      console.warn(`[Resume Intro AI] Model ${modelName} attempt error:`, err.message);
    }
  }
  return null;
};

/**
 * Extract structured profile fields heuristically from raw resume text
 */
export const extractResumeProfileHeuristic = (rawText, fallbackName = "Manoj", targetRole = "Full Stack Developer") => {
  const cleanText = (rawText || "").replace(/\r\n/g, "\n");
  const lines = cleanText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // Extract candidate name (usually first short non-email/non-phone line)
  let name = fallbackName || "Candidate";
  for (const line of lines.slice(0, 6)) {
    const cleaned = line.replace(/[|•]/g, " ").trim();
    if (
      cleaned.length >= 3 &&
      cleaned.length <= 45 &&
      !/resume|curriculum|vitae|@|http|\d{5}/i.test(cleaned) &&
      /^[a-zA-Z\s.]+$/.test(cleaned)
    ) {
      name = cleaned;
      break;
    }
  }

  // Extract education line
  const eduLine =
    lines.find((l) =>
      /\b(b\.?tech|b\.?e|m\.?tech|mca|bca|b\.?sc|bachelor|master|computer science|engineering|diploma)\b/i.test(l)
    ) || "Bachelor's degree in Computer Science";

  // Extract location
  const locMatch = cleanText.match(/\b(Pune|Mumbai|Bengaluru|Bangalore|Hyderabad|Delhi|Kolhapur|Sangli|Satara|Maharashtra|India)\b/i);
  const location = locMatch ? locMatch[0] : "";

  // Extract experience summary
  const expMatch = cleanText.match(/(\d+\+?\s*(?:years?|yrs?|months?)\s*(?:of\s*)?(?:experience|internship)?)/i);
  const expLine =
    lines.find((l) => /\b(software developer|intern|engineer|full stack|frontend|backend)\b/i.test(l) && l.length < 120) ||
    "";
  const experienceSummary = expMatch
    ? `${expMatch[1]} of hands-on development experience${expLine ? ` (${expLine})` : ""}`
    : expLine || `Hands-on project and development experience as a ${targetRole}`;

  // Extract matching tech skills
  const skills = KNOWN_TECH_SKILLS.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|[^a-zA-Z0-9])${escaped}(?:$|[^a-zA-Z0-9])`, "i").test(cleanText);
  }).slice(0, 12);

  if (skills.length === 0) {
    skills.push("JavaScript", "React", "Node.js", "REST APIs", "Git");
  }

  // Extract project titles near Projects section or lines mentioning app/platform/system
  const projects = [];
  const projectHeadingIdx = lines.findIndex((l) => /^projects?$/i.test(l.replace(/[:\-*#]/g, "").trim()));
  if (projectHeadingIdx !== -1) {
    for (let i = projectHeadingIdx + 1; i < Math.min(lines.length, projectHeadingIdx + 18); i++) {
      const candidate = lines[i].replace(/^[•\-*#\d.)\s]+/, "").trim();
      if (/^(education|skills|certifications|achievements|experience|hobbies)$/i.test(candidate)) break;
      if (candidate.length >= 4 && candidate.length <= 140 && !candidate.includes("@")) {
        if (
          /^[A-Z]/.test(candidate) &&
          (candidate.split(/\s+/).length <= 8 || /\s+[-–|]\s+|:\s+|\|/.test(candidate))
        ) {
          const titlePart = candidate.split(/\s+[-–|]\s+|:\s+|\|/)[0].trim();
          if (titlePart.length >= 3 && titlePart.length <= 65 && !projects.includes(titlePart)) {
            projects.push(titlePart);
          }
        }
      }
      if (projects.length >= 4) break;
    }
  }

  if (projects.length === 0) {
    projects.push("Full-Stack Web Application");
  }

  return {
    name,
    location,
    education: eduLine.slice(0, 120),
    experienceSummary: experienceSummary.slice(0, 180),
    skills,
    projects
  };
};

/**
 * Deterministic Offline Fallback Generator (used when Gemini API is unavailable)
 */
const buildHeuristicCareerPack = (rawText, { targetRole = "Full Stack Developer", experienceLevel = "junior", userName = "Manoj" }) => {
  const profile = extractResumeProfileHeuristic(rawText, userName, targetRole);
  const firstName = profile.name.split(" ")[0] || "Candidate";
  const topSkills = profile.skills.slice(0, 5).join(", ");
  const mainProject = profile.projects[0] || "a full-stack web application";
  const secondProject = profile.projects[1] || "";

  const expPhrase =
    experienceLevel === "fresher"
      ? `I am a recent graduate with strong hands-on practice in ${topSkills}.`
      : `I have ${profile.experienceSummary}, working mostly with ${topSkills}.`;

  const short30s = `Good morning! My name is ${profile.name}${profile.location ? `, and I am from ${profile.location}` : ""}. I completed ${profile.education}. ${expPhrase} Recently, I built ${mainProject} using ${profile.skills.slice(0, 3).join(", ")}. I am looking for a ${targetRole} role where I can build useful software and keep learning.`;

  const standard60s = `Good morning, and thank you for giving me this opportunity. My name is ${profile.name}${profile.location ? `, and I am from ${profile.location}` : ""}. I completed ${profile.education}.\n\n${expPhrase} In my work, I focus on writing clean code, building responsive user interfaces, and creating reliable backend APIs.\n\nOne of my key projects is ${mainProject}${secondProject ? `, along with ${secondProject}` : ""}. While building it, I handled user authentication, database design, and smooth frontend-backend integration using ${profile.skills.slice(0, 4).join(", ")}.\n\nMy strengths are quick learning, problem-solving, and staying consistent. Now I am excited to join your team as a ${targetRole} and contribute to real-world products.`;

  const detailed2m = `Hello! My name is ${profile.name}${profile.location ? `, based in ${profile.location}` : ""}. I have completed ${profile.education}, which gave me a strong base in programming and software development.\n\n${expPhrase} Over time, I have gained practical experience with technologies like ${profile.skills.slice(0, 7).join(", ")}.\n\nTalking about my practical work, I built ${mainProject}. In this project, I designed the database structure, built REST APIs with proper error handling and authentication, and connected everything to a clean, responsive user interface.${secondProject ? ` I also worked on ${secondProject}, where I focused on performance and clean user experience.` : ""}\n\nWhenever I face a bug, I check logs step-by-step, test edge cases, and fix the root cause calmly. My goal is to grow as a dependable ${targetRole} and add value to your engineering team from day one. Thank you!`;

  const projectPitches = profile.projects.map((proj) => ({
    name: proj,
    techStack: profile.skills.slice(0, 4),
    pitch60s: `${proj} is a practical application I built using ${profile.skills.slice(0, 4).join(", ")}. My main goal was to solve real user needs with a clean UI and fast APIs. I handled both the frontend components and backend logic, added proper validation and security, and tested the whole flow end-to-end. Through this project, I improved my debugging skills and learned how production features work together.`,
    marathiSummary: `${proj} हा प्रोजेक्ट मी ${profile.skills.slice(0, 3).join(", ")} वापरून बनवला आहे, ज्यात मी फ्रंटएंड, बॅकएंड APIs आणि डेटाबेस पूर्णपणे हाताळला.`
  }));

  const crossQuestions = [
    {
      question: `Walk me through ${mainProject} and what was your exact contribution?`,
      answer: `In ${mainProject}, I worked on building the core UI screens, connecting them to REST APIs, managing application state, and handling database CRUD operations with validation and error handling.`,
      marathiExplanation: `${mainProject} प्रोजेक्टमध्ये तुमचा नेमका सहभाग (UI, API, Database) स्पष्ट आणि सोप्या शब्दांत सांगा.`,
      keywords: [...profile.skills.slice(0, 3), "REST API", "validation"],
      difficulty: "medium",
      category: "Project Deep Dive"
    },
    {
      question: `Why did you choose ${profile.skills[0] || "this tech stack"} for your projects?`,
      answer: `I chose ${profile.skills.slice(0, 3).join(" and ")} because they are fast to develop with, have strong community support, allow reusable code, and scale well for modern web applications.`,
      marathiExplanation: `तुम्ही वापरलेल्या टेक्नॉलॉजीची निवड का केली याचे प्रॅक्टिकल कारण (वेग, रियुजेबल कोड, कम्युनिटी) सांगा.`,
      keywords: [profile.skills[0] || "JavaScript", "scalable", "reusable"],
      difficulty: "easy",
      category: "Architecture"
    },
    {
      question: "What was the toughest bug you faced in your project, and how did you fix it?",
      answer: `While integrating the frontend and backend in ${mainProject}, I faced an issue with API error handling and state updates. I checked browser network tabs and server logs, reproduced the bug step-by-step, added proper validation and try/catch handling, and verified the fix.`,
      marathiExplanation: `तुम्ही सोडवलेला एखादा खरा बग (Network tab, Server logs, Root cause) उदाहरण देऊन सांगा.`,
      keywords: ["network", "logs", "root cause", "validation"],
      difficulty: "medium",
      category: "Debugging"
    },
    {
      question: "How do you make sure your APIs and user data stay secure?",
      answer: "I validate all incoming inputs, hash passwords using bcrypt, protect private routes with JWT tokens and auth middleware, store secrets in environment variables, and avoid sending sensitive fields in responses.",
      marathiExplanation: `Input validation, password hashing (bcrypt), JWT auth आणि .env सुरक्षेबद्दल सांगा.`,
      keywords: ["validation", "bcrypt", "JWT", "environment variables"],
      difficulty: "medium",
      category: "Security"
    }
  ];

  const hrQuestions = [
    {
      question: "Why should we hire you?",
      answer: `I have hands-on experience building real projects with ${profile.skills.slice(0, 4).join(", ")}. I learn quickly, write clean code, and take full ownership of my tasks so I can start contributing to your team early.`,
      marathiExplanation: `तुमचे प्रॅक्टिकल ज्ञान, लवकर शिकण्याची वृत्ती आणि जबाबदारी घेण्याची क्षमता थोडक्यात मांडा.`,
      keywords: ["hands-on", "quick learner", "ownership", "contribute"],
      difficulty: "easy",
      category: "HR"
    },
    {
      question: "What are your strengths and one area you are improving?",
      answer: "My main strengths are consistency, debugging patience, and practical problem-solving. One area I am actively improving is speaking English even more fluently during technical discussions by practicing daily.",
      marathiExplanation: `तुमची ताकद (सातत्य, प्रॉब्लेम सॉल्व्हिंग) आणि तुम्ही सुधारत असलेली एक गोष्ट प्रामाणिकपणे सांगा.`,
      keywords: ["consistency", "problem-solving", "improving", "practice"],
      difficulty: "easy",
      category: "HR"
    },
    {
      question: "Where do you see yourself in the next 2 years?",
      answer: `In the next two years, I want to grow into a strong ${targetRole} who can independently design full features, mentor juniors, and build reliable applications for users.`,
      marathiExplanation: `पुढच्या २ वर्षांत तुमची तांत्रिक प्रगती आणि कंपनीला होणारा फायदा याबद्दल सकारात्मक उत्तर द्या.`,
      keywords: [targetRole, "ownership", "reliable", "growth"],
      difficulty: "easy",
      category: "HR"
    }
  ];

  const hasLinks = /github|linkedin|vercel|netlify|http/i.test(rawText);
  const hasNumbers = /\d+%|\d+\+|\d+\s*(?:users|ms|days|projects)/i.test(rawText);
  const atsScore = Math.min(92, 62 + (profile.skills.length >= 5 ? 10 : 5) + (hasLinks ? 10 : 0) + (hasNumbers ? 8 : 0));

  return {
    extractedProfile: profile,
    scripts: {
      short30s,
      standard60s,
      detailed2m,
      marathiSummary: `या Self-Intro मध्ये तुम्ही स्वतःचे नाव (${firstName}), शिक्षण, तुमचा अनुभव (${topSkills}), आणि ${mainProject} प्रोजेक्ट सोप्या व स्पष्ट इंग्लिशमध्ये समजावून सांगितले आहे.`,
      deliveryTips: [
        "बोलताना घाई करू नका; प्रत्येक वाक्यानंतर १ सेकंदाचा छोटा पॉझ घ्या.",
        "प्रोजेक्टचे नाव सांगताना तुमचा नेमका रोल ('I built...', 'I handled...') आत्मविश्वासाने सांगा.",
        "कठीण शब्द पाठ करू नका; वरचे ५ Cue Cards पाहून स्वतःच्या नैसर्गिक शैलीत बोला."
      ],
      cuePoints: [
        { step: "1. Greeting", cue: `${profile.name}${profile.location ? ` • ${profile.location}` : ""}` },
        { step: "2. Education", cue: profile.education },
        { step: "3. Core Skills", cue: topSkills },
        { step: "4. Key Project", cue: mainProject },
        { step: "5. Goal", cue: `Join as ${targetRole} & build reliable apps` }
      ]
    },
    projectPitches,
    crossQuestions,
    hrQuestions,
    atsAudit: {
      score: atsScore,
      strengths: [
        `Clear technical skill keywords detected (${profile.skills.slice(0, 5).join(", ")}).`,
        profile.projects.length > 0 ? "Includes practical project work to show hands-on experience." : "Shows foundational learning focus.",
        hasLinks ? "Includes portfolio/GitHub/profile links for quick recruiter verification." : "Readable single-column text structure detected."
      ],
      improvements: [
        !hasNumbers
          ? "Add measurable impact numbers (e.g., 'Reduced API load time by 30%' or 'Built 15+ REST endpoints')."
          : "Keep leading project bullets with clear action verbs like Built, Designed, Optimized.",
        !hasLinks
          ? "Add clickable GitHub, LinkedIn, and Live Demo links at the top of your resume."
          : "Verify that every project live demo link opens cleanly without sleeping servers.",
        "Keep project descriptions to 2–3 crisp bullet points showing What you built + Tech used + Result.",
        "Tailor your top summary line specifically to the target job title.",
        "Double-check spelling, consistent date formatting, and keep the resume to 1–2 pages."
      ]
    },
    outreach: {
      headline: `${targetRole} | ${profile.skills.slice(0, 5).join(" • ")} | Building Scalable Web Apps`,
      linkedinAbout: `Hi, I am ${profile.name}, a passionate ${targetRole} focused on building clean, user-friendly, and reliable web applications using ${topSkills}. I enjoy turning ideas into working products like ${mainProject} and continuously improving my problem-solving and system design skills. Open to Software Developer opportunities!`,
      coldEmail: `Subject: Application for ${targetRole} – ${profile.name}\n\nHi [Hiring Manager Name],\n\nI hope you are doing well. I am ${profile.name}, a ${targetRole} with hands-on experience in ${topSkills}. I recently built ${mainProject} and worked on end-to-end frontend and backend features.\n\nI noticed your team is looking for a ${targetRole}, and I would love the chance to contribute. I have attached my resume for your review.\n\nThank you for your time!\nBest regards,\n${profile.name}`,
      referralDm: `Hi [Name], hope you're doing well! I noticed an opening for ${targetRole} at [Company]. I have hands-on experience in ${profile.skills.slice(0, 4).join(", ")} and built ${mainProject}. Could you please refer me if my profile looks like a good fit? Happy to share my resume. Thanks!`
    }
  };
};

/**
 * Generate the full Resume Career & Self-Intro Package using Gemini AI with heuristic fallback
 */
export const generateResumeCareerPack = async ({
  rawText,
  targetRole = "Full Stack Developer",
  experienceLevel = "junior",
  userName = "Manoj"
}) => {
  const truncatedResume = (rawText || "").slice(0, 18000);

  const prompt = `
You are an expert interview coach helping a developer prepare for technical & HR interviews.
Analyze the candidate's resume below and generate a complete career & self-introduction kit.

TARGET ROLE: ${targetRole}
EXPERIENCE LEVEL: ${experienceLevel}

CRITICAL LANGUAGE RULES FOR SELF-INTRODUCTION & ALL ANSWERS:
1. Write in SIMPLE, EASY, EVERYDAY SPOKEN ENGLISH that is comfortable to speak out loud.
2. NEVER use heavy, overly complex, or bookish words (avoid "spearheaded", "synergized", "orchestrated", "leveraged", "paradigm"). Instead use clear professional words like "built", "worked on", "handled", "created", "improved", "solved".
3. Keep sentences relatively short, natural, and confident.
4. Base EVERYTHING strictly on facts from the resume (real name, real degree, real skills, real projects). Do NOT invent fake companies or projects.
5. Also provide concise Marathi summaries/explanations where requested so the candidate understands everything deeply.

RETURN ONLY VALID JSON (no markdown code fences, no extra text outside JSON):
{
  "extractedProfile": {
    "name": "Candidate Full Name",
    "location": "City/State if mentioned",
    "education": "Degree & College summary",
    "experienceSummary": "1 short sentence summarizing experience/internship",
    "skills": ["Skill1", "Skill2"],
    "projects": ["Project 1 Name", "Project 2 Name"]
  },
  "scripts": {
    "short30s": "4-5 easy sentences (~75 words) quick phone-call self intro",
    "standard60s": "Well-structured 60-90 second (~140-170 words) Tell Me About Yourself script in easy professional English with paragraph breaks",
    "detailed2m": "Detailed 2-minute (~230-270 words) interview intro covering background, skills, projects, and work style in easy English",
    "marathiSummary": "2-3 sentences in Marathi explaining what this intro highlights",
    "deliveryTips": ["Practical speaking tip 1 in Marathi or simple English", "Tip 2", "Tip 3"],
    "cuePoints": [
      { "step": "1. Greeting", "cue": "Name & Location" },
      { "step": "2. Education", "cue": "Degree highlight" },
      { "step": "3. Experience/Skills", "cue": "Main stack" },
      { "step": "4. Key Project", "cue": "Main project & impact" },
      { "step": "5. Career Goal", "cue": "Target role contribution" }
    ]
  },
  "projectPitches": [
    {
      "name": "Project Name from resume",
      "techStack": ["Tech1", "Tech2"],
      "pitch60s": "Easy 60-second STAR explanation (What it does, Tech used, Your exact role, Problem solved)",
      "marathiSummary": "1-2 line Marathi summary"
    }
  ],
  "crossQuestions": [
    {
      "question": "Specific cross-question based on candidate's resume project or skill",
      "answer": "Clear, simple spoken English answer",
      "marathiExplanation": "Simple Marathi explanation",
      "keywords": ["kw1", "kw2", "kw3"],
      "difficulty": "medium",
      "category": "Resume Project"
    }
  ],
  "hrQuestions": [
    {
      "question": "Why should we hire you?",
      "answer": "Tailored answer in simple professional English based on resume",
      "marathiExplanation": "Simple Marathi explanation",
      "keywords": ["kw1", "kw2", "kw3"],
      "difficulty": "easy",
      "category": "HR"
    }
  ],
  "atsAudit": {
    "score": 80,
    "strengths": ["Strength 1", "Strength 2", "Strength 3"],
    "improvements": ["Actionable improvement 1", "Improvement 2", "Improvement 3", "Improvement 4", "Improvement 5"]
  },
  "outreach": {
    "headline": "LinkedIn/Naukri headline (< 120 chars)",
    "linkedinAbout": "Simple professional About summary paragraph",
    "coldEmail": "Short, polite cold email with Subject line",
    "referralDm": "Short LinkedIn referral message (< 400 chars)"
  }
}

Include 5-6 crossQuestions and 3-4 hrQuestions.

RESUME CONTENT:
${truncatedResume}
`;

  const aiResult = await generateJsonWithGemini(prompt);
  if (aiResult?.scripts?.standard60s) {
    // Normalize optional fields safely against heuristic defaults
    const fallback = buildHeuristicCareerPack(rawText, { targetRole, experienceLevel, userName });
    return {
      extractedProfile: { ...fallback.extractedProfile, ...(aiResult.extractedProfile || {}) },
      scripts: { ...fallback.scripts, ...(aiResult.scripts || {}) },
      projectPitches: (() => {
        const cleaned = Array.isArray(aiResult.projectPitches)
          ? aiResult.projectPitches
              .map((p) => ({
                name: String(p?.name || "").trim(),
                techStack: Array.isArray(p?.techStack) ? p.techStack.map((t) => String(t).trim()).filter(Boolean) : [],
                pitch60s: String(p?.pitch60s || "").trim(),
                marathiSummary: String(p?.marathiSummary || "").trim()
              }))
              .filter((p) => p.name && p.pitch60s)
          : [];
        return cleaned.length > 0 ? cleaned : fallback.projectPitches;
      })(),
      crossQuestions: (() => {
        const cleaned = Array.isArray(aiResult.crossQuestions)
          ? aiResult.crossQuestions
              .map((q) => ({
                question: String(q?.question || "").trim(),
                answer: String(q?.answer || "").trim(),
                marathiExplanation: String(q?.marathiExplanation || "").trim(),
                keywords: Array.isArray(q?.keywords) && q.keywords.length > 0 ? q.keywords : extractKeywordsHeuristic(q?.answer || "", 4),
                difficulty: ["easy", "medium", "hard"].includes(q?.difficulty) ? q.difficulty : "medium"
              }))
              .filter((q) => q.question && q.answer)
          : [];
        return cleaned.length > 0 ? cleaned : fallback.crossQuestions;
      })(),
      hrQuestions: (() => {
        const cleaned = Array.isArray(aiResult.hrQuestions)
          ? aiResult.hrQuestions
              .map((q) => ({
                question: String(q?.question || "").trim(),
                answer: String(q?.answer || "").trim(),
                marathiExplanation: String(q?.marathiExplanation || "").trim(),
                keywords: Array.isArray(q?.keywords) && q.keywords.length > 0 ? q.keywords : extractKeywordsHeuristic(q?.answer || "", 4),
                difficulty: ["easy", "medium", "hard"].includes(q?.difficulty) ? q.difficulty : "easy"
              }))
              .filter((q) => q.question && q.answer)
          : [];
        return cleaned.length > 0 ? cleaned : fallback.hrQuestions;
      })(),
      atsAudit: aiResult.atsAudit?.improvements?.length ? aiResult.atsAudit : fallback.atsAudit,
      outreach: aiResult.outreach?.coldEmail ? { ...fallback.outreach, ...aiResult.outreach } : fallback.outreach
    };
  }

  console.log("[Resume Intro Service] Using deterministic heuristic career pack generator.");
  return buildHeuristicCareerPack(rawText, { targetRole, experienceLevel, userName });
};

/**
 * Match a saved Resume against a Job Description (JD) and build a tailored Self-Intro
 */
export const matchResumeWithJobDescription = async ({
  rawResumeText,
  extractedProfile,
  jobTitle = "Target Role",
  jobDescription
}) => {
  const prompt = `
Compare this candidate resume with the Job Description (JD) and return ONLY valid JSON:
{
  "jobTitle": "${jobTitle}",
  "matchScore": 78,
  "matchedSkills": ["Skill1", "Skill2"],
  "missingSkills": ["MissingSkill1", "MissingSkill2"],
  "tailoredIntro": "A 60-90 second Self-Introduction tailored specifically for this JD in VERY SIMPLE, EASY, EVERYDAY PROFESSIONAL ENGLISH.",
  "quickTips": ["Tip 1", "Tip 2", "Tip 3"]
}

CANDIDATE PROFILE:
${JSON.stringify(extractedProfile || {})}

RESUME TEXT:
${(rawResumeText || "").slice(0, 10000)}

JOB DESCRIPTION:
${(jobDescription || "").slice(0, 6000)}
`;

  const aiMatch = await generateJsonWithGemini(prompt);
  if (aiMatch && typeof aiMatch.matchScore === "number" && aiMatch.tailoredIntro) {
    return {
      jobTitle: aiMatch.jobTitle || jobTitle,
      jobDescription,
      matchScore: Math.max(0, Math.min(100, Math.round(aiMatch.matchScore))),
      matchedSkills: Array.isArray(aiMatch.matchedSkills) ? aiMatch.matchedSkills : [],
      missingSkills: Array.isArray(aiMatch.missingSkills) ? aiMatch.missingSkills : [],
      tailoredIntro: aiMatch.tailoredIntro,
      quickTips: Array.isArray(aiMatch.quickTips) ? aiMatch.quickTips : []
    };
  }

  // Heuristic JD Matcher Fallback
  const jdLower = (jobDescription || "").toLowerCase();
  const jdSkills = KNOWN_TECH_SKILLS.filter((skill) => jdLower.includes(skill.toLowerCase()));
  const resumeSkillsLower = new Set((extractedProfile?.skills || []).map((s) => s.toLowerCase()));
  const rawLower = (rawResumeText || "").toLowerCase();

  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of jdSkills) {
    if (resumeSkillsLower.has(skill.toLowerCase()) || rawLower.includes(skill.toLowerCase())) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const ratio = jdSkills.length > 0 ? matchedSkills.length / jdSkills.length : 0.72;
  const matchScore = Math.max(35, Math.min(96, Math.round(ratio * 100)));
  const candidateName = extractedProfile?.name || "Candidate";
  const mainProj = extractedProfile?.projects?.[0] || "my recent web project";
  const highlightSkills = (matchedSkills.length > 0 ? matchedSkills : extractedProfile?.skills || ["JavaScript", "React", "Node.js"]).slice(0, 4).join(", ");

  const tailoredIntro = `Good morning! My name is ${candidateName}. I am excited to apply for the ${jobTitle} position. I have hands-on experience in ${highlightSkills}, which closely matches what your team needs. Recently, I worked on ${mainProj}, where I handled clean UI development, API integration, and debugging. I am a fast learner, and even for tools I have not used yet${missingSkills.length > 0 ? ` like ${missingSkills.slice(0, 2).join(" and ")}` : ""}, I pick up new concepts quickly and deliver reliable work. Thank you!`;

  return {
    jobTitle,
    jobDescription,
    matchScore,
    matchedSkills,
    missingSkills,
    tailoredIntro,
    quickTips: [
      matchedSkills.length > 0
        ? `Highlight ${matchedSkills.slice(0, 3).join(", ")} clearly at the top of your resume.`
        : "Include key technical terms from the Job Description in your skills list.",
      missingSkills.length > 0
        ? `Review basics of ${missingSkills.slice(0, 3).join(", ")} before the interview so you can answer confidently.`
        : "Your skills match the core requirements well — focus on explaining project trade-offs.",
      "Keep your tailored self-intro under 90 seconds and speak at a calm, steady pace."
    ]
  };
};
