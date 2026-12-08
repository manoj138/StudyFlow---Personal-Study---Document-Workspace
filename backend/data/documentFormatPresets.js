export const FILE_TYPE_FORMAT_PROMPTS = {
  md: {
    fileType: "md",
    label: "Markdown (.md)",
    extension: ".md",
    parserRules: [
      "Uses # (Main Title), ## (Topic), ### (Subtopic), #### (Detail) for Table of Contents.",
      "Wrap ALL code inside fenced ```lang blocks (e.g. ```javascript). Never mix Marathi text inside code fences.",
      "Use | Col | Col | tables, > Note: callouts, - bullets, **bold**, and `inline code`.",
      "Put English and Marathi on their own lines above explanations for automatic language badges."
    ],
    defaultPrompt: `Generate study notes as a clean Markdown (.md) file following these EXACT StudyFlow formatting rules:

1. HEADINGS (for Table of Contents):
   - Use # for the Main Title
   - Use ## for Major Topics
   - Use ### for Subtopics
   - Use #### for Minor Details

2. CODE BLOCKS (Strict):
   - Wrap EVERY code snippet inside fenced code blocks with language tags:
     \`\`\`javascript
     // code here
     \`\`\`
   - NEVER put Marathi/Hindi text or plain prose inside \`\`\` code blocks.
   - Use \`backticks\` for inline identifiers, hooks, methods, and filenames.

3. BILINGUAL & CALLOUTS:
   - If giving English + Marathi explanations, write standalone label lines:
     English
     (clear technical explanation)

     Marathi
     (simple Marathi explanation)
   - Use > Note: ... for key definitions, warnings, or interview tips.

4. TABLES, FLOWS & LISTS:
   - Use valid Markdown pipe tables (| Feature | Use Case |) with separator row (| --- | --- |).
   - Use - for bullet lists and 1. 2. 3. for ordered steps.
   - For process flows, put steps on one line separated by → (e.g. Request → Middleware → Controller → DB).

5. OUTPUT RULE:
   - Return raw Markdown content ready to save directly as a .md file. Do NOT wrap the entire document inside \`\`\`markdown fences.`
  },

  txt: {
    fileType: "txt",
    label: "Plain Text (.txt)",
    extension: ".txt",
    parserRules: [
      "Numbered headings like '1. Topic Title' (< 90 chars) or emoji headers (📙, ⚡, 🧠) create TOC sections.",
      "Short lines ending with ':' (< 50 chars, no period) like 'Definition:' render as subheaders.",
      "Standalone 'English' and 'Marathi' lines automatically render language badges.",
      "Standalone valid JS lines or fenced ``` blocks render as interactive runnable CodeBlocks; → / ↓ lines render flow pills."
    ],
    defaultPrompt: `Generate study notes formatted for a Plain Text (.txt) file matching StudyFlow's exact text parser rules:

1. SECTION HEADINGS:
   - Start major chapters with: 📙 1. Topic Name
   - Start numbered sub-topics on their own short line (< 80 characters): 1. Topic Title
   - For sub-headers, end a short line (< 45 characters, no period) with a colon:
     Definition:
     Why Use It:
     Summary:

2. LANGUAGE BADGES:
   - Place the word English on its own line before English explanation, and Marathi on its own line before Marathi explanation:
     English
     Explanation here...

     Marathi
     मराठी स्पष्टीकरण येथे...

3. CODE EXAMPLES (Important):
   - Either wrap multi-line code inside \`\`\`javascript ... \`\`\` fences, OR write clean standalone JS statements on separate lines.
   - NEVER mix Marathi text or prose sentences into code lines.
   - Keep every keyword (const, let, function) on the same line as its declaration.

4. FLOWS & BULLETS:
   - Write architecture/execution flows on a single line using → (e.g. Client → Express Route → Controller → MongoDB).
   - Use - or • for bullet points.

5. NO EXTRA HTML:
   - Keep clean plain text with blank lines between sections. Ready to save directly as .txt.`
  },

  docx: {
    fileType: "docx",
    label: "Word Document (.docx)",
    extension: ".docx",
    parserRules: [
      "Real Word Heading 1, Heading 2, Heading 3 styles are preserved via mammoth.convertToHtml() into TOC sections.",
      "Real Word Tables and Word Bullet/Numbered lists are automatically converted cleanly.",
      "Use **Bold**, Italic, and separate paragraphs for code blocks — never use spaces/tabs to draw fake tables.",
      "Keep code blocks in clean monospace/fenced paragraphs separated from Marathi/English explanations."
    ],
    defaultPrompt: `Create structured study notes designed to be pasted into Microsoft Word / Google Docs and exported as .docx for StudyFlow:

1. REAL WORD HEADING STYLES (Required):
   - Use actual Heading 1 for the Document Title.
   - Use Heading 2 for Major Topics.
   - Use Heading 3 for Subtopics.
   - (Do NOT just make normal text bold/big — apply real Heading 1 / 2 / 3 styles so StudyFlow builds the Table of Contents accurately.)

2. REAL TABLES & LISTS:
   - Use real Word Tables for comparisons (never draw ASCII tables with spaces or pipes).
   - Use real Word Bulleted Lists and Numbered Lists.

3. CODE SNIPPETS:
   - Keep code examples in separate clean blocks (or \`\`\`javascript ... \`\`\` fenced paragraphs) with each statement on its own line.
   - NEVER combine Marathi/Hindi explanation inside the same paragraph as code.

4. BILINGUAL & CALLOUTS:
   - Place English on its own paragraph before English explanation, and Marathi on its own paragraph before Marathi explanation.
   - Highlight key takeaways with a clean "Note:" callout paragraph.

5. CLEAN STRUCTURE:
   - Single-column layout only. No text boxes, floating shapes, or multi-column layouts.`
  },

  pdf: {
    fileType: "pdf",
    label: "PDF Document (.pdf)",
    extension: ".pdf",
    parserRules: [
      "Single-column layout only — 2-column PDFs merge text horizontally during extraction.",
      "Keep headings short on their own line (## Topic or 1. Topic) so PDF line-repair doesn't merge them into paragraphs.",
      "Keep code snippets short and inside fenced ``` blocks so syntax doesn't break across PDF line wraps.",
      "Avoid wide multi-column tables that split across pages; use compact tables or bullet comparisons."
    ],
    defaultPrompt: `Generate study notes formatted cleanly for exporting to a PDF (.pdf) file that parses accurately in StudyFlow:

1. STRICT SINGLE-COLUMN LAYOUT:
   - Use single-column layout ONLY (never 2-column magazine layouts, sidebars, or floating callout boxes).

2. CLEAR HEADINGS ON OWN LINES:
   - Write headings as short standalone lines with blank lines before and after:
     # Main Title
     ## 1. Major Topic
     ### Subtopic Name
   - Never let a heading wrap across 2 lines or sit inline with body text.

3. CODE SNIPPETS (PDF-Safe):
   - Keep code lines under 75 characters so PDF export never wraps a single code line mid-statement.
   - Wrap code inside \`\`\`javascript ... \`\`\` fences.
   - Leave a blank line before and after every code block.

4. TABLES & LISTS:
   - Prefer clean bullet comparisons (- Term: explanation) or compact 2–3 column tables that fit on one page without splitting rows.
   - Avoid decorative headers/footers with page numbers inside the body text.

5. BILINGUAL LABELS:
   - Put English and Marathi on their own standalone lines above their paragraphs.`
  }
};

export const VALID_FILE_TYPES = ["md", "txt", "docx", "pdf"];

export const CANONICAL_AUTHORING_PROMPT = FILE_TYPE_FORMAT_PROMPTS.md.defaultPrompt;

export const DOCUMENT_FORMAT_PRESETS = [
  {
    id: "preserve_editorial",
    label: "Strict Preserve (Exact Content)",
    description:
      "100% deterministic formatting. Preserves every word, keeps Word headings/tables, and repairs broken PDF lines.",
    usesAi: false,
    promptTemplate: ""
  },
  {
    id: "clean_structured",
    label: "Clean & Repair Structure",
    description:
      "Normalizes messy PDF/TXT/DOCX notes into uniform headings, tables, callouts, and fenced code blocks.",
    usesAi: true,
    promptTemplate: FILE_TYPE_FORMAT_PROMPTS.md.defaultPrompt
  },
  {
    id: "study_flashcards",
    label: "Structured Notes + Flashcards",
    description:
      "Formats notes cleanly AND generates Quick Summary, Key Points, and Revision Flashcards.",
    usesAi: true,
    promptTemplate: FILE_TYPE_FORMAT_PROMPTS.md.defaultPrompt
  }
];
