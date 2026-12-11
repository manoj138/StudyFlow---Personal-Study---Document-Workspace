import dotenv from "dotenv";
dotenv.config();
import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * YouTube Study Service for StudyFlow Workspace
 * Parses YouTube URLs, extracts video ID/thumbnails, fetches real captions/transcripts when available,
 * and synthesizes AI study notes, chapters, and revision flashcards via Google Gemini AI.
 */

const escapeHtml = (str = "") =>
  String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const sanitizeDeepArticle = (html = "") =>
  String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<(iframe|object|embed|style|link|meta)[\s\S]*?>[\s\S]*?<\/\1>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");

export const formatSecondsToTimestamp = (totalSeconds = 0) => {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(remSec).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(remSec).padStart(2, "0")}`;
};

export const parseTimestampToSeconds = (ts = "00:00") => {
  if (typeof ts === "number" && !Number.isNaN(ts)) return Math.max(0, Math.floor(ts));
  if (!ts || typeof ts !== "string") return 0;
  const parts = ts
    .trim()
    .split(":")
    .map((n) => parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
};

const decodeXmlEntities = (str = "") =>
  str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

// Extract YouTube Video ID from any standard URL, short link, or embed link
export const extractYouTubeVideoId = (url) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
};

// Fetch YouTube oEmbed metadata (Title, Author, Thumbnail)
export const fetchYouTubeMetadata = async (url) => {
  const videoId = extractYouTubeVideoId(url);
  if (!videoId) {
    throw new Error("Invalid YouTube URL provided. Please paste a valid YouTube video link.");
  }

  const embedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
  const thumbnail = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

  try {
    const res = await fetch(embedUrl);
    if (res.ok) {
      const data = await res.json();
      return {
        videoId,
        title: data.title || "YouTube Study Lesson",
        authorName: data.author_name || "Study Instructor",
        thumbnailUrl: thumbnail,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`
      };
    }
  } catch (err) {
    console.warn("Failed to fetch YouTube oEmbed info, falling back to standard ID info:", err);
  }

  return {
    videoId,
    title: `YouTube Study Video (${videoId})`,
    authorName: "Online Course",
    thumbnailUrl: thumbnail,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`
  };
};

/**
 * Attempt to fetch timestamped YouTube captions/transcript without external dependencies.
 * Gracefully returns "" if captions are disabled, private, or network blocks YouTube.
 */
export const fetchYouTubeTranscript = async (videoId) => {
  if (!videoId || videoId === "course") return "";
  try {
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const res = await fetch(watchUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept-Language": "en-US,en;q=0.9"
      },
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) return "";
    const html = await res.text();

    const tracksMatch = html.match(/"captionTracks"\s*:\s*(\[[\s\S]*?\])\s*,\s*"audioTracks"/);
    if (!tracksMatch) return "";

    let tracks = [];
    try {
      tracks = JSON.parse(tracksMatch[1]);
    } catch {
      return "";
    }
    if (!Array.isArray(tracks) || tracks.length === 0) return "";

    const preferredTrack =
      tracks.find((t) => t.languageCode?.startsWith("en") && !t.kind) ||
      tracks.find((t) => t.languageCode?.startsWith("en")) ||
      tracks[0];

    if (!preferredTrack?.baseUrl) return "";

    const captionRes = await fetch(preferredTrack.baseUrl, {
      signal: AbortSignal.timeout(6000)
    });
    if (!captionRes.ok) return "";
    const xml = await captionRes.text();

    const segments = [];
    const textTagRegex = /<text\s+start="([^"]+)"[^>]*>([\s\S]*?)<\/text>/g;
    let m;
    while ((m = textTagRegex.exec(xml)) !== null) {
      const startSec = parseFloat(m[1]) || 0;
      const content = decodeXmlEntities(m[2].replace(/<[^>]+>/g, " "));
      if (content) {
        segments.push(`[${formatSecondsToTimestamp(startSec)}] ${content}`);
      }
    }

    if (segments.length === 0) return "";
    return segments.join("\n").slice(0, 18000);
  } catch (err) {
    console.warn("[YouTube Transcript] Unavailable:", err?.message || err);
    return "";
  }
};

/**
 * Render structured StudyReader HTML for YouTube Video Notes with clickable seek timestamps
 */
export const buildYouTubeNotesHtml = ({
  title,
  aiSummary,
  aiDeepArticle = "",
  aiKeyPoints = [],
  aiChapters = [],
  aiFlashcards = [],
  hasRealTranscript = false
}) => {
  return `
    <h2 class="text-2xl font-extrabold text-white mt-6 mb-4 border-b border-white/[0.08] pb-3 tracking-tight">
      🎬 ${escapeHtml(title)} — Video Study Notes
    </h2>

    <div class="my-4 p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-zinc-200 shadow-md">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h3 class="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span> Executive Summary
        </h3>
        <span class="text-[10px] font-mono px-2 py-0.5 rounded-full border ${
          hasRealTranscript
            ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
            : "bg-zinc-800 border-white/[0.08] text-zinc-400"
        }">
          ${hasRealTranscript ? "Transcript-Backed AI Notes" : "Topic-Synthesized Notes"}
        </span>
      </div>
      <p class="text-xs sm:text-sm text-zinc-200 leading-relaxed font-sans">${escapeHtml(aiSummary)}</p>
    </div>

    ${sanitizeDeepArticle(aiDeepArticle)}

    <h3 class="text-lg font-bold text-indigo-300 mt-8 mb-3 tracking-tight flex items-center gap-2">
      <span class="w-2 h-2 rounded-full bg-indigo-500 inline-block"></span> 📌 Key Study Takeaways
    </h3>
    <ul class="list-disc list-inside space-y-2.5 my-3 text-zinc-300 text-sm pl-2">
      ${aiKeyPoints.map((pt) => `<li class="leading-relaxed"><strong class="font-semibold text-zinc-100">${escapeHtml(pt)}</strong></li>`).join("")}
    </ul>

    <h3 class="text-lg font-bold text-purple-300 mt-8 mb-3 tracking-tight flex items-center gap-2">
      <span class="w-2 h-2 rounded-full bg-purple-500 inline-block"></span> ⏱️ Clickable Video Chapters
    </h3>
    <div class="space-y-3 my-4">
      ${aiChapters
        .map((ch) => {
          const sec = typeof ch.seconds === "number" ? ch.seconds : parseTimestampToSeconds(ch.timestamp);
          const label = escapeHtml(ch.timestamp || formatSecondsToTimestamp(sec));
          return `
        <div class="p-3.5 bg-[#0E1015] border border-white/[0.08] rounded-xl flex items-start gap-3">
          <button type="button" data-yt-seconds="${sec}" class="yt-timestamp-jump px-2.5 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-500/30 text-indigo-300 font-mono text-xs font-bold shrink-0 cursor-pointer transition-colors" title="Jump video to ${label}">
            ▶ ${label}
          </button>
          <div class="min-w-0">
            <h4 class="text-xs font-bold text-white mb-0.5">${escapeHtml(ch.title)}</h4>
            <p class="text-xs text-zinc-400">${escapeHtml(ch.description || "")}</p>
          </div>
        </div>
      `;
        })
        .join("")}
    </div>

    <h3 class="text-lg font-bold text-emerald-300 mt-8 mb-3 tracking-tight flex items-center gap-2">
      <span class="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span> ❓ Auto-Generated Revision Flashcards
    </h3>
    <div class="grid grid-cols-1 gap-3 my-4">
      ${aiFlashcards
        .map(
          (fc, idx) => `
        <div class="p-4 bg-[#0E1015] border border-emerald-500/25 rounded-2xl space-y-1.5 shadow-sm">
          <div class="flex items-center gap-2 text-emerald-400 font-bold text-xs">
            <span>Card #${idx + 1}</span>
          </div>
          <p class="text-xs sm:text-sm font-semibold text-white">Q: ${escapeHtml(fc.question)}</p>
          <p class="text-xs sm:text-sm text-zinc-300">A: ${escapeHtml(fc.answer)}</p>
        </div>
      `
        )
        .join("")}
    </div>
  `;
};

/**
 * Synthesize Smart AI Study Notes & Chapter Highlights for YouTube Video using Google Gemini AI
 */
export const generateYouTubeAINotes = async (title, videoId, options = {}) => {
  const { transcriptText = "", languageMode = "english" } = options;
  const cleanTitle = title.replace(/[^\w\s-]/gi, "").trim() || "Course Video";

  let resolvedTranscript = typeof transcriptText === "string" ? transcriptText.trim() : "";
  if (!resolvedTranscript && videoId && videoId !== "course") {
    resolvedTranscript = await fetchYouTubeTranscript(videoId);
  }
  const hasRealTranscript = Boolean(resolvedTranscript);

  let aiSummary = "";
  let aiKeyPoints = [];
  let aiChapters = [];
  let aiFlashcards = [];
  let aiDeepArticle = "";

  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    const modelsToTry = [
      "gemini-flash-latest",
      "gemini-2.0-flash",
      "gemini-1.5-flash",
      "gemini-flash-lite-latest"
    ];

    const genAI = new GoogleGenerativeAI(apiKey);
    const bilingualInstruction =
      languageMode === "bilingual_marathi"
        ? "Write summary, keyPoints, and deepArticle explanations in BOTH clear English AND simple Marathi (Devanagari script, e.g., English explanation followed by मराठी स्पष्टीकरण) for easy understanding."
        : "Write clear, technical, interview-ready English explanations.";

    const transcriptSection = hasRealTranscript
      ? `\nREAL VIDEO TRANSCRIPT (with timestamps):\n"""\n${resolvedTranscript.slice(0, 16000)}\n"""\nExtract REAL timestamps, real topics, and real code/concepts directly from this transcript.`
      : `\n(No transcript available — infer structured curriculum sections from the video title.)`;

    const prompt = `
      You are an expert AI professor for the StudyFlow learning workspace.
      Generate comprehensive, deep, structured technical study notes for the YouTube course titled: "${cleanTitle}" (Video ID: ${videoId}).
      ${bilingualInstruction}
      ${transcriptSection}

      Provide your response as a valid JSON object ONLY with the following exact keys:
      {
        "summary": "Exhaustive 3-4 sentence summary explaining core architecture, concepts, and goals of this video.",
        "keyPoints": [
          "Detailed takeaway 1",
          "Detailed takeaway 2",
          "Detailed takeaway 3",
          "Detailed takeaway 4"
        ],
        "chapters": [
          { "timestamp": "00:00", "seconds": 0, "title": "Chapter Title", "description": "What is covered in this chapter." }
        ],
        "flashcards": [
          { "question": "Clear revision question?", "answer": "Concise accurate answer." }
        ],
        "deepArticle": "<h3 class='text-xl font-bold text-indigo-300 mt-6 mb-3'>1. Deep Concept Overview</h3><p class='text-sm text-slate-300 leading-relaxed mb-4'>Detailed explanation...</p>"
      }
      Generate 4 to 8 realistic chapters ordered by ascending seconds, and 4 to 6 high-yield flashcards.
      Do NOT wrap in markdown code blocks. Return ONLY pure valid JSON.
    `;

    for (const modelName of modelsToTry) {
      try {
        console.log(`[StudyFlow Gemini AI] Requesting AI notes with model: ${modelName}...`);
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const textResponse = result.response.text();

        const cleanJsonStr = textResponse.replace(/```json/gi, "").replace(/```/g, "").trim();
        const parsed = JSON.parse(cleanJsonStr);

        if (parsed.summary) aiSummary = parsed.summary;
        if (Array.isArray(parsed.keyPoints)) aiKeyPoints = parsed.keyPoints;
        if (Array.isArray(parsed.chapters)) {
          aiChapters = parsed.chapters.map((c) => {
            const sec = typeof c.seconds === "number" ? Math.max(0, Math.floor(c.seconds)) : parseTimestampToSeconds(c.timestamp);
            return {
              timestamp: c.timestamp || formatSecondsToTimestamp(sec),
              seconds: sec,
              title: c.title || "Chapter",
              description: c.description || "",
              completed: false
            };
          });
        }
        if (Array.isArray(parsed.flashcards)) aiFlashcards = parsed.flashcards;
        if (parsed.deepArticle) aiDeepArticle = parsed.deepArticle;

        console.log(`[StudyFlow Gemini AI] Successfully generated notes using model: ${modelName}`);
        break;
      } catch (err) {
        console.warn(`[StudyFlow Gemini AI] Model ${modelName} notice (${err.message}). Retrying next model...`);
      }
    }
  }

  // Fallback defaults if AI call is empty or unparseable
  if (!aiSummary) {
    aiSummary = `This course "${cleanTitle}" provides a comprehensive, step-by-step breakdown of core concepts, real-world applications, and practical problem-solving techniques.`;
  }

  if (aiKeyPoints.length === 0) {
    aiKeyPoints = [
      `Comprehensive introduction to fundamental concepts in ${cleanTitle}.`,
      `Step-by-step breakdown of practical examples and code/diagram demonstrations.`,
      `Best practices, common pitfalls to avoid, and optimization strategies.`,
      `Key takeaways summarized for fast revision and active recall.`
    ];
  }

  if (aiChapters.length === 0) {
    aiChapters = [
      { timestamp: "00:00", seconds: 0, title: "Course Introduction & Overview", description: "Setting up the learning context, objectives, and foundational principles.", completed: false },
      { timestamp: "02:30", seconds: 150, title: "Core Concepts & Architecture", description: "Deep dive into main mechanisms, definitions, and component breakdown.", completed: false },
      { timestamp: "07:15", seconds: 435, title: "Practical Examples & Live Demo", description: "Hands-on implementation, code walkthrough, and practical examples.", completed: false },
      { timestamp: "14:40", seconds: 880, title: "Summary & Exam Review Notes", description: "Recap of essential formulas, principles, and high-yield revision topics.", completed: false }
    ];
  }

  if (aiFlashcards.length === 0) {
    aiFlashcards = [
      { question: `What is the main objective of ${cleanTitle}?`, answer: `To master core principles, understand implementation steps, and apply theoretical knowledge to practical scenarios.` },
      { question: `What are the key takeaways from the core concepts section?`, answer: `Understanding foundational definitions, component relationships, and execution flow.` },
      { question: `How does this lesson optimize learning retention?`, answer: `By combining visual demonstrations with structured timestamped chapters and active recall flashcards.` }
    ];
  }

  const formattedHtml = buildYouTubeNotesHtml({
    title: cleanTitle,
    aiSummary,
    aiDeepArticle,
    aiKeyPoints,
    aiChapters,
    aiFlashcards,
    hasRealTranscript
  });

  return {
    aiSummary,
    aiKeyPoints,
    aiChapters,
    aiFlashcards,
    hasRealTranscript,
    rawTranscript: resolvedTranscript ? resolvedTranscript.slice(0, 12000) : "",
    extractedText: formattedHtml
  };
};
