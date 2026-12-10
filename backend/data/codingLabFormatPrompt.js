export const CODING_LAB_PARSER_RULES = [
  "Start every task with ## 1. Task Title (numbered or plain H2 heading).",
  "Optional metadata lines right below the heading: Mode: write_scratch | bug_hunt | fill_logic, Difficulty: easy | medium | hard, Hints: tip 1 | tip 2.",
  "Write clear problem text under English: and Marathi: labels (or normal paragraph).",
  "Include ### Starter (```javascript or ```typescript) and ### Solution (```javascript or ```typescript).",
  "### Tests block is OPTIONAL — if omitted, StudyFlow auto-generates safe structural & completion checks so 400–500 tasks import in under 1 second!"
];

export const CODING_LAB_FORMAT_PROMPT = `Generate coding practice tasks as a clean Markdown (.md) file for StudyFlow Coding Lab.
Follow this EXACT format so StudyFlow's deterministic parser imports all tasks cleanly:

# Stack: Your Stack Name (e.g. JavaScript Mastery / React Hooks / Express APIs)

## 1. Implement debounce(fn, delay)
Mode: write_scratch
Difficulty: medium
English: Write a debounce function that delays executing fn until delay ms pass since the last call.
Marathi: शेवटच्या call नंतर delay ms होईपर्यंत fn थांबवून ठेवणारा debounce function हाताने लिहा.
Hints: Keep timerId in closure | Call clearTimeout(timerId) before setTimeout

### Starter
\`\`\`javascript
function debounce(fn, delay = 300) {
  // Write your code manually here

}
\`\`\`

### Solution
\`\`\`javascript
function debounce(fn, delay = 300) {
  let timerId = null;
  return function (...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn.apply(this, args), delay);
  };
}
\`\`\`

### Tests
\`\`\`javascript
[
  {
    name: "Runs only once after rapid calls",
    run: async () => {
      let count = 0;
      const fn = debounce(() => { count++; }, 30);
      fn(); fn(); fn();
      await wait(60);
      assert.strictEqual(count, 1);
    }
  }
]
\`\`\`

---

RULES FOR GENERATING 50 TO 500 TASKS:
1. Use real, everyday MERN syntax (normal functions, async/await, Express (req, res, next), Mongoose findOneAndUpdate, React hooks/reducers — NO complex wrapper boilerplate).
2. Always wrap code inside \`\`\`javascript or \`\`\`typescript fences under ### Starter and ### Solution.
3. Keep each task self-contained (do not use external npm imports like 'lodash' inside Starter/Solution; for Express/JWT/Mongoose tasks, you may directly use req, res, next, jwt, AppError, or Model parameters).
4. Separate each task cleanly with ## N. Task Title.
5. ### Tests is optional (if included, return a JS array of { name, run: async () => { assert.strictEqual(...); } }).
6. Output raw Markdown directly without wrapping the whole file in \`\`\`markdown fences.`;
