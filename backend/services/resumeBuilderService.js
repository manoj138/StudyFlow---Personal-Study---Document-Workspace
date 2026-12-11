import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ExternalHyperlink,
  AlignmentType,
  BorderStyle
} from "docx";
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
      education: (() => {
        const cleanedEdu = Array.isArray(parsed.education)
          ? parsed.education
              .map((ed) => ({
                degree: String(ed?.degree || "").trim(),
                institution: String(ed?.institution || "").trim(),
                year: String(ed?.year || "").trim(),
                score: String(ed?.score || "").trim(),
                visible: true
              }))
              .filter((ed) => ed.degree)
          : [];
        return cleanedEdu.length > 0 ? cleanedEdu : starter.education;
      })(),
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

const STRONG_ACTION_VERBS = [
  "built", "engineered", "designed", "developed", "architected", "implemented",
  "optimized", "reduced", "increased", "automated", "integrated", "deployed",
  "refactored", "migrated", "scaled", "created", "led", "launched", "configured",
  "secured", "streamlined", "accelerated", "resolved", "tested", "delivered"
];

const WEAK_OPENER_REGEX = /^(worked on|responsible for|helped with|helped in|assisted in|did |tasked with|made |handled |participated in)/i;
const METRIC_REGEX = /\b\d+(?:\.\d+)?\s*(?:%|ms|sec|secs|seconds|min|mins|x|k|m|mb|gb|\+|users|requests|reqs|apis|endpoints|queries|tables|pages|modules|components|clients|hours|days)\b|\b\d+%/i;

const ensureHttpsUrl = (url = "") => {
  const s = String(url || "").trim();
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
};

/**
 * Deterministic All-Platform ATS & Recruiter Shortlist Audit Engine
 */
export const auditResumeForShortlist = (resumeDoc = {}) => {
  const b = resumeDoc.basics || {};
  const visibleGroups = (resumeDoc.skillGroups || []).filter(
    (g) => g.visible !== false && Array.isArray(g.skills) && g.skills.length > 0
  );
  const allSkills = [...new Set(visibleGroups.flatMap((g) => g.skills || []).map((s) => String(s).trim()).filter(Boolean))];
  const visibleExp = (resumeDoc.experience || []).filter((e) => e.visible !== false);
  const visibleProj = (resumeDoc.projects || []).filter((p) => p.visible !== false);
  const visibleEdu = (resumeDoc.education || []).filter((ed) => ed.visible !== false);

  const bulletDiagnostics = [];
  const inspectBullets = (items, sectionType, labelField) => {
    items.forEach((item, itemIndex) => {
      (item.bullets || []).forEach((bul, bulletIndex) => {
        if (bul.visible === false || !String(bul.text || "").trim()) return;
        const text = String(bul.text).trim();
        const firstWord = text.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "") || "";
        const hasMetric = METRIC_REGEX.test(text);
        const startsWithWeakVerb = WEAK_OPENER_REGEX.test(text);
        const startsWithActionVerb = STRONG_ACTION_VERBS.includes(firstWord);
        const tooLong = text.length > 185;
        bulletDiagnostics.push({
          section: sectionType,
          itemIndex,
          bulletIndex,
          itemName: item[labelField] || (sectionType === "experience" ? "Experience" : "Project"),
          text,
          hasMetric,
          startsWithWeakVerb,
          startsWithActionVerb,
          tooLong
        });
      });
    });
  };

  inspectBullets(visibleExp, "experience", "role");
  inspectBullets(visibleProj, "projects", "name");

  const totalBullets = bulletDiagnostics.length;
  const metricBullets = bulletDiagnostics.filter((d) => d.hasMetric).length;
  const weakOpenerBullets = bulletDiagnostics.filter((d) => d.startsWithWeakVerb).length;
  const actionVerbBullets = bulletDiagnostics.filter((d) => d.startsWithActionVerb).length;
  const longBullets = bulletDiagnostics.filter((d) => d.tooLong).length;

  const summaryWords = String(resumeDoc.summary || "").trim().split(/\s+/).filter(Boolean).length;
  const hasContact = Boolean(String(b.email || "").trim() && String(b.phone || "").trim());
  const hasLinks = Boolean(String(b.githubUrl || "").trim() && String(b.linkedinUrl || "").trim());
  const hasHeadline = String(b.headline || "").trim().length >= 8;

  const checks = [];
  let score = 0;

  // 1. Contact & Links (20 pts)
  if (hasContact) {
    score += 12;
    checks.push({ id: "contact", status: "passed", label: "Email & phone present for ATS contact extraction" });
  } else {
    checks.push({ id: "contact", status: "failed", label: "Add both email & phone number in Basics so HR calls/emails don't fail" });
  }

  if (hasLinks) {
    score += 8;
    checks.push({ id: "links", status: "passed", label: "GitHub & LinkedIn links included for recruiter verification" });
  } else {
    score += b.githubUrl || b.linkedinUrl ? 4 : 0;
    checks.push({ id: "links", status: "warning", label: "Add both GitHub and LinkedIn URLs (MERN shortlists check live repos)" });
  }

  // 2. Headline & Summary (15 pts)
  if (hasHeadline) {
    score += 7;
    checks.push({ id: "headline", status: "passed", label: "Clear target role headline present" });
  } else {
    checks.push({ id: "headline", status: "warning", label: "Write a clear role headline (e.g. Full Stack MERN Developer | React & Node.js)" });
  }

  if (resumeDoc.showSummary !== false && summaryWords >= 20 && summaryWords <= 75) {
    score += 8;
    checks.push({ id: "summary", status: "passed", label: `Summary length is crisp (${summaryWords} words)` });
  } else {
    score += summaryWords >= 12 ? 4 : 0;
    checks.push({ id: "summary", status: "warning", label: `Keep Professional Summary visible and between 20–65 words (currently ${summaryWords})` });
  }

  // 3. Skills Density (15 pts)
  if (allSkills.length >= 10 && allSkills.length <= 32) {
    score += 15;
    checks.push({ id: "skills", status: "passed", label: `${allSkills.length} categorized skills (ideal ATS keyword density)` });
  } else if (allSkills.length > 32) {
    score += 10;
    checks.push({ id: "skills", status: "warning", label: `${allSkills.length} skills listed — trim below 30 to avoid keyword-stuffing flags` });
  } else {
    score += Math.round((allSkills.length / 10) * 12);
    checks.push({ id: "skills", status: "failed", label: `Only ${allSkills.length} skills listed — target 12–25 stack keywords (React, Node, MongoDB, etc.)` });
  }

  // 4. Quantified Impact Bullets (25 pts)
  const metricRatio = totalBullets > 0 ? metricBullets / totalBullets : 0;
  if (totalBullets >= 4 && metricRatio >= 0.45) {
    score += 25;
    checks.push({ id: "metrics", status: "passed", label: `${metricBullets}/${totalBullets} bullets show measurable numbers/impact` });
  } else if (metricBullets >= 1) {
    score += Math.max(8, Math.round(metricRatio * 25));
    checks.push({ id: "metrics", status: "warning", label: `Only ${metricBullets}/${totalBullets} bullets have numbers/metrics — add latency %, users, or API count to boost shortlists` });
  } else {
    checks.push({ id: "metrics", status: "failed", label: "0 bullets contain measurable numbers — add metrics (e.g. '35% faster queries', '15+ REST APIs')" });
  }

  // 5. Action Verbs & Conciseness (15 pts)
  const verbRatio = totalBullets > 0 ? actionVerbBullets / totalBullets : 0;
  if (weakOpenerBullets === 0 && verbRatio >= 0.6) {
    score += 15;
    checks.push({ id: "verbs", status: "passed", label: "Bullets start with strong engineering action verbs" });
  } else {
    score += Math.max(4, Math.round(verbRatio * 12) - weakOpenerBullets * 2);
    checks.push({
      id: "verbs",
      status: weakOpenerBullets > 0 ? "failed" : "warning",
      label: weakOpenerBullets > 0
        ? `${weakOpenerBullets} bullet(s) start with weak phrases ('Worked on / Responsible for') — rewrite with 'Built / Engineered / Optimized'`
        : "Start more bullets with strong action verbs (Built, Architected, Reduced, Automated)"
    });
  }

  // 6. Projects & Education completeness (10 pts)
  if ((visibleExp.length + visibleProj.length) >= 2 && visibleEdu.length >= 1) {
    score += 10;
    checks.push({ id: "sections", status: "passed", label: "Experience/Projects & Education sections populated" });
  } else {
    score += 5;
    checks.push({ id: "sections", status: "warning", label: "Ensure at least 2 projects/roles and 1 Education entry are visible" });
  }

  if (longBullets > 0) {
    checks.push({
      id: "length",
      status: "warning",
      label: `${longBullets} bullet(s) exceed 185 characters — tighten to 1–2 lines for fast 6-sec HR scan`
    });
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const grade = finalScore >= 82 ? "Shortlist Ready" : finalScore >= 60 ? "Good — Needs Polish" : "Needs Fixes";

  return {
    score: finalScore,
    grade,
    stats: {
      totalBullets,
      metricBullets,
      weakOpenerBullets,
      actionVerbBullets,
      longBullets,
      skillCount: allSkills.length,
      summaryWords
    },
    checks,
    weakBullets: bulletDiagnostics.filter((d) => !d.hasMetric || d.startsWithWeakVerb || d.tooLong)
  };
};

/**
 * Rewrite a weak or metric-less resume bullet into high-impact ATS phrasing
 */
export const rewriteBulletForImpact = async ({ bulletText = "", contextTitle = "MERN Project", targetRole = "Full Stack Developer" }) => {
  const cleanBullet = String(bulletText || "").trim();
  if (!cleanBullet) {
    throw new Error("Bullet text is required.");
  }

  const prompt = `
You are an expert technical resume writer helping a ${targetRole} get shortlisted on Naukri, LinkedIn, Workday, and Greenhouse.
Rewrite this resume bullet so it starts with a strong action verb, highlights the engineering work clearly, keeps it 1-2 lines (under 170 chars), and includes realistic measurable impact placeholders where needed (like [X%] or real engineering outcomes without fabricating fake company names).

CONTEXT: ${contextTitle}
ORIGINAL BULLET: "${cleanBullet}"

RETURN ONLY VALID JSON:
{
  "strongRewrite": "Engineered ... reducing response latency by [30%] via ...",
  "cleanNoPlaceholder": "Built and optimized ... using Node.js, Express, and MongoDB indexing for faster API throughput."
}
`;

  const aiResult = await generateJsonWithGemini(prompt);
  if (aiResult?.strongRewrite) {
    return {
      strongRewrite: String(aiResult.strongRewrite).trim(),
      cleanNoPlaceholder: String(aiResult.cleanNoPlaceholder || aiResult.strongRewrite).trim()
    };
  }

  // Deterministic clean rewrite fallback
  const stripped = cleanBullet
    .replace(WEAK_OPENER_REGEX, "")
    .replace(/^[\s,:-]+/, "")
    .trim();
  const capitalized = stripped.charAt(0).toLowerCase() + stripped.slice(1);
  return {
    strongRewrite: `Engineered ${capitalized.replace(/\.$/, "")}, improving performance by [25%] and ensuring reliable production flow.`,
    cleanNoPlaceholder: `Built and optimized ${capitalized.replace(/\.$/, "")} with modular architecture and clean validation.`
  };
};

/**
 * Build exact linear ATS Plain-Text view + Portal Sync Copy Kit (Naukri, LinkedIn, Workday)
 */
export const buildPlainTextAndPortalKit = (resumeDoc = {}) => {
  const b = resumeDoc.basics || {};
  const visibleGroups = (resumeDoc.skillGroups || []).filter(
    (g) => g.visible !== false && Array.isArray(g.skills) && g.skills.length > 0
  );
  const visibleExp = (resumeDoc.experience || []).filter((e) => e.visible !== false);
  const visibleProj = (resumeDoc.projects || []).filter((p) => p.visible !== false);
  const visibleEdu = (resumeDoc.education || []).filter((ed) => ed.visible !== false);
  const visibleCerts = (resumeDoc.certifications || []).filter((c) => c.visible !== false && c.text);

  const lines = [];
  if (b.fullName) lines.push(b.fullName.toUpperCase());
  if (b.headline) lines.push(b.headline);
  const contacts = [b.email, b.phone, b.location, b.linkedinUrl, b.githubUrl, b.portfolioUrl].filter(Boolean);
  if (contacts.length) lines.push(contacts.join(" | "));
  lines.push("");

  const order = Array.isArray(resumeDoc.sectionOrder) && resumeDoc.sectionOrder.length > 0
    ? resumeDoc.sectionOrder
    : ["summary", "skills", "experience", "projects", "education", "certifications"];

  for (const sec of order) {
    if (sec === "summary" && resumeDoc.showSummary !== false && resumeDoc.summary) {
      lines.push("PROFESSIONAL SUMMARY");
      lines.push(resumeDoc.summary.trim());
      lines.push("");
    } else if (sec === "skills" && visibleGroups.length > 0) {
      lines.push("TECHNICAL SKILLS");
      for (const g of visibleGroups) {
        lines.push(`${g.category}: ${(g.skills || []).join(", ")}`);
      }
      lines.push("");
    } else if (sec === "experience" && visibleExp.length > 0) {
      lines.push("WORK EXPERIENCE");
      for (const exp of visibleExp) {
        lines.push(`${exp.role}${exp.company ? ` — ${exp.company}` : ""}${exp.location ? ` (${exp.location})` : ""}${exp.duration ? ` | ${exp.duration}` : ""}`);
        for (const bul of (exp.bullets || []).filter((x) => x.visible !== false && x.text)) {
          lines.push(`- ${bul.text}`);
        }
      }
      lines.push("");
    } else if (sec === "projects" && visibleProj.length > 0) {
      lines.push("PROJECTS");
      for (const proj of visibleProj) {
        lines.push(`${proj.name}${proj.techStack ? ` | ${proj.techStack}` : ""}${proj.linkUrl ? ` | ${proj.linkUrl}` : ""}`);
        for (const bul of (proj.bullets || []).filter((x) => x.visible !== false && x.text)) {
          lines.push(`- ${bul.text}`);
        }
      }
      lines.push("");
    } else if (sec === "education" && visibleEdu.length > 0) {
      lines.push("EDUCATION");
      for (const ed of visibleEdu) {
        lines.push(`${ed.degree}${ed.institution ? ` — ${ed.institution}` : ""}${ed.score ? ` (${ed.score})` : ""}${ed.year ? ` | ${ed.year}` : ""}`);
      }
      lines.push("");
    } else if (sec === "certifications" && visibleCerts.length > 0) {
      lines.push("CERTIFICATIONS & HIGHLIGHTS");
      for (const c of visibleCerts) {
        lines.push(`- ${c.text}`);
      }
      lines.push("");
    }
  }

  const plainTextResume = lines.join("\n").trim();

  const allSkills = [...new Set(visibleGroups.flatMap((g) => g.skills || []).map((s) => String(s).trim()).filter(Boolean))];
  const roleBase = String(b.headline || resumeDoc.targetRole || "Full Stack MERN Developer").trim();
  const topSkills = allSkills.slice(0, 8).join(", ");
  let naukriHeadline = `${roleBase} | Skilled in ${topSkills} | Immediate Joiner | Open to Remote & Onsite`.trim();
  if (naukriHeadline.length > 250) {
    naukriHeadline = `${roleBase} | ${allSkills.slice(0, 6).join(", ")} | Immediate Joiner`.slice(0, 250);
  }

  const featuredProj = visibleProj[0];
  const linkedinAbout = [
    resumeDoc.summary || `I am a ${roleBase} focused on building clean, scalable full-stack web applications.`,
    allSkills.length ? `\nCore Tech Stack: ${allSkills.slice(0, 14).join(" • ")}` : "",
    featuredProj
      ? `\nFeatured Project — ${featuredProj.name}: ${(featuredProj.bullets || []).filter((x) => x.visible !== false).map((x) => x.text).slice(0, 2).join(" ")}`
      : "",
    b.githubUrl ? `\nGitHub: ${b.githubUrl}` : ""
  ]
    .filter(Boolean)
    .join("\n")
    .trim();

  const projectSnippets = visibleProj.map((p) => ({
    name: p.name,
    techStack: p.techStack,
    description: (p.bullets || []).filter((x) => x.visible !== false && x.text).map((x) => `• ${x.text}`).join("\n")
  }));

  return {
    plainTextResume,
    atsParseStats: {
      wordCount: plainTextResume.split(/\s+/).filter(Boolean).length,
      lineCount: lines.length,
      skillsDetected: allSkills.length,
      experienceCount: visibleExp.length,
      projectCount: visibleProj.length
    },
    portalKit: {
      naukriHeadline,
      keySkillsCsv: allSkills.join(", "),
      linkedinAbout,
      projectSnippets
    }
  };
};

/**
 * Generate a clean, single-column OOXML .docx buffer for Naukri, Workday, Greenhouse & Lever
 */
export const generateResumeDocxBuffer = async (resumeDoc = {}) => {
  const b = resumeDoc.basics || {};
  const isModern = resumeDoc.templateStyle === "modern";
  const fontFamily = isModern ? "Calibri" : "Georgia";

  const visibleGroups = (resumeDoc.skillGroups || []).filter(
    (g) => g.visible !== false && Array.isArray(g.skills) && g.skills.length > 0
  );
  const visibleExp = (resumeDoc.experience || []).filter((e) => e.visible !== false);
  const visibleProj = (resumeDoc.projects || []).filter((p) => p.visible !== false);
  const visibleEdu = (resumeDoc.education || []).filter((ed) => ed.visible !== false);
  const visibleCerts = (resumeDoc.certifications || []).filter((c) => c.visible !== false && c.text);

  const children = [];

  // Name
  children.push(
    new Paragraph({
      alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: String(b.fullName || "Your Name"),
          bold: true,
          size: 36,
          font: fontFamily,
          color: "000000"
        })
      ]
    })
  );

  if (b.headline) {
    children.push(
      new Paragraph({
        alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: String(b.headline),
            bold: true,
            size: 21,
            font: fontFamily,
            color: "222222"
          })
        ]
      })
    );
  }

  // Contact + Links line
  const contactRuns = [];
  const pushSep = () => {
    if (contactRuns.length > 0) {
      contactRuns.push(new TextRun({ text: "  |  ", size: 18, font: fontFamily, color: "555555" }));
    }
  };

  for (const val of [b.location, b.phone, b.email]) {
    if (val) {
      pushSep();
      contactRuns.push(new TextRun({ text: String(val), size: 18, font: fontFamily, color: "222222" }));
    }
  }

  for (const [label, url] of [
    ["LinkedIn", b.linkedinUrl],
    ["GitHub", b.githubUrl],
    ["Portfolio", b.portfolioUrl]
  ]) {
    if (url) {
      pushSep();
      contactRuns.push(
        new ExternalHyperlink({
          link: ensureHttpsUrl(url),
          children: [
            new TextRun({
              text: label,
              size: 18,
              font: fontFamily,
              color: "1D4ED8",
              underline: {}
            })
          ]
        })
      );
    }
  }

  if (contactRuns.length > 0) {
    children.push(
      new Paragraph({
        alignment: isModern ? AlignmentType.LEFT : AlignmentType.CENTER,
        spacing: { after: 140 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: "222222" }
        },
        children: contactRuns
      })
    );
  }

  const addSectionHeader = (title) => {
    children.push(
      new Paragraph({
        spacing: { before: 140, after: 70 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 4, color: "333333" }
        },
        children: [
          new TextRun({
            text: title.toUpperCase(),
            bold: true,
            size: 20,
            font: fontFamily,
            color: "000000"
          })
        ]
      })
    );
  };

  const order = Array.isArray(resumeDoc.sectionOrder) && resumeDoc.sectionOrder.length > 0
    ? resumeDoc.sectionOrder
    : ["summary", "skills", "experience", "projects", "education", "certifications"];

  for (const sec of order) {
    if (sec === "summary" && resumeDoc.showSummary !== false && resumeDoc.summary) {
      addSectionHeader("Professional Summary");
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [new TextRun({ text: String(resumeDoc.summary), size: 19, font: fontFamily })]
        })
      );
    } else if (sec === "skills" && visibleGroups.length > 0) {
      addSectionHeader("Technical Skills");
      for (const g of visibleGroups) {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: `${g.category}: `, bold: true, size: 19, font: fontFamily }),
              new TextRun({ text: (g.skills || []).join(", "), size: 19, font: fontFamily })
            ]
          })
        );
      }
    } else if (sec === "experience" && visibleExp.length > 0) {
      addSectionHeader("Work Experience");
      for (const exp of visibleExp) {
        children.push(
          new Paragraph({
            spacing: { before: 70, after: 30 },
            children: [
              new TextRun({ text: String(exp.role || ""), bold: true, size: 20, font: fontFamily }),
              exp.company ? new TextRun({ text: ` — ${exp.company}`, size: 19, font: fontFamily }) : null,
              exp.location ? new TextRun({ text: ` (${exp.location})`, size: 18, font: fontFamily, color: "444444" }) : null,
              exp.duration ? new TextRun({ text: `   |   ${exp.duration}`, bold: true, size: 18, font: fontFamily, color: "333333" }) : null
            ].filter(Boolean)
          })
        );
        for (const bul of (exp.bullets || []).filter((x) => x.visible !== false && x.text)) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 30 },
              children: [new TextRun({ text: String(bul.text), size: 19, font: fontFamily })]
            })
          );
        }
      }
    } else if (sec === "projects" && visibleProj.length > 0) {
      addSectionHeader("Projects");
      for (const proj of visibleProj) {
        const projRuns = [
          new TextRun({ text: String(proj.name || ""), bold: true, size: 20, font: fontFamily })
        ];
        if (proj.techStack) {
          projRuns.push(new TextRun({ text: `  (${proj.techStack})`, italic: true, size: 18, font: fontFamily, color: "333333" }));
        }
        if (proj.linkUrl) {
          projRuns.push(new TextRun({ text: "  —  ", size: 18, font: fontFamily }));
          projRuns.push(
            new ExternalHyperlink({
              link: ensureHttpsUrl(proj.linkUrl),
              children: [
                new TextRun({ text: "Live / Code", size: 18, font: fontFamily, color: "1D4ED8", underline: {} })
              ]
            })
          );
        }
        children.push(new Paragraph({ spacing: { before: 70, after: 30 }, children: projRuns }));

        for (const bul of (proj.bullets || []).filter((x) => x.visible !== false && x.text)) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 30 },
              children: [new TextRun({ text: String(bul.text), size: 19, font: fontFamily })]
            })
          );
        }
      }
    } else if (sec === "education" && visibleEdu.length > 0) {
      addSectionHeader("Education");
      for (const ed of visibleEdu) {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: String(ed.degree || ""), bold: true, size: 19, font: fontFamily }),
              ed.institution ? new TextRun({ text: ` — ${ed.institution}`, size: 19, font: fontFamily }) : null,
              ed.score ? new TextRun({ text: ` (${ed.score})`, size: 18, font: fontFamily, color: "444444" }) : null,
              ed.year ? new TextRun({ text: `   |   ${ed.year}`, bold: true, size: 18, font: fontFamily }) : null
            ].filter(Boolean)
          })
        );
      }
    } else if (sec === "certifications" && visibleCerts.length > 0) {
      addSectionHeader("Certifications & Highlights");
      for (const c of visibleCerts) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 30 },
            children: [new TextRun({ text: String(c.text), size: 19, font: fontFamily })]
          })
        );
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 680,
              bottom: 680,
              left: 720,
              right: 720
            }
          }
        },
        children
      }
    ]
  });

  return Packer.toBuffer(doc);
};
