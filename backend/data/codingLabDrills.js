export const CODING_TRACKS = [
  { id: "javascript", stackId: "javascript", label: "JavaScript", short: "JS", language: "javascript", description: "Async, closures, debounce, arrays & promises" },
  { id: "typescript", stackId: "typescript", label: "TypeScript", short: "TS", language: "typescript", description: "Generics, type guards, narrowing & safe parsing" },
  { id: "react", stackId: "react", label: "React", short: "React", language: "javascript", description: "Reducers, state updates, AbortController & hooks" },
  { id: "node-express", stackId: "node-express", label: "Node & Express", short: "Node", language: "javascript", description: "requireAuth, async controllers, rate limiters" },
  { id: "mongodb", stackId: "mongodb", label: "MongoDB", short: "Mongo", language: "javascript", description: "findOneAndUpdate, aggregation & pagination" }
];

export const CODING_LAB_DRILLS = [
  // =========================================================================
  // 1. JAVASCRIPT TRACK
  // =========================================================================
  {
    id: "js-debounce-scratch",
    stackId: "javascript",
    track: "javascript",
    language: "javascript",
    mode: "write_scratch",
    difficulty: "medium",
    estimatedMinutes: 12,
    title: "Implement debounce(fn, delay) with .cancel()",
    prompt:
      "Write a `debounce(fn, delay)` function from scratch.\n\n1. Wait until `delay` ms pass after the last call before calling `fn`.\n2. Forward the latest arguments and `this` context.\n3. Add a `.cancel()` method that clears any pending timer.",
    marathiExplanation:
      "Search bar मध्ये युझर टाइप करत असताना प्रत्येक अक्षरावर API call जाऊ नये म्हणून `debounce` वापरतात. शेवटची key दाबल्यानंतर `delay` ms थांबूनच `fn` चालला पाहिजे आणि `.cancel()` ने timer थांबवता आला पाहिजे.",
    functionName: "debounce",
    hints: [
      "Closure मध्ये `let timerId = null` ठेवा आणि प्रत्येक call ला `clearTimeout(timerId)` करा.",
      "`return function (...args)` वापरा जेणेकरून `this` आणि `args` जसेच्या तसे `fn.apply(this, args)` ला मिळतील."
    ],
    starterCode: `function debounce(fn, delay = 200) {
  // Write debounce manually

}
`,
    referenceSolution: `function debounce(fn, delay = 200) {
  let timerId = null;

  function debounced(...args) {
    const ctx = this;
    clearTimeout(timerId);
    timerId = setTimeout(() => {
      timerId = null;
      fn.apply(ctx, args);
    }, delay);
  }

  debounced.cancel = () => {
    clearTimeout(timerId);
    timerId = null;
  };

  return debounced;
}
`,
    testSuiteCode: `[
  {
    name: "Executes only once with latest arguments after rapid calls",
    run: async () => {
      let calls = 0;
      let lastVal = null;
      const fn = debounce((v) => { calls++; lastVal = v; }, 35);
      fn("a");
      fn("ab");
      fn("abc");
      assert.strictEqual(calls, 0);
      await wait(65);
      assert.strictEqual(calls, 1);
      assert.strictEqual(lastVal, "abc");
    }
  },
  {
    name: "Preserves 'this' context on object methods",
    run: async () => {
      const obj = {
        prefix: "hi:",
        out: "",
        log: debounce(function (name) { this.out = this.prefix + name; }, 25)
      };
      obj.log("manoj");
      await wait(55);
      assert.strictEqual(obj.out, "hi:manoj");
    }
  },
  {
    name: "Supports .cancel() to abort pending timer",
    run: async () => {
      let count = 0;
      const fn = debounce(() => { count++; }, 30);
      fn();
      assert.strictEqual(typeof fn.cancel, "function");
      fn.cancel();
      await wait(60);
      assert.strictEqual(count, 0);
    }
  }
]`
  },
  {
    id: "js-promise-limit-scratch",
    stackId: "javascript",
    track: "javascript",
    language: "javascript",
    mode: "write_scratch",
    difficulty: "hard",
    estimatedMinutes: 15,
    title: "Run Async Tasks With Max Concurrency Limit",
    prompt:
      "Write `async function runWithConcurrency(tasks, limit = 2)` where `tasks` is an array of `() => Promise` functions.\n\n1. Never run more than `limit` tasks at the same time.\n2. Return resolved results in the exact original index order.\n3. Return `[]` if `tasks` is empty.",
    marathiExplanation:
      "एकाच वेळी १०० API calls न मारता एका वेळी फक्त `limit` (उदा. २ किंवा ३) tasks च समांतर चालवायचे आहेत, आणि निकाल मात्र मूळ क्रमानेच परत द्यायचा आहे.",
    functionName: "runWithConcurrency",
    hints: [
      "`let nextIndex = 0` आणि `const results = new Array(tasks.length)` ठेवा.",
      "`limit` इतके async workers चालवून `Promise.all(workers)` ने पूर्ण करा."
    ],
    starterCode: `async function runWithConcurrency(tasks, limit = 2) {
  // Execute at most 'limit' tasks simultaneously

}
`,
    referenceSolution: `async function runWithConcurrency(tasks, limit = 2) {
  if (!Array.isArray(tasks) || tasks.length === 0) return [];
  const safeLimit = Math.max(1, Math.floor(limit || 1));
  const results = new Array(tasks.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < tasks.length) {
      const current = nextIndex++;
      results[current] = await tasks[current]();
    }
  }

  const workers = Array.from({ length: Math.min(safeLimit, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}
`,
    testSuiteCode: `[
  {
    name: "Returns empty array when tasks is empty",
    run: async () => {
      assert.deepEqual(await runWithConcurrency([], 3), []);
    }
  },
  {
    name: "Preserves index order regardless of completion speed",
    run: async () => {
      const res = await runWithConcurrency([
        () => wait(40).then(() => "first"),
        () => wait(10).then(() => "second"),
        () => wait(15).then(() => "third")
      ], 2);
      assert.deepEqual(res, ["first", "second", "third"]);
    }
  },
  {
    name: "Never exceeds concurrency limit",
    run: async () => {
      let active = 0;
      let maxSeen = 0;
      const make = (n) => async () => {
        active++;
        if (active > maxSeen) maxSeen = active;
        await wait(20);
        active--;
        return n;
      };
      const out = await runWithConcurrency([make(1), make(2), make(3), make(4)], 2);
      assert.ok(maxSeen <= 2, "Saw active=" + maxSeen);
      assert.deepEqual(out, [1, 2, 3, 4]);
    }
  }
]`
  },
  {
    id: "js-event-loop-bughunt",
    stackId: "javascript",
    track: "javascript",
    language: "javascript",
    mode: "bug_hunt",
    difficulty: "medium",
    estimatedMinutes: 10,
    title: "Bug Hunt: Fix Async forEach Returning Total 0",
    prompt:
      "`calculateCartBatch(ids, fetchPrice)` should fetch prices for all `ids`, ignore zero/negative/null prices, and return `{ total, items }`.\n\nRight now `forEach(async ...)` does not wait for `await`, so it returns `total: 0` immediately. Fix it!",
    marathiExplanation:
      "`Array.forEach` मध्ये `async/await` थांबत नाही, त्यामुळे loop पूर्ण होण्याआधीच `return { total: 0 }` होतो. `Promise.all(ids.map(...))` किंवा `for...of` वापरून दुरुस्त करा.",
    functionName: "calculateCartBatch",
    hints: [
      "`forEach(async ...)` ऐवजी `await Promise.all(ids.map(...))` वापरा.",
      "Filter करून `reduce` ने `total` मोजा."
    ],
    starterCode: `async function calculateCartBatch(ids, fetchPrice) {
  let total = 0;
  const items = [];

  ids.forEach(async (id) => {
    const price = await fetchPrice(id);
    if (typeof price === "number" && price > 0) {
      total += price;
      items.push({ id, price });
    }
  });

  return { total, items };
}
`,
    referenceSolution: `async function calculateCartBatch(ids, fetchPrice) {
  const fetched = await Promise.all(
    ids.map(async (id) => {
      const price = await fetchPrice(id);
      return { id, price };
    })
  );

  const items = fetched.filter((x) => typeof x.price === "number" && x.price > 0);
  const total = items.reduce((sum, x) => sum + x.price, 0);

  return { total, items };
}
`,
    testSuiteCode: `[
  {
    name: "Awaits all price lookups and sums total",
    run: async () => {
      const prices = { a: 100, b: 250, c: 50 };
      const res = await calculateCartBatch(["a", "b", "c"], async (id) => {
        await wait(10);
        return prices[id];
      });
      assert.strictEqual(res.total, 400);
      assert.strictEqual(res.items.length, 3);
    }
  },
  {
    name: "Skips zero, negative, and null prices",
    run: async () => {
      const prices = { a: 120, b: 0, c: -10, d: null };
      const res = await calculateCartBatch(["a", "b", "c", "d"], async (id) => prices[id]);
      assert.strictEqual(res.total, 120);
      assert.deepEqual(res.items, [{ id: "a", price: 120 }]);
    }
  }
]`
  },

  // =========================================================================
  // 2. TYPESCRIPT TRACK
  // =========================================================================
  {
    id: "ts-safe-parse-scratch",
    stackId: "typescript",
    track: "typescript",
    language: "typescript",
    mode: "write_scratch",
    difficulty: "easy",
    estimatedMinutes: 10,
    title: "Write Generic parseJsonSafe<T> & pickKeys<T, K>",
    prompt:
      "Write two TypeScript helper functions:\n1. `parseJsonSafe<T>(raw: string, fallback: T): T` — safely parses JSON and returns `fallback` if `raw` is empty or invalid.\n2. `pickKeys<T extends Record<string, unknown>, K extends keyof T>(obj: T, keys: K[]): Pick<T, K>` — returns a new object with only the requested keys.",
    marathiExplanation:
      "`JSON.parse` चुकल्यास अ‍ॅप crash होऊ नये म्हणून safe wrapper लिहायचा आहे, आणि युझरच्या object मधून फक्त सुरक्षित fields (`id`, `name`) वेगळे काढण्यासाठी `pickKeys` लिहायचा आहे.",
    functionName: "parseJsonSafe",
    hints: [
      "`!raw || typeof raw !== 'string'` तपासल्यावर `try { return JSON.parse(raw) as T; } catch { return fallback; }`.",
      "`Object.prototype.hasOwnProperty.call(obj, key)` तपासून keys कॉपी करा."
    ],
    starterCode: `function parseJsonSafe<T>(raw: string, fallback: T): T {
  // Implement safe JSON parsing

}

function pickKeys<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[]
): Pick<T, K> {
  // Return new object with only picked keys

}
`,
    referenceSolution: `function parseJsonSafe<T>(raw: string, fallback: T): T {
  if (!raw || typeof raw !== "string") return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function pickKeys<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[]
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of keys) {
    if (obj && Object.prototype.hasOwnProperty.call(obj, key)) {
      result[key] = obj[key];
    }
  }
  return result;
}
`,
    testSuiteCode: `[
  {
    name: "parseJsonSafe parses valid JSON and falls back on bad input",
    run: () => {
      assert.deepEqual(parseJsonSafe('{"role":"mern"}', { role: "none" }), { role: "mern" });
      assert.deepEqual(parseJsonSafe("{bad", { role: "fallback" }), { role: "fallback" });
      assert.deepEqual(parseJsonSafe("", []), []);
    }
  },
  {
    name: "pickKeys selects only requested keys without mutating source",
    run: () => {
      const user = { id: 1, name: "Manoj", password: "secret" };
      assert.deepEqual(pickKeys(user, ["id", "name"]), { id: 1, name: "Manoj" });
      assert.strictEqual(user.password, "secret");
    }
  }
]`
  },
  {
    id: "ts-api-guard-fill",
    stackId: "typescript",
    track: "typescript",
    language: "typescript",
    mode: "fill_logic",
    difficulty: "medium",
    estimatedMinutes: 8,
    title: "Fill TypeScript Type Guard isApiError(err)",
    prompt:
      "Complete `isApiError(err: unknown): err is ApiError` and `formatApiFailure(err: unknown)`.\n\n- `isApiError` checks that `err` is a non-null object with numeric `status` and string `message`.\n- `formatApiFailure` narrows `ApiError`, `Error`, and unknown values cleanly.",
    marathiExplanation:
      "`catch (err: unknown)` मध्ये आलेला error नेमका `ApiError` आहे का साधा `Error`, हे runtime ला सुरक्षित तपासण्यासाठी Type Guard (`err is ApiError`) पूर्ण करा.",
    functionName: "formatApiFailure",
    hints: [
      "`typeof err === 'object' && err !== null` तपासा.",
      "`typeof candidate.status === 'number' && typeof candidate.message === 'string'` रिटर्न करा."
    ],
    starterCode: `interface ApiError {
  status: number;
  message: string;
}

function isApiError(err: unknown): err is ApiError {
  // TODO: Fill runtime check for ApiError
  return false;
}

function formatApiFailure(err: unknown): ApiError {
  if (isApiError(err)) {
    return { status: err.status, message: err.message };
  }
  // TODO: Handle standard Error instance
  return { status: 500, message: "Unknown error" };
}
`,
    referenceSolution: `interface ApiError {
  status: number;
  message: string;
}

function isApiError(err: unknown): err is ApiError {
  if (typeof err !== "object" || err === null) return false;
  const candidate = err as Record<string, unknown>;
  return typeof candidate.status === "number" && typeof candidate.message === "string";
}

function formatApiFailure(err: unknown): ApiError {
  if (isApiError(err)) {
    return { status: err.status, message: err.message };
  }
  if (err instanceof Error) {
    return { status: 500, message: err.message || "Unknown error" };
  }
  return { status: 500, message: "Unknown error" };
}
`,
    testSuiteCode: `[
  {
    name: "isApiError validates shape strictly",
    run: () => {
      assert.strictEqual(isApiError({ status: 404, message: "Not found" }), true);
      assert.strictEqual(isApiError(null), false);
      assert.strictEqual(isApiError({ status: "404", message: "bad" }), false);
    }
  },
  {
    name: "formatApiFailure narrows ApiError, Error, and unknown",
    run: () => {
      assert.deepEqual(formatApiFailure({ status: 401, message: "Unauthorized" }), { status: 401, message: "Unauthorized" });
      assert.deepEqual(formatApiFailure(new Error("DB down")), { status: 500, message: "DB down" });
      assert.deepEqual(formatApiFailure(42), { status: 500, message: "Unknown error" });
    }
  }
]`
  },
  {
    id: "ts-groupby-bughunt",
    stackId: "typescript",
    track: "typescript",
    language: "typescript",
    mode: "bug_hunt",
    difficulty: "medium",
    estimatedMinutes: 10,
    title: "Bug Hunt: Fix Generic groupBy<T> Array Init",
    prompt:
      "This `groupBy` helper throws `Cannot read properties of undefined (reading 'push')` and breaks on prototype keys like `'constructor'`.\n\nFix it so every group initializes an empty array safely.",
    marathiExplanation:
      "`acc[key]` पहिल्यांदा `undefined` असल्यामुळे थेट `.push()` केल्यावर crash होतो, आणि `'constructor'` सारखी key असल्यास prototype वरून चुकीचा property येऊ शकतो. `hasOwnProperty` तपासून `[]` init करा.",
    functionName: "groupBy",
    hints: [
      "`if (!Object.prototype.hasOwnProperty.call(acc, key)) acc[key] = [];` तपासा."
    ],
    starterCode: `function groupBy<T>(items: T[], getKey: (item: T) => string): Record<string, T[]> {
  const acc: Record<string, T[]> = {};
  for (const item of items) {
    const key = getKey(item);
    acc[key].push(item);
  }
  return acc;
}
`,
    referenceSolution: `function groupBy<T>(items: T[], getKey: (item: T) => string): Record<string, T[]> {
  const acc: Record<string, T[]> = {};
  for (const item of items) {
    const key = getKey(item);
    if (!Object.prototype.hasOwnProperty.call(acc, key)) {
      acc[key] = [];
    }
    acc[key].push(item);
  }
  return acc;
}
`,
    testSuiteCode: `[
  {
    name: "Groups items cleanly by key",
    run: () => {
      const out = groupBy(
        [{ stack: "react", n: 1 }, { stack: "node", n: 2 }, { stack: "react", n: 3 }],
        (x) => x.stack
      );
      assert.strictEqual(out.react.length, 2);
      assert.strictEqual(out.node.length, 1);
    }
  },
  {
    name: "Handles prototype key names safely",
    run: () => {
      const out = groupBy([{ k: "constructor", v: 10 }], (x) => x.k);
      assert.strictEqual(Array.isArray(out.constructor), true);
      assert.strictEqual(out.constructor[0].v, 10);
    }
  }
]`
  },

  // =========================================================================
  // 3. REACT TRACK
  // =========================================================================
  {
    id: "react-reducer-cart-scratch",
    stackId: "react",
    track: "react",
    language: "javascript",
    mode: "write_scratch",
    difficulty: "medium",
    estimatedMinutes: 12,
    title: "Write Immutable useReducer cartReducer(state, action)",
    prompt:
      "Write an immutable `cartReducer(state, action)` for React `useReducer`.\n\nState: `{ items: [{ id, name, price, qty }] }`\nActions:\n- `ADD_ITEM`: increment `qty` if item exists, else append with `qty: 1`\n- `UPDATE_QTY`: update `qty` for `id` (remove item if `qty <= 0`)\n- `REMOVE_ITEM`: remove by `action.payload` id\n- `CLEAR`: `{ items: [] }`",
    marathiExplanation:
      "React च्या `useReducer` मध्ये जुना `state` थेट बदलला तर UI re-render होत नाही. म्हणून `.map()`, `.filter()` आणि spread (`...state`) वापरून नवीन immutable state रिटर्न करा.",
    functionName: "cartReducer",
    hints: [
      "`state.items.push(...)` कधीच वापरू नका — नेहमी `[...state.items, ...]` नवीन array बनवा.",
      "`UPDATE_QTY` मध्ये `qty <= 0` असल्यास `.filter((i) => i.id !== id)` करा."
    ],
    starterCode: `function cartReducer(state, action) {
  switch (action.type) {
    // Handle ADD_ITEM, UPDATE_QTY, REMOVE_ITEM, CLEAR immutably
    default:
      return state;
  }
}
`,
    referenceSolution: `function cartReducer(state, action) {
  switch (action.type) {
    case "ADD_ITEM": {
      const item = action.payload;
      const exists = state.items.some((x) => x.id === item.id);
      const items = exists
        ? state.items.map((x) => (x.id === item.id ? { ...x, qty: x.qty + 1 } : x))
        : [...state.items, { ...item, qty: item.qty || 1 }];
      return { ...state, items };
    }
    case "UPDATE_QTY": {
      const { id, qty } = action.payload;
      const items =
        qty <= 0
          ? state.items.filter((x) => x.id !== id)
          : state.items.map((x) => (x.id === id ? { ...x, qty } : x));
      return { ...state, items };
    }
    case "REMOVE_ITEM":
      return { ...state, items: state.items.filter((x) => x.id !== action.payload) };
    case "CLEAR":
      return { ...state, items: [] };
    default:
      return state;
  }
}
`,
    testSuiteCode: `[
  {
    name: "ADD_ITEM adds and increments immutably",
    run: () => {
      const s0 = { items: [] };
      const s1 = cartReducer(s0, { type: "ADD_ITEM", payload: { id: "1", name: "Course", price: 500 } });
      assert.strictEqual(s0.items.length, 0);
      assert.deepEqual(s1.items, [{ id: "1", name: "Course", price: 500, qty: 1 }]);
      const s2 = cartReducer(s1, { type: "ADD_ITEM", payload: { id: "1", name: "Course", price: 500 } });
      assert.strictEqual(s2.items[0].qty, 2);
      assert.strictEqual(s1.items[0].qty, 1);
    }
  },
  {
    name: "UPDATE_QTY removes item when qty <= 0",
    run: () => {
      const s1 = { items: [{ id: "1", name: "Book", price: 200, qty: 2 }] };
      const s2 = cartReducer(s1, { type: "UPDATE_QTY", payload: { id: "1", qty: 5 } });
      assert.strictEqual(s2.items[0].qty, 5);
      const s3 = cartReducer(s2, { type: "UPDATE_QTY", payload: { id: "1", qty: 0 } });
      assert.deepEqual(s3.items, []);
    }
  },
  {
    name: "REMOVE_ITEM and CLEAR work cleanly",
    run: () => {
      const s1 = { items: [{ id: "1", qty: 1 }, { id: "2", qty: 1 }] };
      const s2 = cartReducer(s1, { type: "REMOVE_ITEM", payload: "1" });
      assert.deepEqual(s2.items, [{ id: "2", qty: 1 }]);
      assert.deepEqual(cartReducer(s2, { type: "CLEAR" }).items, []);
    }
  }
]`
  },
  {
    id: "react-stale-state-bughunt",
    stackId: "react",
    track: "react",
    language: "javascript",
    mode: "bug_hunt",
    difficulty: "medium",
    estimatedMinutes: 10,
    title: "Bug Hunt: Fix Stale State & Missing Interval Cleanup",
    prompt:
      "Inside this `useEffect` timer handler (`startCounterEffect(count, setCount)`), `setCount(count + 1)` reads a stale `count` value and stays stuck at `1` instead of counting `1, 2, 3...`, AND it forgets to return `() => clearInterval(id)`.\n\nFix both bugs using `setCount((prev) => prev + 1)` and returning the cleanup function.",
    marathiExplanation:
      "React मध्ये `useEffect(..., [])` च्या आत `setCount(count + 1)` लिहिल्यास जुना `count` (0) पकडून राहतो व नेहमी 1 च दाखवतो. तसेच component unmount झाल्यावर `clearInterval(id)` रिटर्न न केल्यास memory leak होतो.",
    functionName: "startCounterEffect",
    hints: [
      "`setCount(count + 1)` ऐवजी `setCount((prev) => prev + 1)` वापरा.",
      "`const id = setInterval(...)` सेव्ह करून `return () => clearInterval(id)` करा."
    ],
    starterCode: `function startCounterEffect(count, setCount) {
  setInterval(() => {
    setCount(count + 1);
  }, 20);
}
`,
    referenceSolution: `function startCounterEffect(count, setCount) {
  const id = setInterval(() => {
    setCount((prev) => prev + 1);
  }, 20);

  return () => clearInterval(id);
}
`,
    testSuiteCode: `[
  {
    name: "Uses functional updater so count increments past 1",
    run: async () => {
      let state = 0;
      const setCount = (arg) => {
        state = typeof arg === "function" ? arg(state) : arg;
      };
      const cleanup = startCounterEffect(state, setCount);
      await wait(75);
      assert.strictEqual(typeof cleanup, "function", "Must return cleanup function");
      cleanup();
      assert.ok(state >= 2, "Expected count >= 2, got " + state);
    }
  },
  {
    name: "Cleanup stops further interval ticks",
    run: async () => {
      let state = 0;
      const setCount = (arg) => {
        state = typeof arg === "function" ? arg(state) : arg;
      };
      const cleanup = startCounterEffect(state, setCount);
      await wait(45);
      cleanup();
      const afterCleanup = state;
      await wait(55);
      assert.strictEqual(state, afterCleanup, "Timer kept running after cleanup");
    }
  }
]`
  },
  {
    id: "react-fetch-abort-fill",
    stackId: "react",
    track: "react",
    language: "javascript",
    mode: "fill_logic",
    difficulty: "medium",
    estimatedMinutes: 10,
    title: "Fill AbortController Cleanup in Effect Fetch",
    prompt:
      "Complete `fetchWithCleanup(fetchFn, onData, onError)` (standard `useEffect` async fetch pattern).\n\n1. Create `new AbortController()` and pass `{ signal: controller.signal }` to `fetchFn`.\n2. Ignore `AbortError` (`err?.name === 'AbortError'`).\n3. Return `() => controller.abort()`.",
    marathiExplanation:
      " युझरने पान वेगाने बदलल्यास जुनी `fetch` request रद्द करण्यासाठी `AbortController` वापरतात, आणि `AbortError` ला खरा error मानत नाहीत.",
    functionName: "fetchWithCleanup",
    hints: [
      "`const controller = new AbortController();`",
      "`if (err?.name === 'AbortError') return;`",
      "`return () => controller.abort();`"
    ],
    starterCode: `function fetchWithCleanup(fetchFn, onData, onError) {
  // TODO: Create AbortController

  (async () => {
    try {
      // TODO: Pass { signal: controller.signal } to fetchFn
      const data = await fetchFn();
      onData(data);
    } catch (err) {
      // TODO: Ignore AbortError
      onError(err);
    }
  })();

  // TODO: Return cleanup function calling controller.abort()
}
`,
    referenceSolution: `function fetchWithCleanup(fetchFn, onData, onError) {
  const controller = new AbortController();

  (async () => {
    try {
      const data = await fetchFn({ signal: controller.signal });
      if (!controller.signal.aborted) {
        onData(data);
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;
      onError(err);
    }
  })();

  return () => controller.abort();
}
`,
    testSuiteCode: `[
  {
    name: "Passes AbortSignal and delivers data",
    run: async () => {
      let sig = null;
      let out = null;
      fetchWithCleanup(
        async (opts) => { sig = opts?.signal; return { ok: true }; },
        (d) => { out = d; },
        () => {}
      );
      await wait(15);
      assert.ok(sig && typeof sig.aborted === "boolean");
      assert.deepEqual(out, { ok: true });
    }
  },
  {
    name: "Cleanup aborts request and suppresses AbortError",
    run: async () => {
      let errors = 0;
      let aborted = false;
      const cleanup = fetchWithCleanup(
        ({ signal }) => new Promise((_, reject) => {
          signal.addEventListener("abort", () => {
            aborted = true;
            const err = new Error("Aborted");
            err.name = "AbortError";
            reject(err);
          });
        }),
        () => {},
        () => { errors++; }
      );
      assert.strictEqual(typeof cleanup, "function");
      cleanup();
      await wait(20);
      assert.strictEqual(aborted, true);
      assert.strictEqual(errors, 0);
    }
  }
]`
  },

  // =========================================================================
  // 4. NODE & EXPRESS TRACK
  // =========================================================================
  {
    id: "node-auth-middleware-scratch",
    stackId: "node-express",
    track: "node-express",
    language: "javascript",
    mode: "write_scratch",
    difficulty: "medium",
    estimatedMinutes: 12,
    title: "Write Express requireAuth(req, res, next) Middleware",
    prompt:
      "Write standard Express middleware `async function requireAuth(req, res, next)`.\n\n1. Check `req.headers?.authorization` starts with `'Bearer '` and has a non-empty token.\n2. Verify token using `jwt.verify(token, process.env.JWT_SECRET)`.\n3. On success, set `req.user = decoded` and call `next()`.\n4. On missing or invalid token, return `res.status(401).json({ success: false, error: 'Not authorized' })`.",
    marathiExplanation:
      "प्रत्येक protected API आधी चालणारे हे Express auth middleware आहे. `Bearer <token>` तपासून `jwt.verify` ने user तपासायचा, बरोबर असल्यास `req.user` सेट करून `next()` म्हणायचं, नाहीतर `401` पाठवायचा.",
    functionName: "requireAuth",
    hints: [
      "`const auth = req.headers?.authorization || '';` तपासून `auth.startsWith('Bearer ')` चेक करा.",
      "`const token = auth.split(' ')[1];` नसल्यास लगेच `return res.status(401).json(...)` करा.",
      "`try { req.user = jwt.verify(token, process.env.JWT_SECRET); return next(); } catch { return res.status(401)... }`"
    ],
    starterCode: `async function requireAuth(req, res, next) {
  // Standard Express JWT Bearer middleware

}
`,
    referenceSolution: `async function requireAuth(req, res, next) {
  const authHeader = req.headers?.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, error: "Not authorized" });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ success: false, error: "Not authorized" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ success: false, error: "Not authorized" });
  }
}
`,
    testSuiteCode: `[
  {
    name: "Returns 401 when Authorization header is missing or empty",
    run: async () => {
      const c1 = createMockExpress({ headers: {} });
      await requireAuth(c1.req, c1.res, c1.next);
      assert.strictEqual(c1.res.statusCode, 401);
      assert.strictEqual(c1.nextCalled, false);

      const c2 = createMockExpress({ headers: { authorization: "Bearer  " } });
      await requireAuth(c2.req, c2.res, c2.next);
      assert.strictEqual(c2.res.statusCode, 401);
      assert.strictEqual(c2.nextCalled, false);
    }
  },
  {
    name: "Attaches req.user and calls next() on valid token",
    run: async () => {
      const prevVerify = jwt.verify;
      jwt.verify = (tok) => ({ id: "u1", tok });
      try {
        const ctx = createMockExpress({ headers: { authorization: "Bearer valid.jwt" } });
        await requireAuth(ctx.req, ctx.res, ctx.next);
        assert.strictEqual(ctx.nextCalled, true);
        assert.deepEqual(ctx.req.user, { id: "u1", tok: "valid.jwt" });
      } finally {
        jwt.verify = prevVerify;
      }
    }
  },
  {
    name: "Returns 401 when jwt.verify throws",
    run: async () => {
      const prevVerify = jwt.verify;
      jwt.verify = () => { throw new Error("invalid signature"); };
      try {
        const ctx = createMockExpress({ headers: { authorization: "Bearer bad" } });
        await requireAuth(ctx.req, ctx.res, ctx.next);
        assert.strictEqual(ctx.res.statusCode, 401);
        assert.strictEqual(ctx.nextCalled, false);
      } finally {
        jwt.verify = prevVerify;
      }
    }
  }
]`
  },
  {
    id: "node-rate-limiter-scratch",
    stackId: "node-express",
    track: "node-express",
    language: "javascript",
    mode: "write_scratch",
    difficulty: "hard",
    estimatedMinutes: 15,
    title: "Write Per-IP Rate Limiter Middleware",
    prompt:
      "Write `createRateLimiter({ windowMs = 60000, maxRequests = 5 })` returning an Express middleware `(req, res, next)`.\n\n1. Track request counts per `req.ip || 'unknown'` inside a `Map`.\n2. Reset the count when `Date.now() - entry.windowStart >= windowMs`.\n3. Return `res.status(429).json({ success: false, error: 'Too many requests' })` when limit is exceeded.",
    marathiExplanation:
      "Login किंवा API वर spam/brute-force थांबवण्यासाठी एका IP वरून दिलेल्या वेळेत ठराविक requests च जाऊ देणारा rate limiter लिहायचा आहे.",
    functionName: "createRateLimiter",
    hints: [
      "`const store = new Map()` मध्ये `{ count, windowStart }` साठवा.",
      "`Date.now() - entry.windowStart >= windowMs` असेल तर परत `{ count: 1, windowStart: Date.now() }` करा."
    ],
    starterCode: `function createRateLimiter({ windowMs = 60000, maxRequests = 5 } = {}) {
  // Implement per-IP rate limiting middleware

}
`,
    referenceSolution: `function createRateLimiter({ windowMs = 60000, maxRequests = 5 } = {}) {
  const store = new Map();

  return (req, res, next) => {
    const key = req.ip || "unknown";
    const now = Date.now();
    const entry = store.get(key);

    if (!entry || now - entry.windowStart >= windowMs) {
      store.set(key, { count: 1, windowStart: now });
      return next();
    }

    if (entry.count >= maxRequests) {
      return res.status(429).json({ success: false, error: "Too many requests" });
    }

    entry.count += 1;
    return next();
  };
}
`,
    testSuiteCode: `[
  {
    name: "Allows up to maxRequests and returns 429 afterwards",
    run: () => {
      const limiter = createRateLimiter({ windowMs: 5000, maxRequests: 2 });
      const c1 = createMockExpress({ ip: "1.1.1.1" });
      limiter(c1.req, c1.res, c1.next);
      assert.strictEqual(c1.nextCalled, true);

      const c2 = createMockExpress({ ip: "1.1.1.1" });
      limiter(c2.req, c2.res, c2.next);
      assert.strictEqual(c2.nextCalled, true);

      const c3 = createMockExpress({ ip: "1.1.1.1" });
      limiter(c3.req, c3.res, c3.next);
      assert.strictEqual(c3.nextCalled, false);
      assert.strictEqual(c3.res.statusCode, 429);
    }
  },
  {
    name: "Resets quota after windowMs and separates IPs",
    run: async () => {
      const limiter = createRateLimiter({ windowMs: 40, maxRequests: 1 });
      const a1 = createMockExpress({ ip: "10.0.0.1" });
      limiter(a1.req, a1.res, a1.next);
      assert.strictEqual(a1.nextCalled, true);

      const b1 = createMockExpress({ ip: "10.0.0.2" });
      limiter(b1.req, b1.res, b1.next);
      assert.strictEqual(b1.nextCalled, true);

      await wait(55);
      const a2 = createMockExpress({ ip: "10.0.0.1" });
      limiter(a2.req, a2.res, a2.next);
      assert.strictEqual(a2.nextCalled, true);
    }
  }
]`
  },
  {
    id: "node-async-error-bughunt",
    stackId: "node-express",
    track: "node-express",
    language: "javascript",
    mode: "bug_hunt",
    difficulty: "easy",
    estimatedMinutes: 8,
    title: "Bug Hunt: Fix Missing 404 & try/catch in deleteTask",
    prompt:
      "Fix `async function deleteTask(req, res, next)` (using global `Task` model):\n1. If `Task.findOneAndDelete({ _id: req.params.id, owner: req.user.id })` returns `null`, send `404` JSON.\n2. Catch DB errors and pass them to `next(err)`.",
    marathiExplanation:
      "डेटाबेसमध्ये record सापडला नाही तरी `200 OK` जातोय आणि error आल्यास `next(err)` कॉल होत नसल्याने server अडकू शकतो. दोन्ही दुरुस्त करा.",
    functionName: "deleteTask",
    hints: [
      "`try { ... } catch (err) { return next(err); }` वापरा.",
      "`if (!task) return res.status(404).json({ success: false, error: 'Task not found' });`"
    ],
    starterCode: `async function deleteTask(req, res, next) {
  const task = await Task.findOneAndDelete({
    _id: req.params.id,
    owner: req.user.id
  });
  res.json({ success: true, data: task });
}
`,
    referenceSolution: `async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id
    });
    if (!task) {
      return res.status(404).json({ success: false, error: "Task not found" });
    }
    return res.json({ success: true, data: task });
  } catch (err) {
    return next(err);
  }
}
`,
    testSuiteCode: `[
  {
    name: "Returns 404 when Task is not found",
    run: async () => {
      globalThis.Task = { findOneAndDelete: async () => null };
      const ctx = createMockExpress({ params: { id: "t1" }, user: { id: "u1" } });
      await deleteTask(ctx.req, ctx.res, ctx.next);
      assert.strictEqual(ctx.res.statusCode, 404);
    }
  },
  {
    name: "Calls next(err) when DB throws",
    run: async () => {
      globalThis.Task = { findOneAndDelete: async () => { throw new Error("CastError"); } };
      const ctx = createMockExpress({ params: { id: "bad" }, user: { id: "u1" } });
      await deleteTask(ctx.req, ctx.res, ctx.next);
      assert.strictEqual(ctx.nextCalled, true);
      assert.strictEqual(ctx.nextErr?.message, "CastError");
    }
  },
  {
    name: "Returns 200 with deleted task when found",
    run: async () => {
      globalThis.Task = { findOneAndDelete: async () => ({ _id: "t1" }) };
      const ctx = createMockExpress({ params: { id: "t1" }, user: { id: "u1" } });
      await deleteTask(ctx.req, ctx.res, ctx.next);
      assert.strictEqual(ctx.res.statusCode, 200);
      assert.deepEqual(ctx.res.body, { success: true, data: { _id: "t1" } });
    }
  }
]`
  },

  // =========================================================================
  // 5. MONGODB TRACK
  // =========================================================================
  {
    id: "mongo-atomic-stock-bughunt",
    stackId: "mongodb",
    track: "mongodb",
    language: "javascript",
    mode: "bug_hunt",
    difficulty: "medium",
    estimatedMinutes: 10,
    title: "Bug Hunt: Fix Race Condition in Product Stock Update",
    prompt:
      "`reserveProductStock(productId, qty)` uses `Product.findById` + `save()`, allowing two parallel buyers to oversell stock.\n\nRewrite it using atomic `Product.findOneAndUpdate({ _id: productId, stock: { $gte: qty } }, { $inc: { stock: -qty } }, { new: true })`.",
    marathiExplanation:
      "आधी `findById` आणि मग `save()` केल्यास दोन युझर्सनी एकत्र ऑर्डर केल्यावर stock minus मध्ये जाऊ शकतो. एकाच atomic `findOneAndUpdate` मध्ये `$gte` आणि `$inc` वापरून हे थांबवा.",
    functionName: "reserveProductStock",
    hints: [
      "`qty <= 0` साठी error throw करा.",
      "`Product.findOneAndUpdate({ _id: productId, stock: { $gte: qty } }, { $inc: { stock: -qty } }, { new: true })`"
    ],
    starterCode: `async function reserveProductStock(productId, qty) {
  const product = await Product.findById(productId);
  if (!product || product.stock < qty) {
    throw new Error("Insufficient stock");
  }
  product.stock -= qty;
  await product.save();
  return product;
}
`,
    referenceSolution: `async function reserveProductStock(productId, qty) {
  if (typeof qty !== "number" || qty <= 0) {
    throw new Error("Invalid quantity");
  }
  const updated = await Product.findOneAndUpdate(
    { _id: productId, stock: { $gte: qty } },
    { $inc: { stock: -qty } },
    { new: true }
  );
  if (!updated) {
    throw new Error("Insufficient stock");
  }
  return updated;
}
`,
    testSuiteCode: `[
  {
    name: "Calls atomic findOneAndUpdate with $gte and $inc",
    run: async () => {
      let captured = null;
      globalThis.Product = {
        findOneAndUpdate: async (filter, update, opts) => {
          captured = { filter, update, opts };
          return { _id: filter._id, stock: 7 };
        }
      };
      const res = await reserveProductStock("p1", 3);
      assert.deepEqual(captured.filter, { _id: "p1", stock: { $gte: 3 } });
      assert.deepEqual(captured.update, { $inc: { stock: -3 } });
      assert.strictEqual(captured.opts.new, true);
      assert.strictEqual(res.stock, 7);
    }
  },
  {
    name: "Prevents concurrent overselling",
    run: async () => {
      let stock = 5;
      globalThis.Product = {
        findOneAndUpdate: async (filter, update) => {
          if (stock < filter.stock.$gte) return null;
          stock += update.$inc.stock;
          return { _id: "p1", stock };
        }
      };
      const res = await Promise.allSettled([
        reserveProductStock("p1", 4),
        reserveProductStock("p1", 4)
      ]);
      assert.strictEqual(res.filter((r) => r.status === "fulfilled").length, 1);
      assert.strictEqual(res.filter((r) => r.status === "rejected").length, 1);
      assert.strictEqual(stock, 1);
    }
  }
]`
  },
  {
    id: "mongo-agg-pipeline-scratch",
    stackId: "mongodb",
    track: "mongodb",
    language: "javascript",
    mode: "write_scratch",
    difficulty: "medium",
    estimatedMinutes: 12,
    title: "Build MongoDB Paid Orders Aggregation Pipeline",
    prompt:
      "Write `buildPaidRevenuePipeline(minAmount = 0)` returning an array of 3 MongoDB aggregation stages:\n1. `$match`: `status: 'paid'` and `amount: { $gte: minAmount }`\n2. `$group`: `_id: '$userId'`, `totalSpent: { $sum: '$amount' }`, `orderCount: { $sum: 1 }`\n3. `$sort`: `{ totalSpent: -1 }`",
    marathiExplanation:
      "फक्त `paid` आणि किमान रकमेपेक्षा जास्त असणाऱ्या orders फिल्टर करून प्रत्येक युझरने एकूण किती खर्च केला (`$group` + `$sum`) ते जास्त ते कमी (`$sort: -1`) क्रमाने काढायचं आहे.",
    functionName: "buildPaidRevenuePipeline",
    hints: [
      "Array मध्ये 3 objects रिटर्न करा: `$match`, `$group`, `$sort`.",
      "Field च्या नावापुढे `$` लावायला विसरू नका (`'$userId'`, `'$amount'`)."
    ],
    starterCode: `function buildPaidRevenuePipeline(minAmount = 0) {
  return [
    // Write $match, $group, $sort stages

  ];
}
`,
    referenceSolution: `function buildPaidRevenuePipeline(minAmount = 0) {
  return [
    {
      $match: {
        status: "paid",
        amount: { $gte: minAmount }
      }
    },
    {
      $group: {
        _id: "$userId",
        totalSpent: { $sum: "$amount" },
        orderCount: { $sum: 1 }
      }
    },
    {
      $sort: { totalSpent: -1 }
    }
  ];
}
`,
    testSuiteCode: `[
  {
    name: "Returns valid $match, $group, $sort stages",
    run: () => {
      const pipeline = buildPaidRevenuePipeline(100);
      assert.strictEqual(pipeline.length, 3);
      assert.deepEqual(pipeline[0], { $match: { status: "paid", amount: { $gte: 100 } } });
      assert.strictEqual(pipeline[1].$group._id, "$userId");
      assert.deepEqual(pipeline[2], { $sort: { totalSpent: -1 } });
    }
  },
  {
    name: "Computes sorted user totals accurately",
    run: () => {
      const orders = [
        { userId: "u1", status: "paid", amount: 150 },
        { userId: "u1", status: "pending", amount: 900 },
        { userId: "u2", status: "paid", amount: 500 },
        { userId: "u1", status: "paid", amount: 250 },
        { userId: "u3", status: "paid", amount: 50 }
      ];
      assert.deepEqual(runAggregation(orders, buildPaidRevenuePipeline(100)), [
        { _id: "u2", totalSpent: 500, orderCount: 1 },
        { _id: "u1", totalSpent: 400, orderCount: 2 }
      ]);
    }
  }
]`
  },
  {
    id: "mongo-pagination-fill",
    stackId: "mongodb",
    track: "mongodb",
    language: "javascript",
    mode: "fill_logic",
    difficulty: "easy",
    estimatedMinutes: 8,
    title: "Fill Mongoose Pagination Query (skip, limit, lean)",
    prompt:
      "Complete `listUserTasks({ userId, page = 1, limit = 10 })` using global `Task` model.\n\n1. Calculate `skip = (safePage - 1) * safeLimit`.\n2. Query `Task.find({ owner: userId }).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean()`.\n3. Compute `totalPages = Math.max(1, Math.ceil(total / safeLimit))`.",
    marathiExplanation:
      "मोठ्या लिस्टसाठी सर्व documents एकत्र न काढता पानानुसार `skip` आणि `limit` लावायचे आहेत, आणि वेग वाढवण्यासाठी `.lean()` वापरायचं आहे.",
    functionName: "listUserTasks",
    hints: [
      "`const skip = (safePage - 1) * safeLimit;`",
      "`Task.find({ owner: userId }).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean()`"
    ],
    starterCode: `async function listUserTasks({ userId, page = 1, limit = 10 }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  // TODO: Compute skip

  const [items, total] = await Promise.all([
    // TODO: Query Task.find({ owner: userId }).sort(...).skip(...).limit(...).lean()
    [],
    Task.countDocuments({ owner: userId })
  ]);

  return {
    items,
    page: safePage,
    limit: safeLimit,
    total,
    totalPages: 1 // TODO: Compute totalPages
  };
}
`,
    referenceSolution: `async function listUserTasks({ userId, page = 1, limit = 10 }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (safePage - 1) * safeLimit;

  const [items, total] = await Promise.all([
    Task.find({ owner: userId }).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
    Task.countDocuments({ owner: userId })
  ]);

  return {
    items,
    page: safePage,
    limit: safeLimit,
    total,
    totalPages: Math.max(1, Math.ceil(total / safeLimit))
  };
}
`,
    testSuiteCode: `[
  {
    name: "Chains sort, skip, limit, and lean with accurate totalPages",
    run: async () => {
      const calls = {};
      const query = {
        sort: (s) => { calls.sort = s; return query; },
        skip: (n) => { calls.skip = n; return query; },
        limit: (n) => { calls.limit = n; return query; },
        lean: async () => { calls.lean = true; return [{ title: "Task 1" }]; }
      };
      globalThis.Task = {
        find: (f) => { calls.find = f; return query; },
        countDocuments: async () => 25
      };
      const res = await listUserTasks({ userId: "u7", page: 2, limit: 10 });
      assert.deepEqual(calls.find, { owner: "u7" });
      assert.deepEqual(calls.sort, { createdAt: -1 });
      assert.strictEqual(calls.skip, 10);
      assert.strictEqual(calls.limit, 10);
      assert.strictEqual(calls.lean, true);
      assert.strictEqual(res.total, 25);
      assert.strictEqual(res.totalPages, 3);
    }
  }
]`
  }
];
