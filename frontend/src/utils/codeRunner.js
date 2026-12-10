/**
 * Safe Browser Sandboxed Execution Engine for StudyFlow
 * Executes JavaScript / TypeScript snippets and Coding Lab test suites
 * inside an isolated Web Worker blob with timeout protection.
 */

export const executeJavaScript = (code, timeoutMs = 3000) => {
  return new Promise((resolve) => {
    if (!code || typeof code !== "string") {
      return resolve({
        logs: [],
        error: "No executable code provided.",
        executionTimeMs: 0
      });
    }

    const startTime = performance.now();

    let processedCode = code;
    processedCode = processedCode.replace(/(return\s*)<([a-zA-Z0-9]+)([^>]*)>([\s\S]*?)<\/\2>/g, '$1"$4"');

    const workerScript = `
      self.onmessage = function(e) {
        const userCode = e.data;
        const logs = [];

        function formatArg(arg) {
          if (arg === undefined) return "undefined";
          if (arg === null) return "null";
          if (typeof arg === "object") {
            try {
              return JSON.stringify(arg, null, 2);
            } catch (err) {
              return String(arg);
            }
          }
          return String(arg);
        }

        console.log = function(...args) {
          logs.push({ type: "log", text: args.map(formatArg).join(" ") });
        };
        console.warn = function(...args) {
          logs.push({ type: "warn", text: args.map(formatArg).join(" ") });
        };
        console.error = function(...args) {
          logs.push({ type: "error", text: args.map(formatArg).join(" ") });
        };

        try {
          const result = eval(userCode);
          self.postMessage({
            success: true,
            logs: logs,
            result: result !== undefined ? formatArg(result) : null
          });
        } catch (error) {
          let errorMsg = error.name + ": " + error.message;
          if (error.message.includes("Unexpected token '<'")) {
            errorMsg += " (Note: Plain JavaScript engine cannot parse raw JSX tags like <h1>.)";
          }
          self.postMessage({
            success: false,
            logs: logs,
            error: errorMsg
          });
        }
      };
    `;

    let workerBlob;
    let blobUrl;
    let worker;
    let timer;

    try {
      workerBlob = new Blob([workerScript], { type: "application/javascript" });
      blobUrl = URL.createObjectURL(workerBlob);
      worker = new Worker(blobUrl);
    } catch {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      return executeInFallbackSandbox(processedCode, startTime, resolve);
    }

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      if (worker) worker.terminate();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };

    timer = setTimeout(() => {
      cleanup();
      const duration = Math.round(performance.now() - startTime);
      resolve({
        logs: [],
        error: "Execution Timed Out (Maximum 3000ms limit reached to prevent infinite loops).",
        executionTimeMs: duration
      });
    }, timeoutMs);

    worker.onmessage = (e) => {
      cleanup();
      const duration = Math.round(performance.now() - startTime);
      const data = e.data;
      resolve({
        logs: data.logs,
        result: data.success ? data.result : null,
        error: data.success ? null : data.error,
        executionTimeMs: duration
      });
    };

    worker.onerror = (err) => {
      cleanup();
      const duration = Math.round(performance.now() - startTime);
      resolve({
        logs: [],
        result: null,
        error: err.message || "Execution Error",
        executionTimeMs: duration
      });
    };

    worker.postMessage(processedCode);
  });
};

function executeInFallbackSandbox(code, startTime, resolve) {
  const logs = [];
  const fakeConsole = {
    log: (...args) => logs.push({ type: "log", text: args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ") }),
    warn: (...args) => logs.push({ type: "warn", text: args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ") }),
    error: (...args) => logs.push({ type: "error", text: args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ") })
  };

  try {
    const runner = new Function("console", code);
    const result = runner(fakeConsole);
    const duration = Math.round(performance.now() - startTime);
    resolve({
      logs,
      result: result !== undefined ? String(result) : null,
      error: null,
      executionTimeMs: duration
    });
  } catch (err) {
    const duration = Math.round(performance.now() - startTime);
    resolve({
      logs,
      result: null,
      error: err.name + ": " + err.message,
      executionTimeMs: duration
    });
  }
}

/**
 * Balanced TypeScript-to-JavaScript Stripper for browser drill execution.
 * Strips interfaces, type aliases, function generics, param/return annotations, and `as Type`.
 */
export function stripTypeScriptSyntax(source = "") {
  if (!source || typeof source !== "string") return "";

  const tokens = [];
  let code = source.replace(
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/g,
    (match) => {
      const idx = tokens.length;
      tokens.push(match);
      return `___STR_TOK_${idx}___`;
    }
  );

  code = code.replace(/(?:^|\n)\s*(?:export\s+)?interface\s+[A-Za-z_$][\w$]*(?:<[^>{}]*>)?(?:\s+extends\s+[^{]+)?\s*\{[\s\S]*?\n\s*\}/g, "\n");
  code = code.replace(/(?:^|\n)\s*(?:export\s+)?type\s+[A-Za-z_$][\w$]*(?:<[^>]*>)?\s*=[^;]+;/g, "\n");

  const findMatching = (str, startIdx, openCh, closeCh) => {
    let depth = 0;
    for (let i = startIdx; i < str.length; i++) {
      if (str[i] === openCh && !(openCh === "<" && str[i + 1] === "=")) {
        if (openCh === "<" || str[i - 1] !== "=") depth++;
      } else if (str[i] === closeCh) {
        if (closeCh === ">" && str[i - 1] === "=") continue;
        depth--;
        if (depth === 0) return i;
      }
    }
    return -1;
  };

  {
    let out = "";
    let i = 0;
    while (i < code.length) {
      const fnMatch = code.slice(i).match(/^(function\s+[A-Za-z_$][\w$]*)\s*</);
      if (fnMatch) {
        const angleIdx = i + fnMatch[0].length - 1;
        const endIdx = findMatching(code, angleIdx, "<", ">");
        if (endIdx !== -1 && /^\s*\(/.test(code.slice(endIdx + 1))) {
          out += fnMatch[1];
          i = endIdx + 1;
          continue;
        }
      }
      out += code[i];
      i++;
    }
    code = out;
  }

  function stripParamColonTypes(paramStr) {
    let out = "";
    let i = 0;
    let parenDepth = 0;
    let braceDepth = 0;
    let bracketDepth = 0;
    let angleDepth = 0;

    while (i < paramStr.length) {
      const ch = paramStr[i];
      if (ch === "(") parenDepth++;
      else if (ch === ")") parenDepth = Math.max(0, parenDepth - 1);
      else if (ch === "{") braceDepth++;
      else if (ch === "}") braceDepth = Math.max(0, braceDepth - 1);
      else if (ch === "[") bracketDepth++;
      else if (ch === "]") bracketDepth = Math.max(0, bracketDepth - 1);
      else if (ch === "<" && paramStr[i + 1] !== "=") angleDepth++;
      else if (ch === ">" && paramStr[i - 1] !== "=") angleDepth = Math.max(0, angleDepth - 1);

      if (ch === ":" && parenDepth === 0 && braceDepth === 0 && bracketDepth === 0 && angleDepth === 0) {
        i++;
        let tParen = 0;
        let tBrace = 0;
        let tBracket = 0;
        let tAngle = 0;
        while (i < paramStr.length) {
          const tc = paramStr[i];
          if (tc === "(") tParen++;
          else if (tc === ")") tParen = Math.max(0, tParen - 1);
          else if (tc === "{") tBrace++;
          else if (tc === "}") tBrace = Math.max(0, tBrace - 1);
          else if (tc === "[") tBracket++;
          else if (tc === "]") tBracket = Math.max(0, tBracket - 1);
          else if (tc === "<" && paramStr[i + 1] !== "=") tAngle++;
          else if (tc === ">" && paramStr[i - 1] !== "=") tAngle = Math.max(0, tAngle - 1);
          else if ((tc === "," || (tc === "=" && paramStr[i + 1] !== ">")) && tParen === 0 && tBrace === 0 && tBracket === 0 && tAngle === 0) {
            break;
          }
          i++;
        }
        continue;
      }

      if (ch === "?" && parenDepth === 0 && braceDepth === 0 && bracketDepth === 0 && angleDepth === 0 && /^\s*[:,=]/.test(paramStr.slice(i + 1))) {
        i++;
        continue;
      }

      out += ch;
      i++;
    }
    return out;
  }

  const scanTypeExprEnd = (str, startIdx, stopAtAssign = false) => {
    let p = 0;
    let b = 0;
    let k = 0;
    let a = 0;
    let i = startIdx;
    while (i < str.length) {
      const ch = str[i];
      if (ch === "(") p++;
      else if (ch === ")") {
        if (p === 0) break;
        p--;
      } else if (ch === "{") {
        if (p === 0 && k === 0 && a === 0) break;
        b++;
      } else if (ch === "}") {
        if (b === 0) break;
        b--;
      } else if (ch === "[") k++;
      else if (ch === "]") {
        if (k === 0) break;
        k--;
      } else if (ch === "<" && str[i + 1] !== "=") {
        a++;
      } else if (ch === ">" && str[i - 1] !== "=") {
        if (a > 0) a--;
      } else if (p === 0 && b === 0 && k === 0 && a === 0) {
        if (ch === "=" && str[i + 1] === ">") {
          // Arrow `=>` can be either part of a function type `(x: T) => R` OR start of arrow body!
          // For return type scanning we stop at `=>` only when not preceded by `)` of a param type,
          // which is handled by checking if we're inside parens (`p > 0`). At `p === 0` it's the arrow body!
          break;
        }
        if (stopAtAssign && (ch === "=" || ch === ";")) break;
        if (!stopAtAssign && (ch === ";" || ch === "," || ch === "\n")) break;
      }
      i++;
    }
    return i;
  };

  const stripParamsAndReturn = (src) => {
    let res = "";
    let i = 0;
    while (i < src.length) {
      if (src[i] === "(" && (i === 0 || /[\s=:(,!]/.test(src[i - 1]) || /\bfunction\b/.test(src.slice(Math.max(0, i - 40), i)))) {
        const closeParen = findMatching(src, i, "(", ")");
        if (closeParen !== -1) {
          const afterParen = src.slice(closeParen + 1);
          const colonMatch = afterParen.match(/^\s*:/);
          if (colonMatch) {
            const typeStart = closeParen + 1 + colonMatch[0].length;
            const typeEnd = scanTypeExprEnd(src, typeStart, false);
            const afterType = src.slice(typeEnd);
            if (/^\s*(?:=>|\{)/.test(afterType)) {
              const inner = src.slice(i + 1, closeParen);
              res += `(${stripParamColonTypes(inner)})`;
              i = typeEnd;
              continue;
            }
          }
          if (/^\s*(?:=>|\{)/.test(afterParen) && /:/.test(src.slice(i + 1, closeParen))) {
            const inner = src.slice(i + 1, closeParen);
            res += `(${stripParamColonTypes(inner)})`;
            i = closeParen + 1;
            continue;
          }
        }
      }
      res += src[i];
      i++;
    }
    return res;
  };

  code = stripParamsAndReturn(code);

  // 5. Strip variable type annotations: `const acc: Record<string, T[]> = {}`
  {
    let out = "";
    let i = 0;
    while (i < code.length) {
      const m = code.slice(i).match(/^(\b(?:const|let|var)\s+[A-Za-z_$][\w$]*)\s*:/);
      if (m) {
        const typeStart = i + m[0].length;
        const typeEnd = scanTypeExprEnd(code, typeStart, true);
        if (code[typeEnd] === "=" && code[typeEnd + 1] !== ">") {
          out += `${m[1]} `;
          i = typeEnd;
          continue;
        }
      }
      out += code[i];
      i++;
    }
    code = out;
  }

  // 6. Strip `as Type` assertions (with balanced <...>)
  {
    let out = "";
    let i = 0;
    while (i < code.length) {
      const m = code.slice(i).match(/^\s+\bas\s+(?=[A-Za-z_$const])/);
      if (m && (i === 0 || /[A-Za-z0-9_$)\]}"'`]/.test(code[i - 1]))) {
        const typeStart = i + m[0].length;
        const typeEnd = scanTypeExprEnd(code, typeStart, true);
        if (typeEnd > typeStart) {
          i = typeEnd;
          continue;
        }
      }
      out += code[i];
      i++;
    }
    code = out;
  }

  code = code.replace(/^\s*export\s+default\s+/gm, "");
  code = code.replace(/^\s*export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)/gm, "");

  return code.replace(/___STR_TOK_(\d+)___/g, (_, idx) => tokens[Number(idx)] ?? "");
}

export const DRILL_WORKER_RUNTIME = `
  const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
  const process = typeof globalThis.process !== "undefined" ? globalThis.process : {
    env: {
      JWT_SECRET: "studyflow_test_secret",
      ACCESS_TOKEN_SECRET: "studyflow_access_secret",
      NODE_ENV: "test"
    }
  };
  const jwt = {
    sign: (payload) => "mock." + btoa(JSON.stringify(payload || {})) + ".sig",
    verify: (token) => {
      if (!token || typeof token !== "string") throw new Error("Invalid token");
      return { id: "u_mock", token };
    }
  };
  class AppError extends Error {
    constructor(statusCode, message) {
      super(message);
      this.statusCode = statusCode;
    }
  }

  function deepEqualVal(a, b) {
    if (Object.is(a, b)) return true;
    if (typeof a !== typeof b || a === null || b === null) return false;
    if (typeof a !== "object") return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) {
        if (!deepEqualVal(a[i], b[i])) return false;
      }
      return true;
    }
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (const k of keysA) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
      if (!deepEqualVal(a[k], b[k])) return false;
    }
    return true;
  }

  const assert = {
    ok: (cond, msg) => {
      if (!cond) throw new Error(msg || "Assertion failed: expected truthy value");
    },
    strictEqual: (actual, expected, msg) => {
      if (!Object.is(actual, expected)) {
        throw new Error(msg || ("Expected " + JSON.stringify(expected) + " but got " + JSON.stringify(actual)));
      }
    },
    deepEqual: (actual, expected, msg) => {
      if (!deepEqualVal(actual, expected)) {
        throw new Error(msg || ("Expected " + JSON.stringify(expected) + " but got " + JSON.stringify(actual)));
      }
    },
    throws: (fn, msg) => {
      let threw = false;
      try { fn(); } catch { threw = true; }
      if (!threw) throw new Error(msg || "Expected function to throw");
    }
  };

  function createMockExpress(reqOverrides = {}) {
    const req = {
      headers: {},
      params: {},
      query: {},
      body: {},
      ip: "127.0.0.1",
      ...reqOverrides
    };
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        return this;
      },
      send(payload) {
        this.body = payload;
        return this;
      }
    };
    const ctx = {
      req,
      res,
      nextCalled: false,
      nextErr: null,
      next: (err) => {
        ctx.nextCalled = true;
        if (err) ctx.nextErr = err;
      }
    };
    return ctx;
  }

  function runAggregation(docs = [], pipeline = []) {
    let data = docs.map((d) => ({ ...d }));
    for (const stage of pipeline) {
      if (stage.$match) {
        const conds = stage.$match;
        data = data.filter((doc) =>
          Object.entries(conds).every(([k, expected]) => {
            const val = doc[k];
            if (expected && typeof expected === "object" && !Array.isArray(expected)) {
              if ("$gte" in expected && !(val >= expected.$gte)) return false;
              if ("$gt" in expected && !(val > expected.$gt)) return false;
              if ("$lte" in expected && !(val <= expected.$lte)) return false;
              if ("$lt" in expected && !(val < expected.$lt)) return false;
              if ("$ne" in expected && val === expected.$ne) return false;
              if ("$eq" in expected && val !== expected.$eq) return false;
              return true;
            }
            return val === expected;
          })
        );
      } else if (stage.$group) {
        const spec = stage.$group;
        const idExpr = spec._id;
        const groups = new Map();
        for (const doc of data) {
          const groupKey = typeof idExpr === "string" && idExpr.startsWith("$") ? doc[idExpr.slice(1)] : idExpr;
          if (!groups.has(groupKey)) {
            const init = { _id: groupKey };
            for (const [field] of Object.entries(spec)) {
              if (field !== "_id") init[field] = 0;
            }
            groups.set(groupKey, init);
          }
          const acc = groups.get(groupKey);
          for (const [field, op] of Object.entries(spec)) {
            if (field === "_id") continue;
            if (op && typeof op === "object" && "$sum" in op) {
              const expr = op.$sum;
              if (typeof expr === "number") acc[field] += expr;
              else if (typeof expr === "string" && expr.startsWith("$")) acc[field] += Number(doc[expr.slice(1)] || 0);
            }
          }
        }
        data = Array.from(groups.values());
      } else if (stage.$sort) {
        const entries = Object.entries(stage.$sort);
        data.sort((a, b) => {
          for (const [k, dir] of entries) {
            if (a[k] < b[k]) return dir < 0 ? 1 : -1;
            if (a[k] > b[k]) return dir < 0 ? -1 : 1;
          }
          return 0;
        });
      } else if (typeof stage.$limit === "number") {
        data = data.slice(0, stage.$limit);
      } else if (typeof stage.$skip === "number") {
        data = data.slice(stage.$skip);
      }
    }
    return data;
  }
`;

export const runDrillTests = (userCode, testSuiteCode, { track = "javascript", language = "", timeoutMs = 4500 } = {}) => {
  return new Promise((resolve) => {
    if (!userCode || typeof userCode !== "string") {
      return resolve({
        passedCount: 0,
        totalCount: 0,
        allPassed: false,
        results: [],
        logs: [],
        compileError: "Please write your implementation before running tests.",
        executionTimeMs: 0
      });
    }

    const startTime = performance.now();
    const isTs = language === "typescript" || track === "typescript";
    const runnableUserCode = isTs
      ? stripTypeScriptSyntax(userCode)
      : userCode
          .replace(/^\s*export\s+default\s+/gm, "")
          .replace(/^\s*export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)/gm, "");

    const workerScript = `
      ${DRILL_WORKER_RUNTIME}
      self.onmessage = async function(e) {
        const { userCode, rawUserCode, testSuiteCode } = e.data;
        const logs = [];
        const formatArg = (arg) => {
          if (arg === undefined) return "undefined";
          if (arg === null) return "null";
          if (typeof arg === "object") {
            try { return JSON.stringify(arg, null, 2); } catch { return String(arg); }
          }
          return String(arg);
        };
        console.log = (...args) => logs.push({ type: "log", text: args.map(formatArg).join(" ") });
        console.warn = (...args) => logs.push({ type: "warn", text: args.map(formatArg).join(" ") });
        console.error = (...args) => logs.push({ type: "error", text: args.map(formatArg).join(" ") });

        try {
          const __USER_CODE__ = rawUserCode;
          const combined = userCode + "\\n;return (" + testSuiteCode + ");";
          const factory = new Function(
            "assert",
            "wait",
            "createMockExpress",
            "runAggregation",
            "__USER_CODE__",
            "console",
            combined
          );
          const tests = factory(assert, wait, createMockExpress, runAggregation, __USER_CODE__, console);
          if (!Array.isArray(tests) || tests.length === 0) {
            self.postMessage({ compileError: "No test cases defined for this drill.", logs, results: [] });
            return;
          }

          const results = [];
          for (const tc of tests) {
            const t0 = Date.now();
            try {
              await tc.run();
              results.push({ name: tc.name, passed: true, error: null, durationMs: Date.now() - t0 });
            } catch (err) {
              results.push({
                name: tc.name,
                passed: false,
                error: err?.message || String(err),
                durationMs: Date.now() - t0
              });
            }
          }
          self.postMessage({ compileError: null, logs, results });
        } catch (err) {
          self.postMessage({
            compileError: (err?.name ? err.name + ": " : "") + (err?.message || String(err)),
            logs,
            results: []
          });
        }
      };
    `;

    let blobUrl;
    let worker;
    let timer;

    try {
      const blob = new Blob([workerScript], { type: "application/javascript" });
      blobUrl = URL.createObjectURL(blob);
      worker = new Worker(blobUrl);
    } catch (err) {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      return resolve({
        passedCount: 0,
        totalCount: 0,
        allPassed: false,
        results: [],
        logs: [],
        compileError: `Worker unavailable: ${err?.message || "Blocked"}`,
        executionTimeMs: Math.round(performance.now() - startTime)
      });
    }

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      if (worker) worker.terminate();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };

    timer = setTimeout(() => {
      cleanup();
      resolve({
        passedCount: 0,
        totalCount: 0,
        allPassed: false,
        results: [],
        logs: [],
        compileError: "Execution Timed Out (4500ms limit — check for infinite loops or unresolved promises).",
        executionTimeMs: Math.round(performance.now() - startTime)
      });
    }, timeoutMs);

    worker.onmessage = (e) => {
      cleanup();
      const { compileError, logs = [], results = [] } = e.data || {};
      const passedCount = results.filter((r) => r.passed).length;
      const totalCount = results.length;
      resolve({
        passedCount,
        totalCount,
        allPassed: !compileError && totalCount > 0 && passedCount === totalCount,
        results,
        logs,
        compileError: compileError || null,
        executionTimeMs: Math.round(performance.now() - startTime)
      });
    };

    worker.onerror = (err) => {
      cleanup();
      resolve({
        passedCount: 0,
        totalCount: 0,
        allPassed: false,
        results: [],
        logs: [],
        compileError: err?.message || "Syntax or Runtime Error",
        executionTimeMs: Math.round(performance.now() - startTime)
      });
    };

    worker.postMessage({
      userCode: runnableUserCode,
      rawUserCode: userCode,
      testSuiteCode
    });
  });
};
