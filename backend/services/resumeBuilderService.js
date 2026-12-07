import { generateJsonWithGemini, extractTextFromFile } from "./resumeIntroService.js";
import { extractKeywordsHeuristic } from "./interviewService.js";

export { extractTextFromFile };

const normalizeBulletArray = (bullets = []) =>
  (Array.isArray(bullets) ? bullets : [])
    .map((b) => {
      if (typeof b === "string") return { text: b.trim(), visible: true };
      if (b && b.text) return { text: String(b.text).trim(), visible: b.visible !== false };
      return null;
    })
    .filter((b) => b && b.text);

/**
 * Build an instant, ready-to-edit 1-page starter resume pre-filled from ApplyProfile Vault & SelfIntro
 */
export const buildStarterResumeFromContext = ({ user = {}, applyProfile = null, selfIntro = null }) => {
  const v = applyProfile?.vault || {};
  const ext = selfIntro?.extractedProfile || {};

  const fullName = v.fullName || ext.name || user.name || "Your Full Name";
  const email = v.email || user.email || "";
  const phone = v.phone || "";
  const location = v.location || ext.location || "Pune, India";
  const targetRole = selfIntro?.targetRole || "Full Stack MERN Developer";

  const rawSkillTokens = [
    ...String(v.skillsSummary || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    ...(Array.isArray(ext.skills) ? ext.skills : [])
  ];
  const uniqueSkills = [...new Set(rawSkillTokens)];

  const frontendSet = ["React", "React.js", "Next.js", "JavaScript", "TypeScript", "HTML", "HTML5", "CSS", "CSS3", "Tailwind CSS", "Redux"];
  const backendSet = ["Node.js", "Express", "Express.js", "REST API", "JWT", "Socket.IO", "GraphQL", "Python", "Java"];
  const dbSet = ["MongoDB", "Mongoose", "SQL", "MySQL", "PostgreSQL", "Redis", "Firebase"];

  const bucket = (candidates, defaults) => {
    const matched = uniqueSkills.filter((s) =>
      candidates.some((c) => c.toLowerCase() === s.toLowerCase())
    );
    return matched.length > 0 ? matched : defaults;
  };

  const tools = uniqueSkills.filter(
    (s) =>
      ![...frontendSet, ...backendSet, ...dbSet].some(
        (known) => known.toLowerCase() === s.toLowerCase()
      )
  );

  const skillGroups = [
    { category: "Frontend", skills: bucket(frontendSet, ["React.js", "JavaScript (ES6+)", "Tailwind CSS", "HTML5", "CSS3"]), visible: true },
    { category: "Backend", skills: bucket(backendSet, ["Node.js", "Express.js", "REST APIs", "JWT Auth"]), visible: true },
    { category: "Databases", skills: bucket(dbSet, ["MongoDB", "Mongoose", "SQL"]), visible: true },
    { category: "Tools & Deployment", skills: tools.length > 0 ? tools : ["Git", "GitHub", "Postman", "Docker", "Vercel"], visible: true }
  ];

  const experienceSummary = v.experienceSummary || ext.experienceSummary || "Full Stack MERN Developer";
  const durMatch = String(experienceSummary).match(/\b(\d+\s*(?:months?|mos?|years?|yrs?)|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*\d{4}\s*[-–to]+\s*(?:present|now|[a-z]+\s*\d{4}))\b/i);
  const shortDuration = durMatch
    ? durMatch[1].replace(/\b\w/g, (c) => c.toUpperCase())
    : String(experienceSummary).length <= 26
    ? experienceSummary
    : "2025 – Present";
  const projects = [];
  if (Array.isArray(selfIntro?.projectPitches) && selfIntro.projectPitches.length > 0) {
    for (const p of selfIntro.projectPitches.slice(0, 3)) {
      projects.push({
        name: p.name || "Featured Project",
        techStack: Array.isArray(p.techStack) ? p.techStack.join(", ") : "React, Node.js, MongoDB",
        linkUrl: v.githubUrl || "",
        bullets: [
          {
            text: p.pitch60s || "Built a full-stack web application with clean REST APIs and responsive UI.",
            visible: true
          }
        ],
        visible: true
      });
    }
  } else {
    projects.push({
      name: v.projectHighlight || "StudyFlow — Full-Stack Study & Interview Platform",
      techStack: "React.js, Node.js, Express.js, MongoDB, Tailwind CSS",
      linkUrl: v.githubUrl || "",
      bullets: [
        { text: "Built a full-stack MERN workspace with JWT authentication, PDF study tracking, and AI interview tools.", visible: true },
        { text: "Designed RESTful backend endpoints in Express and optimized Mongoose queries for fast response times.", visible: true }
      ],
      visible: true
    });
  }

  return {
    title: "Master Resume",
    targetRole,
    isMaster: true,
    templateStyle: "classic",
    density: "balanced",
    basics: {
      fullName,
      headline: targetRole,
      email,
      phone,
      location,
      linkedinUrl: v.linkedinUrl || "",
      githubUrl: v.githubUrl || "",
      portfolioUrl: v.portfolioUrl || ""
    },
    summary: `Detail-oriented ${targetRole} with hands-on production experience building scalable web applications using React.js, Node.js, Express.js, and MongoDB. Focused on clean code, responsive UI, and reliable REST APIs.`,
    showSummary: true,
    skillGroups,
    experience: [
      {
        role: targetRole,
        company: "Software Engineering Experience",
        location,
        duration: shortDuration,
        bullets: [
          { text: "Developed responsive frontend modules in React.js integrated with Express.js & MongoDB REST APIs.", visible: true },
          { text: "Implemented JWT authentication, role-based validation, and clean error handling across backend endpoints.", visible: true }
        ],
        visible: true
      }
    ],
    projects,
    education: [
      {
        degree: v.degree || ext.education || "B.Tech / B.E. in Computer Science",
        institution: v.college || "University / Institute Name",
        year: v.graduationYear || "2024",
        score: "",
        visible: true
      }
    ],
    certifications: [
      { text: "Full Stack Web Development (MERN Stack)", visible: true }
    ]
  };
};

/**
 * Parse raw resume text from PDF/DOCX into structured 1-page ATS resume fields using Gemini AI
 */
export const parseResumePdfToStructured = async ({ rawText = "", user = {}, applyProfile = null }) => {
  const starter = buildStarterResumeFromContext({ user, applyProfile });
  const cleanText = String(rawText || "").trim();
  if (!cleanText) return starter;

  const prompt = `
You are an expert ATS Resume Parser.
Extract clean, accurate structured resume data from the raw resume text below. Keep bullets concise, factual, and in simple, strong professional English (never invent companies, degrees, or metrics not in the text).

RETURN ONLY VALID JSON matching this exact structure (no markdown fences):
{
  "targetRole": "Main role title",
  "basics": {
    "fullName": "Full Name",
    "headline": "Short Role Headline",
    "email": "email@...",
    "phone": "+91 ...",
    "location": "City, Country",
    "linkedinUrl": "https://...",
    "githubUrl": "https://...",
    "portfolioUrl": "https://..."
  },
  "summary": "2-sentence concise professional summary",
  "skillGroups": [
    { "category": "Frontend", "skills": ["React.js", "JavaScript"] },
    { "category": "Backend", "skills": ["Node.js", "Express.js"] },
    { "category": "Databases", "skills": ["MongoDB"] },
    { "category": "Tools", "skills": ["Git", "Docker"] }
  ],
  "experience": [
    {
      "role": "Job Title",
      "company": "Company Name",
      "location": "City",
      "duration": "Jan 2025 - Nov 2025",
      "bullets": ["Action verb achievement bullet 1", "Bullet 2"]
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "techStack": "React, Node.js, MongoDB",
      "linkUrl": "https://github.com/...",
      "bullets": ["Concise impact bullet 1", "Bullet 2"]
    }
  ],
  "education": [
    {
      "degree": "Degree Name",
      "institution": "College / University",
      "year": "2024",
      "score": "8.2 CGPA"
    }
  ],
  "certifications": ["Certification 1"]
}

RAW RESUME TEXT:
${cleanText.slice(0, 7500)}
`;

  const parsed = await generateJsonWithGemini(prompt);
  if (parsed && parsed.basics) {
    return {
      title: `Imported Resume (${parsed.targetRole || starter.targetRole})`,
      targetRole: String(parsed.targetRole || starter.targetRole).trim(),
      isMaster: false,
      templateStyle: "classic",
      density: "balanced",
      basics: {
        fullName: String(parsed.basics.fullName || starter.basics.fullName).trim(),
        headline: String(parsed.basics.headline || parsed.targetRole || starter.basics.headline).trim(),
        email: String(parsed.basics.email || starter.basics.email).trim(),
        phone: String(parsed.basics.phone || starter.basics.phone).trim(),
        location: String(parsed.basics.location || starter.basics.location).trim(),
        linkedinUrl: String(parsed.basics.linkedinUrl || starter.basics.linkedinUrl).trim(),
        githubUrl: String(parsed.basics.githubUrl || starter.basics.githubUrl).trim(),
        portfolioUrl: String(parsed.basics.portfolioUrl || starter.basics.portfolioUrl).trim()
      },
      summary: String(parsed.summary || starter.summary).trim(),
      showSummary: true,
      skillGroups: Array.isArray(parsed.skillGroups) && parsed.skillGroups.length > 0
        ? parsed.skillGroups.map((g) => ({
            category: String(g.category || "Skills").trim(),
            skills: Array.isArray(g.skills) ? g.skills.map((s) => String(s).trim()).filter(Boolean) : [],
            visible: true
          }))
        : starter.skillGroups,
      experience: Array.isArray(parsed.experience)
        ? parsed.experience.map((e) => ({
            role: String(e.role || "Developer").trim(),
            company: String(e.company || "").trim(),
            location: String(e.location || "").trim(),
            duration: String(e.duration || "").trim(),
            bullets: normalizeBulletArray(e.bullets),
            visible: true
          }))
        : starter.experience,
      projects: Array.isArray(parsed.projects)
        ? parsed.projects.map((p) => ({
            name: String(p.name || "Project").trim(),
            techStack: String(p.techStack || "").trim(),
            linkUrl: String(p.linkUrl || "").trim(),
            bullets: normalizeBulletArray(p.bullets),
            visible: true
          }))
        : starter.projects,
      education: Array.isArray(parsed.education) && parsed.education.length > 0
        ? parsed.education.map((ed) => ({
            degree: String(ed.degree || "").trim(),
            institution: String(ed.institution || "").trim(),
            year: String(ed.year || "").trim(),
            score: String(ed.score || "").trim(),
            visible: true
          }))
        : starter.education,
      certifications: Array.isArray(parsed.certifications)
        ? parsed.certifications
            .map((c) => (typeof c === "string" ? { text: c.trim(), visible: true } : { text: String(c?.text || "").trim(), visible: true }))
            .filter((c) => c.text)
        : starter.certifications
    };
  }

  return starter;
};

/**
 * Compare current ResumeDoc against a target Job Description and suggest ATS tailoring edits
 */
export const tailorResumeToJd = async ({ resumeDoc, jobTitle = "Target Role", jobDescription = "" }) => {
  const cleanJd = String(jobDescription || "").trim();
  if (!cleanJd) {
    throw new Error("Please paste a Job Description first.");
  }

  const resumeText = [
    resumeDoc.basics?.headline,
    resumeDoc.summary,
    ...(resumeDoc.skillGroups || []).flatMap((g) => g.skills || []),
    ...(resumeDoc.experience || []).flatMap((e) => [e.role, e.company, ...(e.bullets || []).map((b) => b.text)]),
    ...(resumeDoc.projects || []).flatMap((p) => [p.name, p.techStack, ...(p.bullets || []).map((b) => b.text)])
  ]
    .filter(Boolean)
    .join(" ");

  const prompt = `
You are an ATS Resume Optimizer for software engineers.
Compare the Candidate Resume against the Target Job Description ("${jobTitle}").
Keep suggestions 100% honest (only suggest emphasizing real matching experience/skills or adding genuine missing skills the candidate should highlight if they know them) and write in crisp, simple English.

RETURN ONLY VALID JSON (no markdown fences):
{
  "matchScore": 78,
  "matchedKeywords": ["React.js", "Node.js", "REST APIs"],
  "missingKeywords": ["TypeScript", "Docker"],
  "suggestedHeadline": "Full Stack MERN Developer | React & Node.js",
  "suggestedSummary": "2-sentence ATS-tailored summary aligned with this JD.",
  "suggestedBullets": [
    "Built scalable REST APIs in Node.js and Express with JWT authentication and clean validation.",
    "Implemented responsive React components with state management and API optimization."
  ],
  "quickActionTips": [
    "Move Backend skills above Frontend for this Node-focused role.",
    "Add TypeScript to your Tools/Frontend list if you have worked with it."
  ]
}

CURRENT RESUME:
${resumeText.slice(0, 4000)}

JOB DESCRIPTION:
${cleanJd.slice(0, 4000)}
`;

  const aiResult = await generateJsonWithGemini(prompt);
  if (aiResult && Array.isArray(aiResult.matchedKeywords)) {
    return {
      matchScore: Math.min(100, Math.max(0, Number(aiResult.matchScore) || 70)),
      matchedKeywords: aiResult.matchedKeywords.slice(0, 12),
      missingKeywords: (aiResult.missingKeywords || []).slice(0, 10),
      suggestedHeadline: String(aiResult.suggestedHeadline || resumeDoc.basics?.headline || "").trim(),
      suggestedSummary: String(aiResult.suggestedSummary || resumeDoc.summary || "").trim(),
      suggestedBullets: (aiResult.suggestedBullets || []).slice(0, 4),
      quickActionTips: (aiResult.quickActionTips || []).slice(0, 4)
    };
  }

  // Deterministic keyword comparison fallback
  const jdKeywords = extractKeywordsHeuristic(cleanJd);
  const resumeLower = resumeText.toLowerCase();
  const matchedKeywords = jdKeywords.filter((kw) => resumeLower.includes(kw.toLowerCase()));
  const missingKeywords = jdKeywords.filter((kw) => !resumeLower.includes(kw.toLowerCase()));
  const matchScore = jdKeywords.length > 0
    ? Math.round((matchedKeywords.length / jdKeywords.length) * 100)
    : 65;

  return {
    matchScore,
    matchedKeywords: matchedKeywords.slice(0, 10),
    missingKeywords: missingKeywords.slice(0, 8),
    suggestedHeadline: `${jobTitle} | ${(matchedKeywords.slice(0, 3).join(" • ") || "MERN Stack")}`,
    suggestedSummary: resumeDoc.summary,
    suggestedBullets: [],
    quickActionTips: missingKeywords.length > 0
      ? [`Consider highlighting or learning: ${missingKeywords.slice(0, 4).join(", ")}.`]
      : ["Your resume already covers the main technical keywords from this job description!"]
  };
};
