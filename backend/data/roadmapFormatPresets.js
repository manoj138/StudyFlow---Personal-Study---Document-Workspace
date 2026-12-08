export const ROADMAP_VALID_FILE_TYPES = ["md", "txt", "docx", "pdf"];

export const ROADMAP_FILE_TYPE_FORMAT_PROMPTS = {
  md: {
    fileType: "md",
    label: "Markdown (.md)",
    extension: ".md",
    parserRules: [
      "First '# Title' line becomes the Roadmap Title; first '> Subtitle — Tagline' line sets Subtitle & Tagline.",
      "Define tracks via Overview Table ('| 1 | Track Name | 1-5 | #3B82F6 |') or '## 🎯 Track 1: Topic — Days 1–5' headings.",
      "Requires at least 2 day headers matching '### Day N: Title' (or 'Day N: Title' / 'Day N - Title').",
      "Every subtask under a day MUST start with '- ', '* ', or '+ ' (table rows '|' and dividers '---' are ignored)."
    ],
    defaultPrompt: `Generate a structured day-by-day Study Challenge Roadmap as a clean Markdown (.md) file matching StudyFlow's exact Roadmap parser rules:

1. HEADER & METADATA:
   - Line 1: Start with a single # Heading for the Roadmap Title (e.g. # 30-Day Full-Stack & DSA Challenge).
   - Line 2: Add a blockquote tagline/subtitle: > Focused Daily Plan — Learn • Build • Master

2. TRACKS / PHASES (Choose ONE or BOTH):
   - Track Overview Pipe Table:
     | Track | Topic | Days | Color |
     | --- | --- | --- | --- |
     | 1 | JavaScript Deep Dive | 1-7 | #EAB308 |
     | 2 | Backend & Databases | 8-15 | #3B82F6 |
   - And/Or Section Headings before each phase:
     ## 🚀 Track 1: JavaScript Deep Dive — Days 1–7

3. DAY HEADERS (Strict — Minimum 2 Days Required):
   - Use '### Day N: Clear Day Title' on its own line (e.g. ### Day 1: Event Loop, Closures & Promises).
   - Keep day numbers sequential (Day 1, Day 2, Day 3...).

4. DAILY SUBTASKS (Strict):
   - Directly beneath each Day header, list 3 to 6 actionable checklist items starting with '- ':
     - Study Closures & Lexical Scope with 2 code examples
     - Solve 3 medium async/await coding problems
     - Build a mini debounce utility function
   - Do NOT put subtasks inside Markdown tables (| ... |) or numbered 1. 2. lists — always use '- ' bullets.

5. OUTPUT RULE:
   - Return raw Markdown content ready to save directly as a .md file. Do NOT wrap the entire response inside \`\`\`markdown fences.`
  },

  txt: {
    fileType: "txt",
    label: "Plain Text (.txt)",
    extension: ".txt",
    parserRules: [
      "First '# Title' line sets the Roadmap Title; '> Subtitle — Tagline' sets the header tagline.",
      "Include '## Track 1: Name — Days 1–5' lines (optional hex color '#3B82F6' within 5 lines) to group days into colored tracks.",
      "Each day MUST start on its own line as 'Day 1: Topic Title' (at least 2 days required for deterministic parsing).",
      "Keep every subtask on a single line starting with '- ' (never wrap a task across multiple lines without '- ')."
    ],
    defaultPrompt: `Generate a day-by-day Study Challenge Roadmap formatted as a Plain Text (.txt) file matching StudyFlow's exact Roadmap parser rules:

1. ROADMAP TITLE & SUBTITLE:
   - First line: # <Roadmap Title>
   - Second line: > <Subtitle> — <Short Tagline>

2. TRACK / PHASE SECTIONS (Optional but recommended):
   - Before each group of days, put a track line like:
     ## Track 1: Core Foundations — Days 1-7
     Color: #3B82F6

3. DAY HEADERS (Strict):
   - Start every day on a new line in this exact format:
     Day 1: Topic Title Here
     Day 2: Next Topic Title Here
   - Never break a Day header across two lines.

4. SUBTASKS UNDER EACH DAY (Strict):
   - Put each task on its own single line starting with a hyphen and space ('- '):
     - Read core concepts and write summary notes
     - Practice 3 hands-on exercises
     - Revise key interview questions
   - Leave one blank line between days for readability.

5. PLAIN TEXT RULE:
   - No HTML tags, no multi-column ASCII art, and no Markdown wrapper fences. Ready to save directly as .txt.`
  },

  docx: {
    fileType: "docx",
    label: "Word Document (.docx)",
    extension: ".docx",
    parserRules: [
      "Challenge parser reads .docx using mammoth.extractRawText() (raw text extraction).",
      "Word auto-formatted bullets may strip literal '- ' characters; keep literal '- ' prefixes for every subtask.",
      "Use single-column paragraphs — avoid placing Days or Tasks inside Word Tables (table cells split lines unpredictably).",
      "Start the document with '# Roadmap Title' and write 'Day N: Topic Title' on its own single paragraph."
    ],
    defaultPrompt: `Generate a structured Study Challenge Roadmap ready to paste into Microsoft Word / Google Docs and export as .docx for StudyFlow:

1. RAW-TEXT COMPATIBLE HEADER:
   - First paragraph: # <Roadmap Title>
   - Second paragraph: > <Subtitle> — <Tagline>

2. TRACK / PHASE LINES:
   - Write each phase header clearly on its own paragraph:
     ## Track 1: Phase Name — Days 1-7

3. DAY HEADERS (Own Paragraph Each):
   - Write every day on its own clean paragraph using this exact prefix:
     ### Day 1: Topic Title
     ### Day 2: Next Topic Title

4. SUBTASKS (Important for .docx Raw Text Extraction):
   - Type literal hyphen + space ('- ') at the start of every task line instead of relying only on automatic Word bullet symbols (so StudyFlow's mammoth raw-text extractor preserves every task):
     - Task 1 description on one line
     - Task 2 description on one line
     - Task 3 description on one line

5. LAYOUT RESTRICTIONS:
   - Single-column layout only.
   - Do NOT put the daily schedule inside a Word Table, Text Box, or Multi-column layout.`
  },

  pdf: {
    fileType: "pdf",
    label: "PDF Document (.pdf)",
    extension: ".pdf",
    parserRules: [
      "Challenge parser reads .pdf via pdf-parse text extraction — multi-column PDFs scramble day & task order.",
      "Avoid repeating page headers/footers, watermarks, or page numbers inside day blocks.",
      "Keep 'Day N: Title' concise (< 80 chars) so pdf-parse never splits the day header across two lines.",
      "Prefix every task with literal '- ' and keep each task short enough to avoid confusing line breaks."
    ],
    defaultPrompt: `Generate a clean, single-column Study Challenge Roadmap ready to export to PDF (.pdf) for StudyFlow:

1. HEADER BLOCK:
   - Top line: # <Roadmap Title>
   - Tagline line: > <Subtitle> — <Tagline>

2. TRACK / PHASE MARKERS:
   - Use clean single-line track headers:
     ## Track 1: Track Name — Days 1-7

3. DAY BLOCKS (PDF Extraction Safe):
   - Keep each day title concise (< 75 characters) so PDF line-wrapping never splits a Day header:
     Day 1: Short Clear Topic Title
     Day 2: Short Clear Topic Title

4. TASK BULLETS (PDF Safe):
   - Start every task with a literal hyphen and space ('- ') and keep each task concise (< 95 characters) on one line:
     - Review core topic documentation
     - Complete 2 coding/practical tasks
     - Summarize key takeaways in notes

5. STRICT PDF EXPORT RULES:
   - Single-column page layout ONLY (never 2-column or Kanban card grids).
   - Turn OFF repeating page headers, footers, page numbers, and sidebars when exporting to PDF.
   - Avoid putting tasks inside grid boxes or tables.`
  }
};
