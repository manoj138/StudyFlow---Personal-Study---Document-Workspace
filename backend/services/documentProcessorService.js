import fs from "fs";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { DOCUMENT_FORMAT_PRESETS } from "../data/documentFormatPresets.js";

const decodeEntities = (s = "") =>
  s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

const stripTags = (s = "") => decodeEntities(s.replace(/<[^>]+>/g, ""));

/**
 * Convert DOCX Mammoth HTML into Canonical Markdown so headings, bold, lists, code & tables are preserved
 */
export const convertHtmlToCanonicalMarkdown = (html = "") => {
  if (!html) return "";
  let md = html
    .replace(/\r\n/g, "\n")
    .replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, (_, code) => `\n\`\`\`\n${decodeEntities(code).trim()}\n\`\`\`\n`)
    .replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (_, code) => `\n\`\`\`\n${stripTags(code).trim()}\n\`\`\`\n`);

  // Convert tables to Markdown pipe tables
  md = md.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_, tableInner) => {
    const rowMatches = [...tableInner.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
    if (rowMatches.length === 0) return "";
    const mdRows = [];
    rowMatches.forEach((rm, rIdx) => {
      const cells = [...rm[1].matchAll(/<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)].map((cm) =>
        stripTags(cm[1]).replace(/\s+/g, " ").trim()
      );
      if (cells.length === 0) return;
      mdRows.push(`| ${cells.join(" | ")} |`);
      if (rIdx === 0) {
        mdRows.push(`| ${cells.map(() => "---").join(" | ")} |`);
      }
    });
    return `\n${mdRows.join("\n")}\n`;
  });

  md = md
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, (_, t) => `\n# ${stripTags(t).trim()}\n`)
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, (_, t) => `\n## ${stripTags(t).trim()}\n`)
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, (_, t) => `\n### ${stripTags(t).trim()}\n`)
    .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, (_, t) => `\n#### ${stripTags(t).trim()}\n`)
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, t) => `\n> ${stripTags(t).trim()}\n`)
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_, t) => `\`${stripTags(t).trim()}\``)
    .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, (_, t) => {
      const txt = stripTags(t).trim();
      return txt ? `**${txt}**` : "";
    })
    .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, (_, t) => {
      const txt = stripTags(t).trim();
      return txt ? `*${txt}*` : "";
    })
    .replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, label) => `[${stripTags(label).trim()}](${href})`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, t) => `\n- ${stripTags(t).replace(/\s+/g, " ").trim()}`)
    .replace(/<\/(?:ul|ol|p|div|section|article|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "");

  return decodeEntities(md)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

/**
 * Repair broken mid-sentence line wraps from PDF text extraction while preserving headings, lists & code
 */
export const repairPdfLineBreaks = (rawText = "") => {
  if (!rawText) return "";
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (inFence || !trimmed) {
      out.push(line);
      continue;
    }

    const isBlockStart =
      /^(#{1,4}\s|[-*•▪]\s|\d+[\).]\s|>\s|\||[📙🟢📘📕⚡🧠💡])/.test(trimmed) ||
      trimmed.endsWith(":");

    const prev = out.length > 0 ? out[out.length - 1].trim() : "";
    const prevEndsSentence = /[.!?:;)\]"`]$/.test(prev);
    const prevWasBlockHeading = /^(#{1,4}\s|[📙🟢📘📕⚡🧠💡])/.test(prev);

    if (
      out.length > 0 &&
      prev &&
      !isBlockStart &&
      !prevEndsSentence &&
      !prevWasBlockHeading &&
      !/^[-*•▪]\s/.test(prev) &&
      !isExecutableCodeLine(trimmed) &&
      !isExecutableCodeLine(prev)
    ) {
      out[out.length - 1] = `${out[out.length - 1].trimEnd()} ${trimmed}`;
    } else {
      out.push(line);
    }
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
};

/**
 * Normalize canonical text according to chosen Format Preset or Custom Prompt
 */
export const normalizeWithFormatPrompt = async (canonicalText, { preset = "preserve_editorial", customPrompt = "", title = "" } = {}) => {
  if (!canonicalText || preset === "preserve_editorial") {
    return canonicalText;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return canonicalText;
  }

  const presetObj = DOCUMENT_FORMAT_PRESETS.find((p) => p.id === preset);
  const instruction = (customPrompt || presetObj?.promptTemplate || "").trim();
  if (!instruction) return canonicalText;

  const models = ["gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-1.5-flash", "gemini-2.0-flash"];
  const genAI = new GoogleGenerativeAI(apiKey);
  const clipped = canonicalText.slice(0, 26000);

  const prompt = `You are formatting a study document titled "${title || "Study Notes"}" into StudyFlow Canonical Markdown.
User/Preset Format Instruction:
${instruction}

STRICT RULES:
1. Output ONLY clean Markdown (use #, ##, ### headings, \`\`\`lang fenced code blocks, | pipe | tables, > callout notes, - bullets, **bold**, \`inline code\`).
2. Do NOT omit or truncate technical concepts, code examples, or explanations present in the source.
3. Do NOT wrap the whole response in \`\`\`markdown fences.

Source Material:
${clipped}`;

  for (const modelName of models) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { temperature: 0.2, maxOutputTokens: 8192 }
      });
      const res = await model.generateContent(prompt);
      const out = res?.response?.text()?.trim();
      if (out && out.length > Math.min(80, canonicalText.length * 0.25)) {
        return out.replace(/^```(?:markdown|md)?\n/i, "").replace(/\n```$/, "").trim();
      }
    } catch (err) {
      console.warn(`[Format Prompt Normalizer] ${modelName} failed:`, err.message);
    }
  }

  return canonicalText;
};

/**
 * Generate AI Summary, Key Points, and Active Recall Flashcards from document text (with deterministic fallback)
 */
export const generateDocumentStudyPack = async (canonicalText = "", title = "Study Document") => {
  const cleanPlain = canonicalText.replace(/```[\s\S]*?```/g, "").trim();

  // Deterministic fallback builder from headings & paragraphs
  const buildFallbackPack = () => {
    const sections = canonicalText.split(/\n(?=#{1,3}\s)/g).filter((s) => s.trim().length > 20);
    const flashcards = [];
    const keyPoints = [];

    for (const sec of sections.slice(0, 10)) {
      const lines = sec.trim().split("\n");
      const heading = lines[0].replace(/^#{1,4}\s+/, "").trim();
      const body = lines.slice(1).join(" ").replace(/[#`*>-]/g, "").replace(/\s+/g, " ").trim();
      if (heading && body.length > 15) {
        keyPoints.push(`${heading}: ${body.slice(0, 140)}${body.length > 140 ? "..." : ""}`);
        flashcards.push({
          question: `Explain ${heading} (from ${title})`,
          answer: body.slice(0, 320)
        });
      }
    }

    if (flashcards.length === 0) {
      const paras = cleanPlain.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p.length > 35);
      paras.slice(0, 5).forEach((p, idx) => {
        flashcards.push({
          question: `Key concept #${idx + 1} from ${title}`,
          answer: p.slice(0, 300)
        });
      });
    }

    return {
      aiSummary: cleanPlain.slice(0, 360) + (cleanPlain.length > 360 ? "..." : ""),
      aiKeyPoints: keyPoints.slice(0, 6),
      aiFlashcards: flashcards.slice(0, 12)
    };
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || canonicalText.length < 40) {
    return buildFallbackPack();
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const models = ["gemini-flash-latest", "gemini-3.5-flash-lite", "gemini-1.5-flash", "gemini-2.0-flash"];
  const prompt = `Create a concise revision study pack from the following document titled "${title}".
Return ONLY valid JSON matching:
{
  "aiSummary": "3-4 sentence clear summary",
  "aiKeyPoints": ["point 1", "point 2", "point 3", "point 4", "point 5"],
  "aiFlashcards": [
    { "question": "Specific active-recall question?", "answer": "Clear 1-3 sentence answer." }
  ]
}
Generate 6-10 high-yield flashcards.

Document Content:
${canonicalText.slice(0, 22000)}`;

  for (const modelName of models) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { temperature: 0.25, maxOutputTokens: 4096 }
      });
      const res = await model.generateContent(prompt);
      const raw = res?.response?.text()?.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.aiFlashcards) && parsed.aiFlashcards.length > 0) {
          return {
            aiSummary: String(parsed.aiSummary || "").trim(),
            aiKeyPoints: Array.isArray(parsed.aiKeyPoints) ? parsed.aiKeyPoints.map(String) : [],
            aiFlashcards: parsed.aiFlashcards
              .filter((c) => c.question && c.answer)
              .map((c) => ({ question: String(c.question).trim(), answer: String(c.answer).trim() }))
          };
        }
      }
    } catch (err) {
      console.warn(`[Document Study Pack] ${modelName} failed:`, err.message);
    }
  }

  return buildFallbackPack();
};

/**
 * Notion / Linear Style Technical Workspace Parser for StudyFlow
 * Preserves 100% of all original content without deleting a single word.
 * Groups headings, subtopics, language notes, bullet lists, code blocks,
 * tables, blockquotes, task lists, and links into a beautiful distraction-free editorial layout.
 */

const escapeInlineHtml = (text = "") =>
  String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Inline formatting parser: links, code, bold, italic, strikethrough, interactive demo buttons
const applyInlineFormatting = (str) => {
  if (!str) return "";

  // Protect inline `code` spans first (using delimiter chars unaffected by HTML escaping or Markdown rules)
  const inlineCodeTokens = [];
  let out = String(str)
    .replace(/(?:उदा\.\s*:?\s*)?`?(?:Click Me|Click Me!)`?/gi, () => {
      const idx = inlineCodeTokens.length;
      inlineCodeTokens.push('<span class="studyflow-demo-btn">Click Me</span>');
      return `\uE000INLINECODE${idx}\uE001`;
    })
    .replace(/`([^`]+)`/g, (_, code) => {
      const idx = inlineCodeTokens.length;
      inlineCodeTokens.push(`<code class="studyflow-inline-code">${escapeInlineHtml(code)}</code>`);
      return `\uE000INLINECODE${idx}\uE001`;
    });

  // Escape any remaining HTML outside code tokens before applying Markdown formatting
  out = escapeInlineHtml(out)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawUrl) => {
      const trimmedUrl = rawUrl.trim();
      if (!/^(?:https?:\/\/|mailto:|\/|#)/i.test(trimmedUrl)) {
        return `${label} (${trimmedUrl})`;
      }
      return `<a href="${trimmedUrl}" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 hover:underline font-medium transition-colors">${label}</a>`;
    })
    .replace(/(\*\*|__)(.*?)\1/g, '<strong class="font-bold text-slate-900 dark:text-white">$2</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em class="italic text-slate-800 dark:text-slate-200">$1</em>')
    .replace(/(^|\s)_([^_\n]+)_(\s|$|[.,!?;:])/g, '$1<em class="italic text-slate-800 dark:text-slate-200">$2</em>$3')
    .replace(/~~(.*?)~~/g, '<del class="line-through text-slate-400 dark:text-slate-500">$1</del>');

  return out.replace(/\uE000INLINECODE(\d+)\uE001/g, (_, idx) => inlineCodeTokens[Number(idx)] ?? "");
};

/**
 * Check if a line is strictly a standalone executable JavaScript statement.
 */
const isExecutableCodeLine = (line) => {
  if (!line) return false;
  const trimmed = line.trim();

  // 1. Must NOT contain Devanagari (Marathi) characters
  if (/[\u0900-\u097F]/.test(trimmed)) return false;

  // 2. Must NOT match section headings, bullets, flow arrows, badges, or explanations
  if (
    /^(📙|🟢|📘|📕|⚡|🧠|💡|#|\d+\.|\*|-|•|▪|>|\|)/.test(trimmed) ||
    /^(Definition|Explanation|Summary|Why|What|Marathi|English|JavaScript|Notes?)\b/i.test(trimmed) ||
    trimmed.includes("↓") || trimmed.includes("→")
  ) {
    return false;
  }

  // 3. Must NOT be an orphan keyword alone on 1 line
  if (/^(let|const|var|function|class|import|export)$/i.test(trimmed)) return false;

  // 4. Strict JS Syntax Validation:
  const isVarDecl = /^(const|let|var)\s+[a-zA-Z_$][a-zA-Z0-9_$]*\s*(=|;)/.test(trimmed);
  const isFuncDecl = /^(function\s+[a-zA-Z_$][a-zA-Z0-9_$]*|class\s+[a-zA-Z_$][a-zA-Z0-9_$]*)\s*(\(|{)/.test(trimmed);
  const isConsole = /^console\.(log|warn|error)\s*\(/.test(trimmed);
  const isImportExport = /^(import|export)\s+.+/.test(trimmed);
  const isControlFlow = /^(if|while|for|switch|try|catch)\s*\(/.test(trimmed);
  const isExprWithSemi = (trimmed.endsWith(";") || trimmed.endsWith("}")) && (trimmed.includes("=") || trimmed.includes("("));

  return isVarDecl || isFuncDecl || isConsole || isImportExport || isControlFlow || isExprWithSemi;
};

export const transformToNotionStyleHtml = (text, fileType = "") => {
  if (!text) return "";

  const isMarkdown = fileType === "md" || fileType === "markdown" || /^#{1,4}\s/m.test(text) || text.includes("```");

  // 1. Normalize line breaks and clean existing raw tags
  let cleanText = text
    .replace(/<p[^>]*>/gi, "\n\n")
    .replace(/<\/p>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n");

  const unmergedLines = cleanText.split("\n");
  const rawLines = [];

  for (let i = 0; i < unmergedLines.length; i++) {
    const current = unmergedLines[i].trim();
    const next = unmergedLines[i + 1] ? unmergedLines[i + 1].trim() : "";

    if (
      !isMarkdown &&
      /^(let|const|var|function|class|import|export)$/i.test(current) &&
      next &&
      !next.startsWith("```") &&
      !/^(📙|🟢|📘|📕|⚡|🧠|💡|#|\d+\.|>|\|)/.test(next)
    ) {
      rawLines.push(`${current} ${next}`);
      i++;
    } else {
      rawLines.push(unmergedLines[i]);
    }
  }

  let htmlResult = "";
  let inCodeBlock = false;
  let codeBuffer = [];
  let detectedCodeLang = "javascript";
  let listType = null; // null | "ul" | "ol"
  let inTable = false;
  let tableRows = [];
  let autoCodeBuffer = [];

  const closeList = () => {
    if (listType) {
      htmlResult += `</${listType}>`;
      listType = null;
    }
  };

  const flushAutoCodeBuffer = () => {
    if (autoCodeBuffer.length > 0) {
      const codeText = autoCodeBuffer
        .join("\n")
        .replace(/;(?=\s*(?:const|let|var|console|function|class|if|while|for|return|import|export)\b)/g, ";\n")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      htmlResult += `<pre class="studyflow-code-block" data-lang="javascript"><code>${codeText}</code></pre>`;
      autoCodeBuffer = [];
    }
  };

  const flushTable = () => {
    if (tableRows.length > 0) {
      const validRows = tableRows.filter(r => !/^[|\s-:]+$/.test(r));
      if (validRows.length > 0) {
        let tableHtml = `<div class="my-6 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D121F] shadow-md"><table class="w-full text-left text-sm text-slate-700 dark:text-slate-300 border-collapse">`;
        validRows.forEach((rowStr, rowIndex) => {
          const cells = rowStr.split("|").slice(1, -1).map(c => c.trim());
          if (cells.length === 0) return;
          
          if (rowIndex === 0) {
            tableHtml += `<thead class="bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold border-b border-slate-200 dark:border-slate-800"><tr>`;
            cells.forEach(cell => {
              tableHtml += `<th class="px-4 py-3 font-semibold">${applyInlineFormatting(cell)}</th>`;
            });
            tableHtml += `</tr></thead><tbody>`;
          } else {
            tableHtml += `<tr class="border-b border-slate-100 dark:border-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">`;
            cells.forEach(cell => {
              tableHtml += `<td class="px-4 py-3">${applyInlineFormatting(cell)}</td>`;
            });
            tableHtml += `</tr>`;
          }
        });
        tableHtml += `</tbody></table></div>`;
        htmlResult += tableHtml;
      }
      tableRows = [];
    }
    inTable = false;
  };

  rawLines.forEach((line) => {
    const trimmed = line.trim();

    // Markdown Table Check
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      flushAutoCodeBuffer();
      closeList();
      inTable = true;
      tableRows.push(trimmed);
      return;
    } else if (inTable) {
      flushTable();
    }

    // Markdown Code Fence (```lang)
    if (trimmed.startsWith("```")) {
      flushAutoCodeBuffer();
      if (inCodeBlock) {
        const codeText = codeBuffer.join("\n").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        htmlResult += `<pre class="studyflow-code-block" data-lang="${detectedCodeLang}"><code>${codeText}</code></pre>`;
        codeBuffer = [];
        inCodeBlock = false;
      } else {
        closeList();
        const langMatch = trimmed.replace(/^```/, "").trim();
        detectedCodeLang = langMatch || "javascript";
        inCodeBlock = true;
      }
      return;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      return;
    }

    if (!trimmed) {
      flushAutoCodeBuffer();
      closeList();
      return;
    }

    // Horizontal Rule (---, ***, ___)
    if (/^(---|[*]{3,}|_{3,})$/.test(trimmed)) {
      flushAutoCodeBuffer();
      closeList();
      htmlResult += `<hr class="my-8 border-slate-200 dark:border-slate-800/80 border-t" />`;
      return;
    }

    // Blockquote / Notion Callout (> Note)
    if (trimmed.startsWith(">")) {
      flushAutoCodeBuffer();
      closeList();
      const quoteText = trimmed.replace(/^>\s*/, "");
      htmlResult += `<blockquote class="my-4 p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border-l-4 border-indigo-500 text-slate-800 dark:text-slate-200 text-sm leading-relaxed shadow-sm flex items-start gap-3"><span class="text-indigo-500 dark:text-indigo-400 text-lg leading-none shrink-0">💡</span><div class="flex-1 min-w-0">${applyInlineFormatting(quoteText)}</div></blockquote>`;
      return;
    }

    // Check if line is a strict standalone code line (ONLY for non-markdown raw text documents)
    if (!isMarkdown && !listType && isExecutableCodeLine(line)) {
      autoCodeBuffer.push(line);
      return;
    }

    flushAutoCodeBuffer();

    // 1. Headings (Markdown # H1, ## H2, ### H3, #### H4) & Custom Emojis
    if (trimmed.startsWith("# ")) {
      closeList();
      const title = trimmed.replace(/^#\s+/, "");
      htmlResult += `<h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-8 mb-4 border-b border-slate-200 dark:border-slate-800 pb-3 tracking-tight">${applyInlineFormatting(title)}</h1>`;
      return;
    }

    if (trimmed.startsWith("## ")) {
      closeList();
      const title = trimmed.replace(/^##\s+/, "");
      htmlResult += `<h2 class="text-xl sm:text-2xl font-bold text-indigo-600 dark:text-indigo-300 mt-7 mb-3 tracking-tight flex items-center gap-2.5"><span class="w-2.5 h-2.5 rounded-full bg-indigo-500 inline-block shadow-sm"></span> ${applyInlineFormatting(title)}</h2>`;
      return;
    }

    if (trimmed.startsWith("### ")) {
      closeList();
      const title = trimmed.replace(/^###\s+/, "");
      htmlResult += `<h3 class="text-lg sm:text-xl font-bold text-purple-600 dark:text-purple-300 mt-6 mb-2 tracking-tight flex items-center gap-2"><span class="text-purple-500 dark:text-purple-400">❖</span> ${applyInlineFormatting(title)}</h3>`;
      return;
    }

    if (trimmed.startsWith("#### ")) {
      closeList();
      const title = trimmed.replace(/^####\s+/, "");
      htmlResult += `<h4 class="text-base font-semibold text-slate-800 dark:text-slate-200 mt-4 mb-2 tracking-tight">${applyInlineFormatting(title)}</h4>`;
      return;
    }

    // Hero Emoji Main Header (📙 4. JavaScript...)
    if (/^(📙|🟢|📘|📕|⚡|🧠|💡)/.test(trimmed)) {
      closeList();
      const title = trimmed.replace(/^[📙🟢📘📕⚡🧠💡]\s*/, "");
      htmlResult += `<h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-8 mb-4 border-b border-slate-200 dark:border-slate-800 pb-3 tracking-tight">${applyInlineFormatting(title)}</h2>`;
      return;
    }

    // Numbered Section Topic Title (e.g. 1. Introduction)
    if (!isMarkdown && /^\d+\.\s+/.test(trimmed) && trimmed.length < 90) {
      closeList();
      htmlResult += `<h3 class="text-lg sm:text-xl font-bold text-indigo-600 dark:text-indigo-300 mt-7 mb-3 tracking-tight flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-indigo-500 inline-block"></span> ${applyInlineFormatting(trimmed)}</h3>`;
      return;
    }

    // Task Checkboxes (- [ ] or - [x])
    if (/^-\s*\[([ xX])\]\s+/.test(trimmed)) {
      if (listType !== "ul") {
        closeList();
        htmlResult += `<ul class="space-y-2 my-3 text-slate-700 dark:text-slate-300 text-sm pl-2">`;
        listType = "ul";
      }
      const isChecked = /^-\s*\[[xX]\]\s+/.test(trimmed);
      const itemText = trimmed.replace(/^-\s*\[([ xX])\]\s+/, "");
      if (isChecked) {
        htmlResult += `<li class="flex items-center gap-2.5 text-slate-400 dark:text-slate-500 line-through"><span class="w-4 h-4 rounded bg-indigo-600 border border-indigo-500 flex items-center justify-center text-white text-[10px] font-bold shadow-sm">✓</span> ${applyInlineFormatting(itemText)}</li>`;
      } else {
        htmlResult += `<li class="flex items-center gap-2.5 text-slate-700 dark:text-slate-300"><span class="w-4 h-4 rounded border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800/80 inline-block"></span> ${applyInlineFormatting(itemText)}</li>`;
      }
      return;
    }

    // Sub-headers & Definitions
    if (
      !isMarkdown && (
        /^(Definition|Why\s+JavaScript\?|JavaScript\s*कुठे\s*वापरतो\?|Why\s+Runtime\?|Summary)/i.test(trimmed) ||
        (trimmed.length < 50 && trimmed.endsWith(":") && !trimmed.includes("."))
      )
    ) {
      closeList();
      htmlResult += `<h4 class="text-sm font-bold text-purple-600 dark:text-purple-300 uppercase tracking-wider mt-6 mb-2 flex items-center gap-1.5"><span class="text-purple-500 dark:text-purple-400">❖</span> ${applyInlineFormatting(trimmed)}</h4>`;
      return;
    }

    // Language Badges (English / Marathi)
    if (/^English$/i.test(trimmed)) {
      closeList();
      htmlResult += `<div class="my-2"><span class="inline-flex items-center gap-1.5 bg-indigo-100 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-sm">🇬🇧 English</span></div>`;
      return;
    }

    if (/^Marathi$/i.test(trimmed)) {
      closeList();
      htmlResult += `<div class="my-2"><span class="inline-flex items-center gap-1.5 bg-purple-100 dark:bg-purple-950/80 border border-purple-200 dark:border-purple-500/30 text-purple-700 dark:text-purple-300 text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-sm">🇮🇳 Marathi</span></div>`;
      return;
    }

    // Flow Diagram Mappings (↓ Down Flows)
    if (trimmed.includes("↓") || trimmed.includes("⬇")) {
      closeList();
      const steps = trimmed
        .split(/↓|⬇/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (steps.length > 0) {
        const stepsHtml = steps
          .map((s) => `<div class="px-3 py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-semibold inline-block shadow-sm">${applyInlineFormatting(s)}</div>`)
          .join('<div class="text-indigo-600 dark:text-indigo-400 font-bold text-xs my-1 pl-3 flex items-center gap-1.5"><span class="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-xs">↓</span></div>');
        htmlResult += `<div class="my-4 p-4 bg-slate-50 dark:bg-[#0D121F] border border-slate-200 dark:border-dark-border rounded-2xl flex flex-col items-start gap-1.5">${stepsHtml}</div>`;
      } else {
        htmlResult += `<div class="my-2.5 pl-4 flex items-center"><div class="w-7 h-7 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 text-xs font-bold flex items-center justify-center shadow-sm">↓</div></div>`;
      }
      return;
    }

    // Flow Diagram Mappings (→ or standalone -> without inline code)
    if (trimmed.includes("→") || (trimmed.includes("->") && !trimmed.includes("`") && trimmed.length < 180)) {
      closeList();
      const steps = trimmed
        .split(/→|->/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (steps.length > 0) {
        const stepsHtml = steps
          .map((s) => `<span class="px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-semibold">${applyInlineFormatting(s)}</span>`)
          .join('<span class="text-indigo-600 dark:text-indigo-400 font-bold text-xs mx-1">→</span>');
        htmlResult += `<div class="my-3 p-3.5 bg-slate-50 dark:bg-[#0D121F] border border-slate-200 dark:border-dark-border rounded-xl font-mono text-xs text-indigo-700 dark:text-indigo-300 flex flex-wrap items-center gap-1.5">${stepsHtml}</div>`;
      } else {
        htmlResult += `<div class="inline-flex items-center justify-center my-2 text-indigo-600 dark:text-indigo-400 font-bold text-sm">→</div>`;
      }
      return;
    }

    // Ordered Lists (1., 2., 3.)
    if (/^\d+\.\s+/.test(trimmed)) {
      if (listType !== "ol") {
        closeList();
        htmlResult += `<ol class="list-decimal list-inside space-y-2 my-3 text-slate-700 dark:text-slate-300 text-sm pl-2">`;
        listType = "ol";
      }
      const itemText = trimmed.replace(/^\d+\.\s+/, "");
      htmlResult += `<li class="leading-relaxed">${applyInlineFormatting(itemText)}</li>`;
      return;
    }

    // Bullet Lists (•, ▪, -, *)
    if (/^(•|▪|-|\*)\s+/.test(trimmed)) {
      if (listType !== "ul") {
        closeList();
        htmlResult += `<ul class="list-disc list-inside space-y-2 my-3 text-slate-700 dark:text-slate-300 text-sm pl-2">`;
        listType = "ul";
      }
      const itemText = trimmed.replace(/^(•|▪|-|\*)\s+/, "");
      htmlResult += `<li class="leading-relaxed">${applyInlineFormatting(itemText)}</li>`;
      return;
    }

    closeList();

    // Regular Text Paragraphs
    htmlResult += `<p class="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 my-3 font-sans">${applyInlineFormatting(trimmed)}</p>`;
  });

  flushAutoCodeBuffer();
  flushTable();
  closeList();
  if (inCodeBlock && codeBuffer.length > 0) {
    const codeText = codeBuffer.join("\n").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    htmlResult += `<pre class="studyflow-code-block" data-lang="${detectedCodeLang}"><code>${codeText}</code></pre>`;
  }

  return htmlResult;
};

export const processUploadedDocument = async (filePath, fileType, options = {}) => {
  try {
    const {
      formatPreset = "preserve_editorial",
      customFormatPrompt = "",
      title = "Study Document",
      rawSourceTextOverride = ""
    } = options;

    let rawText = rawSourceTextOverride || "";
    let totalPages = 1;

    if (!rawText) {
      if (fileType === "docx") {
        // Prefer convertToHtml so Word headings, tables, bold, and lists are preserved cleanly
        const htmlRes = await mammoth.convertToHtml({ path: filePath });
        const convertedMd = convertHtmlToCanonicalMarkdown(htmlRes.value || "");
        if (convertedMd && convertedMd.length > 20) {
          rawText = convertedMd;
        } else {
          const rawResult = await mammoth.extractRawText({ path: filePath });
          rawText = rawResult.value || "";
        }
        const words = rawText.split(/\s+/).filter(Boolean).length;
        totalPages = Math.max(1, Math.ceil(words / 120));
      } else if (fileType === "pdf") {
        const dataBuffer = fs.readFileSync(filePath);
        const data = await pdfParse(dataBuffer);
        rawText = repairPdfLineBreaks(data.text || "");
        totalPages = data.numpages || 1;
      } else if (fileType === "txt" || fileType === "md") {
        rawText = fs.readFileSync(filePath, "utf-8");
        const words = rawText.split(/\s+/).filter(Boolean).length;
        totalPages = Math.max(1, Math.ceil(words / 120));
      } else {
        rawText = "Document uploaded successfully.";
        totalPages = 1;
      }
    } else {
      const words = rawText.split(/\s+/).filter(Boolean).length;
      totalPages = Math.max(1, Math.ceil(words / 120));
    }

    // Apply chosen Format Preset / Custom Prompt (strictly deterministic for preserve_editorial)
    const canonicalText = await normalizeWithFormatPrompt(rawText, {
      preset: formatPreset,
      customPrompt: customFormatPrompt,
      title
    });

    // Generate Notion/Linear Style Editorial Technical Docs HTML
    const formattedHtml = transformToNotionStyleHtml(canonicalText, formatPreset === "preserve_editorial" ? fileType : "md");

    // Optionally generate study pack (summary, key points, flashcards) when requested
    let studyPack = null;
    if (formatPreset === "study_flashcards") {
      studyPack = await generateDocumentStudyPack(canonicalText, title);
    }

    // Generate Table of Contents with levels for Markdown & text docs
    const lines = canonicalText.split("\n").filter((line) => line.trim().length > 0);
    const toc = [];

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      let level = 1;
      let headingTitle = "";

      if (trimmed.startsWith("# ")) {
        level = 1;
        headingTitle = trimmed.replace(/^#\s+/, "");
      } else if (trimmed.startsWith("## ")) {
        level = 2;
        headingTitle = trimmed.replace(/^##\s+/, "");
      } else if (trimmed.startsWith("### ")) {
        level = 3;
        headingTitle = trimmed.replace(/^###\s+/, "");
      } else if (
        /^(📙|🟢|📘|📕|⚡|🧠|💡)/.test(trimmed) ||
        (/^\d+\.\s+/.test(trimmed) && trimmed.length < 60)
      ) {
        level = 1;
        headingTitle = trimmed.replace(/^[#📙🟢📘📕⚡🧠💡\d+.]\s*/, "");
      }

      if (headingTitle) {
        toc.push({
          title: headingTitle.slice(0, 45),
          pageNumber: Math.min(totalPages, Math.floor((index / lines.length) * totalPages) + 1),
          level
        });
      }
    });

    if (toc.length === 0) {
      for (let i = 1; i <= Math.min(totalPages, 5); i++) {
        toc.push({ title: `Section ${i}`, pageNumber: i, level: 1 });
      }
    }

    return {
      rawSourceText: rawText,
      canonicalText,
      extractedText: formattedHtml,
      totalPages,
      toc,
      studyPack
    };
  } catch (error) {
    console.error("[Document Processor Error]:", error);
    return {
      rawSourceText: "",
      canonicalText: "",
      extractedText: "<p class='text-slate-400'>Failed to format document content.</p>",
      totalPages: 1,
      toc: [{ title: "Document Overview", pageNumber: 1, level: 1 }],
      studyPack: null
    };
  }
};

