import { generateJsonWithGemini } from "./resumeIntroService.js";
import { INCOMING_HR_CALL_STEPS, OUTGOING_CALL_SCRIPTS } from "../data/hrCallScripts.js";

export { INCOMING_HR_CALL_STEPS, OUTGOING_CALL_SCRIPTS };

const SKILL_PATTERNS = [
  { label: "JavaScript", re: /\b(?:javascript|es6|js)\b/i },
  { label: "TypeScript", re: /\b(?:typescript|ts)\b/i },
  { label: "React", re: /\breact(?:\.js|js)?\b/i },
  { label: "Next.js", re: /\bnext(?:\.js|js)\b/i },
  { label: "Node.js", re: /\bnode(?:\.js|js)?\b/i },
  { label: "Express.js", re: /\bexpress(?:\.js|js)?\b/i },
  { label: "MongoDB", re: /\bmongo(?:db)?\b/i },
  { label: "Mongoose", re: /\bmongoose\b/i },
  { label: "REST API", re: /\brest(?:ful)?\s*apis?\b/i },
  { label: "GraphQL", re: /\bgraphql\b/i },
  { label: "Redux", re: /\bredux\b/i },
  { label: "Tailwind CSS", re: /\btailwind(?:\s*css)?\b/i },
  { label: "HTML/CSS", re: /\b(?:html5?|css3?)\b/i },
  { label: "SQL / MySQL", re: /\b(?:mysql|sql)\b/i },
  { label: "PostgreSQL", re: /\bpostgres(?:ql)?\b/i },
  { label: "Redis", re: /\bredis\b/i },
  { label: "Docker", re: /\bdocker\b/i },
  { label: "AWS", re: /\baws\b/i },
  { label: "Git", re: /\bgit(?:hub|lab)?\b/i },
  { label: "JWT / Auth", re: /\b(?:jwt|oauth2?|authentication)\b/i },
  { label: "Python", re: /\bpython\b/i },
  { label: "Java", re: /\bjava\b/i },
  { label: "CI/CD", re: /\bci\s*\/\s*cd\b/i },
  { label: "Socket.IO", re: /\bsocket\.?io|websockets?\b/i }
];

/**
 * Extract recognized technical skills deterministically from a raw pasted Job Description
 */
export const extractSkillsFromJd = (rawText = "") => {
  const text = String(rawText || "");
  if (!text.trim()) return [];
  const found = [];
  for (const item of SKILL_PATTERNS) {
    if (item.re.test(text)) {
      found.push(item.label);
    }
  }
  return found.slice(0, 15);
};

/**
 * Merge ApplyProfile Vault fields with Resume SelfIntro extractedProfile & Auth user defaults
 */
export const buildCandidateContext = ({ vault = {}, selfIntro = null, user = {} }) => {
  const profile = selfIntro?.extractedProfile || {};
  const name = vault.fullName || profile.name || user.name || "Candidate";
  const email = vault.email || user.email || "";
  const location = vault.location || profile.location || "";
  const degree = vault.degree || profile.education || "B.Tech in Computer Science";
  const experience =
    vault.experienceSummary ||
    profile.experienceSummary ||
    "hands-on full-stack MERN development experience";
  const skills =
    vault.skillsSummary ||
    (Array.isArray(profile.skills) && profile.skills.length > 0
      ? profile.skills.join(", ")
      : "JavaScript, React, Node.js, Express.js, MongoDB, Tailwind CSS, Git");
  const project =
    vault.projectHighlight ||
    (Array.isArray(profile.projects) && profile.projects.length > 0
      ? profile.projects[0]
      : "a full-stack MERN web application");

  return {
    name,
    firstName: name.split(" ")[0] || "Candidate",
    email,
    phone: vault.phone || "",
    location,
    linkedinUrl: vault.linkedinUrl || "",
    githubUrl: vault.githubUrl || "",
    portfolioUrl: vault.portfolioUrl || "",
    degree,
    experience,
    skills,
    project,
    currentCtc: vault.currentCtc || "Open to discuss",
    expectedCtc: vault.expectedCtc || "Open as per company standards",
    noticePeriod: vault.noticePeriod || "Immediate Joiner",
    relocation: vault.relocation || "Open to relocate / onsite / hybrid"
  };
};

/**
 * Personalize HR Call scripts with user's actual Name, Skills, Experience & Expected CTC
 */
export const getPersonalizedCallScripts = (ctx) => {
  const replacePlaceholders = (text) =>
    String(text || "")
      .replace(/\bManoj\b/g, ctx.firstName)
      .replace(/\[Your Name\]/g, ctx.name)
      .replace(/\[Your Expected Range[^\]]*\]/g, ctx.expectedCtc);

  const incomingSteps = INCOMING_HR_CALL_STEPS.map((step) => ({
    ...step,
    hrAsks: replacePlaceholders(step.hrAsks),
    easyReply: replacePlaceholders(step.easyReply),
    altReply: replacePlaceholders(step.altReply)
  }));

  const outgoingScripts = OUTGOING_CALL_SCRIPTS.map((item) => ({
    ...item,
    script: replacePlaceholders(item.script)
  }));

  return { incomingSteps, outgoingScripts };
};

/**
 * Deterministic Offline Fallback Generator for Form Questions, Cover Letters & HR Emails
 */
const buildHeuristicApplicationMaterial = ({
  type,
  companyName = "your company",
  roleTitle = "Software Developer",
  hrName = "Hiring Manager",
  formQuestion = "",
  ctx
}) => {
  const company = companyName.trim() || "your company";
  const role = roleTitle.trim() || "Software Developer";
  const hr = hrName.trim() || "Hiring Manager";
  const topSkills = ctx.skills.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 5).join(", ");

  if (type === "cover_letter") {
    const primaryOutput = `Dear ${hr},\n\nI am writing to apply for the ${role} position at ${company}. I have completed ${ctx.degree} and bring ${ctx.experience} working with ${topSkills}.\n\nRecently, I built ${ctx.project}, where I designed responsive React components, developed REST APIs in Node.js and Express, managed MongoDB schemas, and implemented authentication and validation. I enjoy writing clean code, debugging issues calmly, and delivering features that work smoothly for users.\n\nI am ${ctx.noticePeriod.toLowerCase()} and excited to contribute to ${company}'s engineering team. Thank you for reviewing my application!\n\nBest regards,\n${ctx.name}${ctx.phone ? `\nPhone: ${ctx.phone}` : ""}${ctx.email ? `\nEmail: ${ctx.email}` : ""}${ctx.linkedinUrl ? `\nLinkedIn: ${ctx.linkedinUrl}` : ""}${ctx.githubUrl ? `\nGitHub: ${ctx.githubUrl}` : ""}`;

    const shortOutput = `Hi ${hr}, I am ${ctx.name}, applying for ${role} at ${company}. I have ${ctx.experience} with ${topSkills} and built ${ctx.project}. I am ${ctx.noticePeriod.toLowerCase()} and ready to contribute cleanly to your team.`;

    return { subjectLine: `Cover Letter – ${role} (${ctx.name})`, primaryOutput, shortOutput };
  }

  if (type === "hr_email") {
    const subjectLine = `Application for ${role} – ${ctx.name} (${topSkills.split(",")[0] || "MERN"})`;
    const primaryOutput = `Hi ${hr},\n\nI hope you are having a good day.\n\nI am writing to apply for the ${role} opening at ${company}. I have ${ctx.experience} with ${topSkills}, and I recently built ${ctx.project} handling both frontend UI and backend APIs.\n\nI have attached my resume for your review. Below are my profile links for quick reference:\n${ctx.linkedinUrl ? `- LinkedIn: ${ctx.linkedinUrl}\n` : ""}${ctx.githubUrl ? `- GitHub: ${ctx.githubUrl}\n` : ""}${ctx.portfolioUrl ? `- Portfolio: ${ctx.portfolioUrl}\n` : ""}\nNotice Period: ${ctx.noticePeriod}\n\nThank you for your time and consideration. I look forward to hearing from you!\n\nBest regards,\n${ctx.name}${ctx.phone ? `\n${ctx.phone}` : ""}`;

    const shortOutput = `Hi ${hr}, I am applying for ${role} at ${company}. I have ${ctx.experience} in ${topSkills} and built ${ctx.project}. Resume attached — available (${ctx.noticePeriod}). Thanks, ${ctx.name}.`;

    return { subjectLine, primaryOutput, shortOutput };
  }

  // Form Question Answer heuristic router
  const qLower = formQuestion.toLowerCase();
  let primaryOutput = "";
  let shortOutput = "";

  if (/why.*(company|join|want to work|us)/i.test(qLower)) {
    primaryOutput = `I want to join ${company} as a ${role} because I admire the practical software products your team builds and the strong engineering growth culture. With my background in ${topSkills} and experience building ${ctx.project}, I can start contributing quickly while continuing to learn from experienced developers.`;
    shortOutput = `I am excited to join ${company} to apply my ${topSkills} skills, learn from your team, and build reliable features.`;
  } else if (/why.*(fit|hire|select|consider)/i.test(qLower)) {
    primaryOutput = `I am a strong fit for the ${role} role because I have real hands-on experience with ${topSkills}, not just theory. In ${ctx.project}, I handled frontend React screens, Express REST APIs, and MongoDB queries end-to-end. I learn quickly, debug calmly, and take full ownership of my tasks.`;
    shortOutput = `I bring hands-on ${topSkills} experience from building ${ctx.project}, fast learning ability, and strong debugging ownership.`;
  } else if (/project|challenge|accomplishment|proud|built/i.test(qLower)) {
    primaryOutput = `One of my key projects is ${ctx.project}, built using ${topSkills}. I created reusable React components, structured MongoDB schemas, and built secure backend APIs with clean validation and error handling. Testing every edge case taught me how to keep production applications reliable and easy to use.`;
    shortOutput = `I built ${ctx.project} using ${topSkills}, handling full frontend-backend API integration, authentication, and debugging.`;
  } else if (/salary|ctc|compensation|pay/i.test(qLower)) {
    primaryOutput = `My expected compensation is ${ctx.expectedCtc}, and I am flexible as per ${company}'s standard package for the ${role} role.`;
    shortOutput = ctx.expectedCtc;
  } else if (/notice|join|availab|relocat|location/i.test(qLower)) {
    primaryOutput = `My availability status is ${ctx.noticePeriod}, and I am ${ctx.relocation.toLowerCase()} for ${company}.`;
    shortOutput = `${ctx.noticePeriod} • ${ctx.relocation}`;
  } else if (/strength|weakness/i.test(qLower)) {
    primaryOutput = `My main strengths are consistency, calm debugging, and breaking complex problems into simple steps. One area I am actively improving is practicing fluent technical communication every day so I collaborate even better with teams.`;
    shortOutput = `Strengths: Consistency & calm debugging; Improving: Daily spoken communication fluency.`;
  } else {
    primaryOutput = `For the ${role} position at ${company}, I bring ${ctx.experience} with ${topSkills}. Recently, I worked on ${ctx.project}, where I focused on clean UI, reliable REST APIs, and smooth user workflows. I am ${ctx.noticePeriod.toLowerCase()} and excited to contribute effectively to your team.`;
    shortOutput = `I have ${ctx.experience} in ${topSkills} and built ${ctx.project}, making me well-prepared for the ${role} role.`;
  }

  return { subjectLine: "", primaryOutput, shortOutput };
};

/**
 * Generate ready-to-paste Application Form Answers, Cover Letters, and HR Emails
 */
export const generateApplicationMaterial = async ({
  type = "form_answer",
  companyName = "",
  roleTitle = "Full Stack Developer",
  hrName = "Hiring Manager",
  formQuestion = "",
  jobDescription = "",
  ctx
}) => {
  const cleanType = ["form_answer", "cover_letter", "hr_email"].includes(type) ? type : "form_answer";

  const prompt = `
You are a practical job application assistant helping a software developer fill out real job forms and write HR emails.

CANDIDATE PROFILE:
- Name: ${ctx.name}
- Education: ${ctx.degree}
- Experience: ${ctx.experience}
- Skills: ${ctx.skills}
- Key Project: ${ctx.project}
- Notice Period / Availability: ${ctx.noticePeriod}
- Relocation: ${ctx.relocation}
- Expected CTC: ${ctx.expectedCtc}
- Links: LinkedIn=${ctx.linkedinUrl || "N/A"}, GitHub=${ctx.githubUrl || "N/A"}, Portfolio=${ctx.portfolioUrl || "N/A"}

TARGET JOB:
- Type Requested: ${cleanType}
- Company Name: ${companyName || "the company"}
- Role Title: ${roleTitle || "Software Developer"}
- HR / Recipient Name: ${hrName || "Hiring Manager"}
- Form Question (if form_answer): ${formQuestion || "N/A"}
- Job Description / Notes: ${(jobDescription || "").slice(0, 3500)}

CRITICAL WRITING RULES:
1. Write ONLY in SIMPLE, EASY, CLEAR, PROFESSIONAL ENGLISH (no fancy/heavy words like "synergize", "spearheaded", "paramount", "endeavor").
2. Stick strictly to the candidate's real skills, experience, and project above. Never invent fake metrics or companies.
3. Return ONLY valid JSON (no markdown code fences):
{
  "subjectLine": "Email subject if type is hr_email (else empty string)",
  "primaryOutput": "Ready-to-paste main answer (3-5 clear sentences for form_answer, 3 short paragraphs for cover_letter, or complete polite email body for hr_email)",
  "shortOutput": "Ultra-short 1-2 sentence version for character-limited boxes"
}
`;

  const aiRes = await generateJsonWithGemini(prompt);
  if (aiRes && aiRes.primaryOutput) {
    return {
      type: cleanType,
      companyName: companyName.trim(),
      roleTitle: roleTitle.trim(),
      promptOrQuestion: formQuestion.trim() || `${cleanType} for ${companyName || roleTitle}`,
      subjectLine: String(aiRes.subjectLine || "").trim(),
      primaryOutput: String(aiRes.primaryOutput).trim(),
      shortOutput: String(aiRes.shortOutput || "").trim()
    };
  }

  const fallback = buildHeuristicApplicationMaterial({
    type: cleanType,
    companyName,
    roleTitle,
    hrName,
    formQuestion,
    ctx
  });

  return {
    type: cleanType,
    companyName: companyName.trim(),
    roleTitle: roleTitle.trim(),
    promptOrQuestion: formQuestion.trim() || `${cleanType} for ${companyName || roleTitle}`,
    ...fallback
  };
};
