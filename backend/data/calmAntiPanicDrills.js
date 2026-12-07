export const PANIC_RESCUE_PHRASES = [
  {
    id: "buy-time-1",
    situation: "Buy 5 Seconds to Think",
    phrase: "That is a good question. Let me take a moment to organize my thoughts.",
    tip: "Gives you 5 calm seconds to think without looking nervous or silent."
  },
  {
    id: "buy-time-2",
    situation: "Buy 5 Seconds to Think",
    phrase: "Let me think through how I used this in my project, and explain it clearly.",
    tip: "Shifts your brain toward your real project example so the answer flows naturally."
  },
  {
    id: "clarify-1",
    situation: "Question Feels Unclear",
    phrase: "Just to make sure I answer what you are looking for, do you mean in React frontend or backend API?",
    tip: "Clarifying politely shows confidence and saves you from answering the wrong thing."
  },
  {
    id: "clarify-2",
    situation: "Didn't Hear Properly",
    phrase: "Could you please repeat that last part once? My audio broke for a second.",
    tip: "Totally normal in online interviews — never guess a question you didn't hear cleanly."
  },
  {
    id: "forget-word-1",
    situation: "Forgot Exact Definition",
    phrase: "In simple words, it basically helps us handle this problem cleanly.",
    tip: "No need to recall textbook definitions — start speaking in plain everyday English."
  },
  {
    id: "forget-word-2",
    situation: "Forgot Technical Term",
    phrase: "I forgot the exact technical term right now, but let me explain how it works with an example.",
    tip: "Instead of freezing on a single missing word, jump straight into an example."
  },
  {
    id: "forget-syntax-1",
    situation: "Forgot Exact Code Syntax",
    phrase: "I may miss the exact method name right now, so let me explain the step-by-step logic first.",
    tip: "Interviewers care much more about your logic than memorized syntax."
  },
  {
    id: "stumble-1",
    situation: "Stumbled While Speaking",
    phrase: "Sorry, let me rephrase that sentence in a clearer way.",
    tip: "If you stumble on grammar, stay calm, say this line, and restart the sentence cleanly."
  },
  {
    id: "stumble-2",
    situation: "Going Too Fast / Anxious",
    phrase: "Let me slow down and break this into two simple points.",
    tip: "Gives you instant control over your pace and shows organized thinking."
  },
  {
    id: "dont-know-1",
    situation: "Don't Know the Answer",
    phrase: "I haven't worked deeply on that part yet, but I know the basics and I can pick it up quickly.",
    tip: "Sounds honest, confident, and shows a positive learning mindset."
  },
  {
    id: "dont-know-2",
    situation: "Never Used That Tool",
    phrase: "I have not used that specific tool yet, though I worked on a similar concept using Node.js.",
    tip: "Smoothly bridge from what you don't know to the real skills you do know."
  },
  {
    id: "bridge-proj-1",
    situation: "Connect Theory to Work",
    phrase: "I actually solved something very similar when I built my recent MERN project.",
    tip: "Turns any dry theoretical question into a comfortable story about your own code."
  },
  {
    id: "output-q-1",
    situation: "Tricky Output Question",
    phrase: "Let me trace this code line by line from top to bottom before giving the final output.",
    tip: "Slows down rushed mistakes and lets the interviewer follow your thought process."
  },
  {
    id: "bug-q-1",
    situation: "Debugging Question",
    phrase: "First I would reproduce the issue, inspect browser network logs and server errors, and then fix the root cause.",
    tip: "A reliable 3-step debugging answer that works for almost any troubleshooting question."
  },
  {
    id: "ask-back-1",
    situation: "Check If Enough Detail",
    phrase: "That covers the main idea — would you like me to go deeper into the code or move to the next point?",
    tip: "Stops rambling and signals respect for the interviewer's time."
  },
  {
    id: "wrap-up-1",
    situation: "End an Answer Cleanly",
    phrase: "So overall, that is how I solved the issue and improved the app.",
    tip: "Use this closing line whenever you aren't sure how to end your explanation."
  }
];

export const BUILT_IN_ANTI_PANIC_DRILLS = [
  // 1-8: JavaScript & TypeScript
  {
    id: "builtin-js-closure",
    category: "JavaScript",
    question: "What is a closure in JavaScript? Explain with an example.",
    quickHint: "Inner function remembers outer function variables even after outer function returns.",
    starterPhrase: "A closure happens when an inner function remembers variables from its outer function...",
    step1Meaning: "A closure gives an inner function access to its outer function's variables even after the outer function finishes.",
    step2Example: "For example, I use closures in custom debounce functions or private counter helpers so state stays saved safely.",
    step3Benefit: "It keeps data private and avoids polluting the global scope.",
    easyEnglishAnswer: "A closure happens when an inner function remembers variables from its outer function even after the outer function finishes running. For example, we use closures to build debounce functions or keep counter data private without putting variables in the global scope."
  },
  {
    id: "builtin-js-promises",
    category: "JavaScript",
    question: "What is the difference between Promises and async/await?",
    quickHint: "async/await is cleaner syntax built on top of Promises, using try/catch for errors.",
    starterPhrase: "Both handle async tasks, and async/await is simply cleaner syntax built over Promises...",
    step1Meaning: "A Promise represents a future async result with .then() and .catch(), while async/await makes it read like normal step-by-step code.",
    step2Example: "In API calls, using await with try/catch avoids long nested .then() chains.",
    step3Benefit: "It makes asynchronous backend and React code much easier to read, debug, and maintain.",
    easyEnglishAnswer: "Both handle asynchronous tasks, and async/await is simply cleaner syntax built on top of Promises. Instead of writing long .then() chains, async/await lets us write code line by line and handle errors cleanly inside a try/catch block."
  },
  {
    id: "builtin-js-debounce",
    category: "JavaScript",
    question: "What is the difference between debouncing and throttling?",
    quickHint: "Debounce waits after typing stops; Throttle runs at fixed time intervals.",
    starterPhrase: "Debouncing delays a function until the user pauses, while throttling limits how often it runs...",
    step1Meaning: "Debouncing runs a function only after user activity pauses for a set time, while throttling runs it at most once every fixed interval.",
    step2Example: "I use debouncing on search inputs so the API fires after the user stops typing, and throttling on scroll events.",
    step3Benefit: "Both save unnecessary API calls and keep the UI smooth and responsive.",
    easyEnglishAnswer: "Debouncing delays a function until the user stops an action, like typing in a search box, so we don't call the API on every single keystroke. Throttling lets a function run once per time interval, which is great for scroll or resize events."
  },
  {
    id: "builtin-js-this",
    category: "JavaScript",
    question: "What is 'this' in JavaScript, and what do call, apply, and bind do?",
    quickHint: "'this' refers to the caller object; call/apply invoke immediately, bind returns a new function.",
    starterPhrase: "In JavaScript, 'this' points to the object calling the function...",
    step1Meaning: "The 'this' keyword points to the object executing the current function, while call, apply, and bind let us set it manually.",
    step2Example: "call passes arguments one by one, apply passes them as an array, and bind returns a new function to invoke later.",
    step3Benefit: "Knowing how 'this' binds prevents unexpected undefined bugs in callbacks and class methods.",
    easyEnglishAnswer: "In JavaScript, 'this' usually points to the object that calls the function. Using call, apply, and bind, we can control what 'this' refers to: call and apply run the function right away, while bind creates a reusable function with 'this' locked in."
  },
  {
    id: "builtin-js-hoisting",
    category: "JavaScript",
    question: "Explain var, let, const and what Hoisting means.",
    quickHint: "var is hoisted as undefined and function-scoped; let/const are block-scoped with TDZ.",
    starterPhrase: "Hoisting means JavaScript allocates memory for declarations before executing code...",
    step1Meaning: "var is function-scoped and starts as undefined when hoisted, whereas let and const are block-scoped and stay in the Temporal Dead Zone until initialized.",
    step2Example: "We use const by default for fixed values and references, and let only when a variable needs reassignment.",
    step3Benefit: "Using const and let avoids accidental global leaks and confusing hoisting bugs.",
    easyEnglishAnswer: "Hoisting means JavaScript moves declarations to memory before running code. Variables declared with var start as undefined and are function-scoped, while let and const are block-scoped and throw an error if accessed before their line. So in modern JS, we stick to const and let."
  },
  {
    id: "builtin-js-equality",
    category: "JavaScript",
    question: "What is the difference between == and === in JavaScript?",
    quickHint: "== converts types automatically; === checks both value and data type strictly.",
    starterPhrase: "Double equals checks value after converting types, while triple equals checks both value and type...",
    step1Meaning: "== performs automatic type coercion before comparing, while === checks strict equality without changing types.",
    step2Example: "For example, 5 == '5' is true, whereas 5 === '5' is false because one is a number and one is a string.",
    step3Benefit: "Always using === prevents subtle comparison bugs in API checks and React conditions.",
    easyEnglishAnswer: "Double equals (==) converts data types before comparing, so 5 == '5' returns true. Triple equals (===) checks both value and type strictly, so 5 === '5' returns false. Using === is safer and prevents unexpected bugs."
  },
  {
    id: "builtin-js-copy",
    category: "JavaScript",
    question: "What is the difference between shallow copy and deep copy?",
    quickHint: "Spread (...) copies top level only; deep copy clones nested objects too.",
    starterPhrase: "A shallow copy duplicates only the top level, while a deep copy clones every nested object...",
    step1Meaning: "In a shallow copy, nested objects still share the same memory reference, while a deep copy creates completely independent nested data.",
    step2Example: "Using {...user} makes a shallow copy, whereas structuredClone(user) makes a full deep copy.",
    step3Benefit: "This matters in React state updates so we never mutate existing objects by mistake.",
    easyEnglishAnswer: "A shallow copy only duplicates top-level properties, so nested objects still point to the original reference. A deep copy using structuredClone creates a completely separate copy at all levels, which helps keep React state updates safe and immutable."
  },
  {
    id: "builtin-ts-why",
    category: "TypeScript",
    question: "Why do teams prefer TypeScript over plain JavaScript?",
    quickHint: "Catches type mistakes at compile time before code reaches production, plus smart autocomplete.",
    starterPhrase: "TypeScript adds static types to JavaScript so we catch bugs before running the code...",
    step1Meaning: "TypeScript adds type checking on top of JavaScript to verify API payloads, props, and function arguments during development.",
    step2Example: "For example, if an API response renames a field, TypeScript immediately flags every broken file in VS Code.",
    step3Benefit: "It prevents runtime undefined crashes, gives great IDE autocomplete, and makes team collaboration safer.",
    easyEnglishAnswer: "TypeScript adds static types to JavaScript so we catch typos and mismatched data types right in the editor before running the app. It also gives clear autocomplete for React props and API responses, making large codebases much safer to maintain."
  },

  // 9-16: React.js
  {
    id: "builtin-useeffect",
    category: "React.js",
    question: "What is useEffect and why do we pass an empty array []?",
    quickHint: "Runs side effects like API calls after render; [] makes it run only once on page load.",
    starterPhrase: "useEffect is a React hook used to run side effects like API calls...",
    step1Meaning: "useEffect runs code after React renders the component on screen, such as fetching data or setting timers.",
    step2Example: "For example, when my dashboard opens, I call the backend API inside useEffect to load user data.",
    step3Benefit: "Passing an empty dependency array [] tells React to run that API call only once on mount, not on every re-render.",
    easyEnglishAnswer: "useEffect is a React hook used to run side effects like API calls after the component renders. For example, I use it to fetch dashboard data when a page loads. Passing an empty array [] ensures the API runs only once when the component mounts instead of looping on every render."
  },
  {
    id: "builtin-state-props",
    category: "React.js",
    question: "What is the difference between state and props in React?",
    quickHint: "Props = read-only data from parent; State = changeable data owned inside the component.",
    starterPhrase: "The main difference is that props come from a parent component, while state lives inside...",
    step1Meaning: "Props are read-only inputs passed from parent to child, whereas state is mutable data owned by the component.",
    step2Example: "For example, I pass a user's name as a prop to a Card, while a search input value is stored in useState.",
    step3Benefit: "This clear separation makes components predictable, reusable, and easy to update.",
    easyEnglishAnswer: "The main difference is that props come from a parent component and are read-only, while state lives inside the component and can change. For instance, button labels can be passed via props, whereas form input values use state so the UI re-renders when the user types."
  },
  {
    id: "builtin-react-context",
    category: "React.js",
    question: "What is prop drilling and how do Context API or Redux solve it?",
    quickHint: "Passing props through unused middle components -> Context/Redux shares global state directly.",
    starterPhrase: "Prop drilling happens when we pass data down through several layers of components...",
    step1Meaning: "Prop drilling means passing props through middle components that don't need them just to reach a deep child component.",
    step2Example: "In StudyFlow, logged-in user data is stored in AuthContext so the Navbar and pages can read it directly.",
    step3Benefit: "Context API works cleanly for auth or theme, while Redux Toolkit is great for large complex state.",
    easyEnglishAnswer: "Prop drilling happens when we pass data through multiple middle components just to reach a deeply nested component. Context API or Redux Toolkit solves this by holding shared data like auth user or cart items in a central place so any component can access it directly."
  },
  {
    id: "builtin-react-memo",
    category: "React.js",
    question: "What is the difference between useMemo and useCallback?",
    quickHint: "useMemo caches a computed value; useCallback caches a function reference.",
    starterPhrase: "Both optimize performance: useMemo caches a value, while useCallback caches a function...",
    step1Meaning: "useMemo remembers the result of an expensive calculation, while useCallback remembers the function definition itself between renders.",
    step2Example: "For instance, I use useMemo when filtering large lists, and useCallback when passing click handlers into memoized child components or effects.",
    step3Benefit: "This avoids unnecessary re-computations and prevents extra child re-renders.",
    easyEnglishAnswer: "Both are React performance hooks: useMemo caches a calculated value like a filtered array so it doesn't recompute on every render, while useCallback caches a function reference so child components or useEffect don't see it as a brand new function each time."
  },
  {
    id: "builtin-react-useref",
    category: "React.js",
    question: "When do we use useRef in React?",
    quickHint: "Two uses: accessing DOM nodes directly, or storing mutable values without triggering re-renders.",
    starterPhrase: "useRef lets us store a mutable value or reference a DOM element without causing re-renders...",
    step1Meaning: "Unlike useState, updating ref.current does not trigger a component re-render, and ref can attach directly to DOM elements.",
    step2Example: "In our Calm Coach timers, I used refs to store interval timestamps cleanly, and refs also help focus an input field.",
    step3Benefit: "It keeps timers, DOM references, and background flags clean and free from stale closure issues.",
    easyEnglishAnswer: "We use useRef in two main situations: first, to access DOM elements like auto-focusing an input box, and second, to store timer IDs or timestamps that need to persist across renders without triggering a UI re-render."
  },
  {
    id: "builtin-react-vdom",
    category: "React.js",
    question: "What is Virtual DOM and how does reconciliation work?",
    quickHint: "Lightweight JS tree copy; React diffs old vs new Virtual DOM and updates only changed real DOM nodes.",
    starterPhrase: "The Virtual DOM is a lightweight JavaScript representation of the real browser DOM...",
    step1Meaning: "Whenever state changes, React builds a new Virtual DOM tree and compares it with the previous one in a process called reconciliation.",
    step2Example: "Instead of rebuilding the whole webpage, React updates only the exact text or element that changed.",
    step3Benefit: "This batched, minimal update keeps the browser interface fast and smooth.",
    easyEnglishAnswer: "The Virtual DOM is a lightweight JavaScript copy of the real DOM. When state changes, React compares the new Virtual DOM with the previous one—called reconciliation—and updates only the changed parts of the real DOM instead of refreshing the whole page."
  },
  {
    id: "builtin-react-keys",
    category: "React.js",
    question: "Why are unique keys important in React lists, and why avoid array index?",
    quickHint: "Keys track which item moved/changed; array index shifts when items are added or deleted.",
    starterPhrase: "Keys help React identify each list item when items are added, removed, or reordered...",
    step1Meaning: "A key is a stable ID that tells React which specific item belongs to which DOM node during reconciliation.",
    step2Example: "Using a MongoDB _id as the key stays accurate, whereas using array index causes wrong input states when deleting rows.",
    step3Benefit: "Stable unique keys prevent UI glitches and make list updates much faster.",
    easyEnglishAnswer: "Keys help React track each item in a list when rows are added, deleted, or sorted. Using an array index can mix up component state if the list order changes, so we always prefer a unique ID like database _id."
  },
  {
    id: "builtin-react-forms",
    category: "React.js",
    question: "What is the difference between controlled and uncontrolled components?",
    quickHint: "Controlled = React state controls input value; Uncontrolled = browser DOM holds it via ref.",
    starterPhrase: "In a controlled component, React state manages the input value on every change...",
    step1Meaning: "A controlled input uses value and onChange linked to useState, while an uncontrolled input reads data from the DOM using a ref on submit.",
    step2Example: "Most login and search forms use controlled inputs so we can validate live and show errors immediately.",
    step3Benefit: "Controlled forms give complete control over validation, formatting, and button disabled states.",
    easyEnglishAnswer: "In a controlled component, React state controls the input's value through value and onChange props. In an uncontrolled component, the DOM itself stores the value and we read it with a ref. Controlled forms are preferred when we need live validation."
  },

  // 17-24: Node.js & Express.js
  {
    id: "builtin-eventloop",
    category: "Node.js",
    question: "Explain the Node.js Event Loop in simple words.",
    quickHint: "Slow tasks (DB/API) run in the background while the main thread keeps serving new users.",
    starterPhrase: "The Event Loop lets Node.js handle many requests without waiting for slow tasks...",
    step1Meaning: "Even though JavaScript runs on one main thread, the Event Loop manages async tasks in the background.",
    step2Example: "When an API waits for MongoDB or a timer, Node moves on to serve other users and runs the callback once ready.",
    step3Benefit: "This non-blocking behavior makes Node.js fast and scalable for I/O-heavy web applications.",
    easyEnglishAnswer: "The Event Loop lets Node.js handle many requests without waiting for slow operations. When a database query or API call starts, Node does not block the main thread. Once the async work finishes, the Event Loop picks up the callback and sends the response."
  },
  {
    id: "builtin-middleware",
    category: "Express.js",
    question: "What is middleware in Express.js? Give an example.",
    quickHint: "Think of it as a security gatekeeper between request and controller using next().",
    starterPhrase: "Middleware is simply a function that runs between the request and the response...",
    step1Meaning: "Middleware is a function with access to req, res, and next that runs before the final route controller.",
    step2Example: "For example, I wrote an auth middleware to check the JWT token, and used express.json() to parse JSON bodies.",
    step3Benefit: "It keeps security checks, logging, and error handling clean in one reusable place instead of repeating code.",
    easyEnglishAnswer: "Middleware is simply a function that runs between the incoming request and the final response. It can inspect req and res, and then call next() to continue. In my Express apps, I use middleware for JSON parsing, JWT authentication checks, and centralized error handling."
  },
  {
    id: "builtin-put-patch",
    category: "Express.js",
    question: "What is the difference between PUT and PATCH in REST APIs?",
    quickHint: "PUT replaces the whole resource; PATCH updates only specific fields.",
    starterPhrase: "Both update data, where PUT replaces the full record and PATCH updates specific fields...",
    step1Meaning: "PUT sends a complete updated object to replace an existing resource, while PATCH sends only the fields that need changing.",
    step2Example: "For updating only a user's profile title or task completed status, PATCH is lighter than sending all fields via PUT.",
    step3Benefit: "Choosing the right method keeps REST APIs clean and saves bandwidth.",
    easyEnglishAnswer: "In REST APIs, PUT is used to replace an entire resource with new data, whereas PATCH updates only the specific fields you send, like toggling a single checkbox or editing a title."
  },
  {
    id: "builtin-401-403",
    category: "Express.js",
    question: "What is the difference between 401 and 403 HTTP status codes?",
    quickHint: "401 = Not authenticated (who are you?); 403 = Authenticated, but no permission.",
    starterPhrase: "401 means the user is not logged in or has an invalid token, while 403 means access is forbidden...",
    step1Meaning: "401 Unauthorized means missing or invalid authentication credentials, while 403 Forbidden means the user is logged in but lacks role permission.",
    step2Example: "If a regular user tries to call an admin-only delete API, the server returns 403.",
    step3Benefit: "Accurate status codes help frontend UI decide whether to redirect to login or show a permission message.",
    easyEnglishAnswer: "401 means authentication failed—either no token was sent or the token expired. 403 means the user is authenticated, so we know who they are, but they don't have permission for that action, like a normal user accessing an admin route."
  },
  {
    id: "builtin-error-handler",
    category: "Express.js",
    question: "How do you implement centralized error handling in Express?",
    quickHint: "Pass caught errors with next(err) to one 4-parameter middleware (err, req, res, next).",
    starterPhrase: "Centralized error handling uses one dedicated middleware with four parameters: err, req, res, next...",
    step1Meaning: "Instead of writing duplicate error formatting in every controller, controllers call next(error) and one global middleware sends the JSON response.",
    step2Example: "I wrap async logic in try/catch, pass any unexpected error to next(error), and log stack details safely on the server.",
    step3Benefit: "It keeps controllers clean, ensures consistent JSON errors, and hides internal stack traces in production.",
    easyEnglishAnswer: "In Express, I create one global error middleware at the bottom of app.js taking four arguments: err, req, res, and next. Controllers simply forward errors with next(error), so every error gets formatted consistently without repeating response logic."
  },
  {
    id: "builtin-cors",
    category: "Express.js",
    question: "What is CORS and how do you configure it safely?",
    quickHint: "Browser blocks cross-origin requests by default; whitelist only your frontend domain.",
    starterPhrase: "CORS is a browser security rule that controls requests between different origins...",
    step1Meaning: "By default, browsers block JavaScript on one domain or port from reading API responses on another origin unless CORS headers allow it.",
    step2Example: "When React runs on localhost:5173 and Express on localhost:5000, I configure the cors package with my allowed frontend origin and credentials: true.",
    step3Benefit: "Proper CORS whitelisting protects users while allowing our trusted frontend to send cookies and headers.",
    easyEnglishAnswer: "CORS stands for Cross-Origin Resource Sharing. Browsers block requests across different ports or domains for security, so in Express I configure the cors middleware with our allowed frontend URL and credentials enabled."
  },
  {
    id: "builtin-req-parts",
    category: "Express.js",
    question: "Explain the difference between req.params, req.query, and req.body.",
    quickHint: "params = URL path /:id; query = ?search=...; body = JSON/form payload.",
    starterPhrase: "req.params reads dynamic URL segments, req.query reads URL query strings, and req.body reads posted data...",
    step1Meaning: "req.params extracts path variables like /users/:id, req.query extracts ?key=value filters, and req.body holds JSON or form payloads.",
    step2Example: "I use req.params.id to load a single item, req.query for pagination/search, and req.body in POST/PUT requests after express.json().",
    step3Benefit: "Following this convention keeps routes predictable and easy to test in Postman.",
    easyEnglishAnswer: "In Express, req.params gets dynamic route parameters like /users/:id, req.query gets optional URL filters like ?page=2&search=react, and req.body holds data submitted in POST or PUT requests once parsed by express.json()."
  },
  {
    id: "builtin-node-streams",
    category: "Node.js",
    question: "What are Streams and Worker Threads in Node.js?",
    quickHint: "Streams handle large files chunk-by-chunk; Worker Threads offload heavy CPU tasks.",
    starterPhrase: "Streams process large data in small chunks, while Worker Threads handle CPU-heavy tasks...",
    step1Meaning: "Streams read or write large files piece by piece instead of loading everything into RAM, while Worker Threads run heavy CPU math off the main thread.",
    step2Example: "For large file downloads or logs we pipe streams, and for heavy image/PDF processing Worker Threads keep the event loop responsive.",
    step3Benefit: "They prevent memory crashes and keep API latency low under heavy loads.",
    easyEnglishAnswer: "Streams let Node.js process large files or network data chunk by chunk instead of filling up memory. Worker Threads run heavy CPU tasks in separate threads so they don't freeze the main Event Loop."
  },

  // 25-32: MongoDB, SQL & Redis
  {
    id: "builtin-mongo-index",
    category: "MongoDB",
    question: "Why do we use indexes in MongoDB, and is there any trade-off?",
    quickHint: "Like a book's index — fast search reads, with slight extra storage and write overhead.",
    starterPhrase: "An index works like a book's table of contents to find documents fast...",
    step1Meaning: "An index lets MongoDB locate matching documents quickly without scanning the entire collection.",
    step2Example: "For example, adding an index on user email makes login queries instant even with thousands of users.",
    step3Benefit: "The trade-off is that indexes take extra disk space and slightly slow down inserts and updates.",
    easyEnglishAnswer: "An index works like a book's index so MongoDB can find data fast without scanning every document. For example, indexing the email field speeds up login lookups. The only trade-off is that indexes use extra storage and add minor overhead during writes."
  },
  {
    id: "builtin-mongo-embed",
    category: "MongoDB",
    question: "When should you embed documents vs reference them in MongoDB?",
    quickHint: "Embed small tightly-owned data (subtasks/address); Reference large or shared data (userId).",
    starterPhrase: "I embed small data that belongs only to one parent, and reference large or shared data by ID...",
    step1Meaning: "Embedding stores nested objects inside one document for single-query reads, while referencing saves an ObjectId pointing to another collection.",
    step2Example: "In StudyFlow, subtasks are embedded inside each Day object, while documents reference userId because a user owns many files.",
    step3Benefit: "Good schema modeling avoids hitting the 16MB document limit and keeps queries fast.",
    easyEnglishAnswer: "I embed data when it is small and always read together with the parent, like subtasks inside a roadmap day. I use referencing with ObjectId and populate() when data grows unbounded or is shared across records, like linking documents to a user."
  },
  {
    id: "builtin-mongo-agg",
    category: "MongoDB",
    question: "Explain MongoDB Aggregation Pipeline ($match, $group, $lookup).",
    quickHint: "Data passes through stages: $match filters -> $group aggregates totals -> $lookup joins collections.",
    starterPhrase: "The aggregation pipeline transforms documents step by step through stages...",
    step1Meaning: "Aggregation runs documents sequentially through pipeline stages to filter, group, calculate totals, or join collections.",
    step2Example: "For analytics, $match picks completed orders, $group calculates total revenue, and $lookup pulls user names from the Users collection.",
    step3Benefit: "Doing this in the database is much faster than fetching thousands of records into Node.js.",
    easyEnglishAnswer: "MongoDB Aggregation processes documents step by step through stages. For example, $match filters matching records, $group computes sums or averages, and $lookup joins related data from another collection right inside the database."
  },
  {
    id: "builtin-mongo-find",
    category: "MongoDB",
    question: "What is the difference between find(), findOne(), and findById()?",
    quickHint: "find() -> array (possibly empty); findOne() -> first match or null; findById() -> lookup by _id.",
    starterPhrase: "find returns an array of documents, while findOne returns just the first matching object or null...",
    step1Meaning: "find() always returns an array of matching documents, whereas findOne() returns a single document object or null if none match.",
    step2Example: "findById(id) is a handy Mongoose shortcut for findOne({ _id: id }).",
    step3Benefit: "Checking for null with findOne avoids bugs because an empty array [] from find() is still truthy in JavaScript.",
    easyEnglishAnswer: "find() returns an array of all matching documents, while findOne() returns just one document or null. Checking if(!user) works reliably with findOne() or findById(), whereas an empty array [] from find() is truthy."
  },
  {
    id: "builtin-mongoose-validate",
    category: "MongoDB",
    question: "How does Mongoose validation work, and is unique: true a validator?",
    quickHint: "Mongoose checks required/min/enum before save; unique: true creates a MongoDB index, not a validator.",
    starterPhrase: "Mongoose validates fields before saving, though unique: true actually creates a database index...",
    step1Meaning: "Mongoose schema rules like required, min, and enum validate data in Node before saving, whereas unique: true builds a unique index inside MongoDB.",
    step2Example: "If two users register with the same email, MongoDB throws a duplicate key error (code 11000), which we map to HTTP 409.",
    step3Benefit: "We also check existing users explicitly and handle index errors cleanly for clear API feedback.",
    easyEnglishAnswer: "Mongoose runs schema validators like required and enum before saving to MongoDB. However, unique: true is not a validator—it creates a unique index in MongoDB that throws a duplicate key error (E11000), which we handle cleanly in our controller."
  },
  {
    id: "builtin-sql-nosql",
    category: "Databases",
    question: "What is the difference between SQL (PostgreSQL/MySQL) and NoSQL (MongoDB)?",
    quickHint: "SQL = structured tables, JOINs, strict ACID; NoSQL = flexible JSON documents, easy scaling.",
    starterPhrase: "SQL databases store structured rows in fixed tables, while NoSQL stores flexible documents...",
    step1Meaning: "Relational SQL databases enforce fixed schemas and relationships using primary/foreign keys and JOINs, while NoSQL databases like MongoDB store JSON-like BSON documents.",
    step2Example: "Banking systems often prefer SQL for strict multi-table transactions, while fast-evolving apps like content workspaces fit MongoDB well.",
    step3Benefit: "Understanding both helps us pick the right tool rather than forcing one database for every case.",
    easyEnglishAnswer: "SQL databases organize data into fixed tables with rows, columns, and JOIN queries, making them great for complex relational integrity. MongoDB stores flexible JSON-like documents, which speeds up development when schemas evolve rapidly."
  },
  {
    id: "builtin-redis",
    category: "Caching",
    question: "How does Redis caching work (cache-aside pattern & TTL)?",
    quickHint: "Check Redis RAM first -> if miss, query DB, store in Redis with TTL expiry, and return fast.",
    starterPhrase: "Redis stores frequently read data in memory so APIs respond much faster...",
    step1Meaning: "In the cache-aside pattern, the API checks Redis first; on a cache hit it returns immediately, and on a miss it queries the database and caches the result with a TTL.",
    step2Example: "Product listings or dashboard stats that rarely change can be cached for 5 minutes (TTL = 300s).",
    step3Benefit: "This reduces database load dramatically and cuts response time down to a few milliseconds.",
    easyEnglishAnswer: "Redis is an in-memory store used for caching. When an API request arrives, we check Redis first. If the data is there, we return it instantly; if not, we fetch from MongoDB, save a copy in Redis with a TTL expiry time, and return it."
  },
  {
    id: "builtin-db-pool",
    category: "Databases",
    question: "What is database connection pooling and why does it matter?",
    quickHint: "Reuses open DB connections instead of opening a costly new connection on every request.",
    starterPhrase: "Connection pooling reuses existing open database connections instead of creating a new one per request...",
    step1Meaning: "Opening a new TCP and auth handshake to a database on every API call is slow, so a pool keeps a small set of ready connections open.",
    step2Example: "Mongoose automatically manages a connection pool once mongoose.connect() runs at server startup.",
    step3Benefit: "Reusing pooled connections lowers latency and prevents overloading database memory under traffic spikes.",
    easyEnglishAnswer: "Creating a new database connection on every single API request is very slow. Connection pooling keeps a pool of open connections ready so requests can reuse them right away, improving speed and stability under load."
  },

  // 33-38: Auth, Security & Production
  {
    id: "builtin-jwt",
    category: "Authentication",
    question: "How does JWT authentication work in a MERN app?",
    quickHint: "User logs in -> Server creates signed token -> Middleware verifies token on protected routes.",
    starterPhrase: "Basically, JWT is a secure token created when a user logs in...",
    step1Meaning: "JWT is a small signed token used to verify a logged-in user without storing session state on the server.",
    step2Example: "In my project, when a user logs in, Express checks the password, signs a JWT, and sends it to the client.",
    step3Benefit: "On every protected API request, auth middleware verifies that token so only authorized users get access.",
    easyEnglishAnswer: "Basically, JWT is a secure token created when a user logs in. In my project, after checking the email and password, the backend creates a JWT and sends it back. Then on every protected API request, middleware verifies this token to make sure the user is authorized."
  },
  {
    id: "builtin-cookies",
    category: "Security",
    question: "Why are HttpOnly cookies safer than LocalStorage for tokens?",
    quickHint: "JavaScript cannot read HttpOnly cookies, protecting tokens if an XSS script runs.",
    starterPhrase: "HttpOnly cookies cannot be read by JavaScript, which protects tokens from XSS attacks...",
    step1Meaning: "Anything in localStorage can be read by JavaScript, so an XSS bug could steal the token, whereas HttpOnly cookies are hidden from document.cookie.",
    step2Example: "When set with httpOnly: true, secure: true, and sameSite: 'strict', the browser sends the cookie automatically and safely.",
    step3Benefit: "It significantly reduces the risk of session hijacking.",
    easyEnglishAnswer: "Tokens stored in localStorage can be accessed by any JavaScript running on the page, making them vulnerable to XSS attacks. An HttpOnly cookie cannot be read via JavaScript and is sent automatically by the browser on matching requests."
  },
  {
    id: "builtin-bcrypt",
    category: "Security",
    question: "Why do we hash passwords with bcrypt instead of encrypting or plain text?",
    quickHint: "Hashing is one-way with a unique salt; nobody can reverse it even if the DB leaks.",
    starterPhrase: "We hash passwords with bcrypt because hashing is one-way and cannot be reversed...",
    step1Meaning: "Unlike encryption, hashing cannot be decrypted back to the original password, and bcrypt automatically adds a random salt.",
    step2Example: "During signup I run bcrypt.hash(password, 12), and during login I use bcrypt.compare() to verify.",
    step3Benefit: "Even if the database is leaked, attackers cannot read user passwords.",
    easyEnglishAnswer: "We never store plain-text passwords because a database breach would expose every user. Using bcrypt adds a salt and creates a slow one-way hash, so even we cannot decrypt passwords—during login, bcrypt.compare() checks if the hash matches."
  },
  {
    id: "builtin-xss-inj",
    category: "Security",
    question: "How do you protect a MERN app from XSS and NoSQL Injection?",
    quickHint: "Validate/whitelist req.body fields, sanitize HTML, and avoid raw query objects from user input.",
    starterPhrase: "To prevent injection and XSS, we validate all user inputs and whitelist allowed fields...",
    step1Meaning: "XSS injects malicious scripts into rendered HTML, while NoSQL Injection sends operators like $gt or $ne inside request objects.",
    step2Example: "I explicitly pick allowed fields from req.body instead of passing req.body directly to Mongoose, and escape regex inputs.",
    step3Benefit: "Strict validation, Helmet headers, and safe React escaping block common web attacks.",
    easyEnglishAnswer: "To prevent NoSQL injection, I always validate input types and pick specific fields from req.body instead of passing raw user objects into MongoDB queries. To block XSS, I rely on React's automatic escaping, sanitize any rich HTML, and set Helmet security headers."
  },
  {
    id: "builtin-docker-cicd",
    category: "Deployment",
    question: "What are Docker and CI/CD in simple terms?",
    quickHint: "Docker packages app + environment into one container; CI/CD auto-tests and deploys on push.",
    starterPhrase: "Docker packages the app and all its dependencies so it runs the same everywhere...",
    step1Meaning: "Docker wraps your code, Node version, and dependencies into a portable container, while CI/CD automates testing and deploying whenever code is pushed.",
    step2Example: "With a GitHub Actions workflow, pushing to main runs lint and tests automatically before deploying.",
    step3Benefit: "It avoids 'works on my machine' issues and catches bugs before users ever see them.",
    easyEnglishAnswer: "Docker packages an app together with its exact runtime and dependencies so it behaves the same on laptops and servers. CI/CD uses tools like GitHub Actions to run tests and deploy automatically whenever code is pushed."
  },
  {
    id: "builtin-deploy-flow",
    category: "Deployment",
    question: "Walk me through how you deploy a MERN app to production.",
    quickHint: "Build React bundle -> Push Backend to Render/Railway -> Connect MongoDB Atlas -> Set .env & CORS.",
    starterPhrase: "To deploy a MERN app, I set up MongoDB Atlas, deploy the backend, and serve the frontend build...",
    step1Meaning: "We separate development from production by hosting the database on MongoDB Atlas and serving optimized Vite/React builds.",
    step2Example: "In production, I store JWT_SECRET and MONGO_URI in hosting environment variables, enable CORS for the live URL, and verify health endpoints.",
    step3Benefit: "This ensures the live app runs securely, serves fast minified bundles, and logs errors cleanly.",
    easyEnglishAnswer: "First, I create a production React build using Vite and connect the backend to MongoDB Atlas. Then I host the Express server on a platform like Render with environment variables like MONGO_URI and JWT_SECRET configured securely, and test all live endpoints."
  },

  // 39-50: Projects, Debugging, DSA & HR
  {
    id: "builtin-project",
    category: "Project",
    question: "Tell me about your main MERN project and what you built.",
    quickHint: "Cover 3 things: Project purpose -> Tech stack used -> Features you personally built.",
    starterPhrase: "One of my main projects is a full-stack web app built with React, Node, and MongoDB...",
    step1Meaning: "It is a MERN web application designed to help users manage workflows cleanly in one place.",
    step2Example: "I built the React UI components, wrote REST APIs in Express with JWT auth, and designed the MongoDB schemas.",
    step3Benefit: "This taught me how to connect frontend state, API validation, and database queries smoothly end-to-end.",
    easyEnglishAnswer: "One of my main projects is a full-stack web application built with React, Node.js, Express, and MongoDB. I built reusable React UI screens, created REST APIs with JWT authentication, and structured MongoDB models. Working on it end-to-end gave me real confidence in debugging and deployment."
  },
  {
    id: "builtin-req-res-cycle",
    category: "Architecture",
    question: "Explain the complete request-response flow when a user clicks Submit in React.",
    quickHint: "React click -> Axios POST + JWT -> Express middleware -> Controller -> MongoDB -> JSON response -> UI updates.",
    starterPhrase: "When the user clicks submit, React sends an HTTP request using Axios to our Express server...",
    step1Meaning: "React collects the form state and sends an HTTP request with the auth token to the backend endpoint.",
    step2Example: "Express routes the request through auth middleware to the controller, which updates MongoDB via Mongoose and returns a JSON status.",
    step3Benefit: "Back on the frontend, React reads that JSON response, updates state, and shows loading or success feedback.",
    easyEnglishAnswer: "When a user clicks submit, React triggers an Axios call with the payload and auth token. Express runs middleware checks, routes to the controller, queries or updates MongoDB through Mongoose, and sends back a JSON response so React updates the UI."
  },
  {
    id: "builtin-pagination",
    category: "Architecture",
    question: "How do you implement search, filtering, and pagination cleanly?",
    quickHint: "Query params ?page=1&limit=10&search=react -> MongoDB skip/limit + safe regex + frontend debounce.",
    starterPhrase: "We handle pagination on the backend using page and limit query parameters with skip and limit...",
    step1Meaning: "Instead of loading thousands of rows at once, the frontend asks for one page at a time via req.query.",
    step2Example: "On the backend I calculate skip = (page - 1) * limit, escape search strings cleanly, and return items with total count.",
    step3Benefit: "Combined with debounced search inputs, pages load fast even on slow connections.",
    easyEnglishAnswer: "On the frontend, I debounce the search input and send page, limit, and search values as query params. On the backend, I escape the search text safely and use MongoDB .skip() and .limit() to return only that page plus the total count."
  },
  {
    id: "builtin-bug",
    category: "Debugging",
    question: "Tell me about a tough bug you solved recently.",
    quickHint: "Describe: What broke -> Checked Network/Server logs -> Found root cause -> Fixed & tested.",
    starterPhrase: "Recently, I faced an issue where an API request was failing or returning wrong data...",
    step1Meaning: "I noticed a bug where the frontend UI was not updating properly after an API call.",
    step2Example: "I checked the browser Network tab and backend logs, reproduced the exact steps, and found a missing validation check.",
    step3Benefit: "After fixing it and testing edge cases, the flow worked reliably without errors.",
    easyEnglishAnswer: "Recently, I faced a bug where updated data was not showing correctly on screen. I opened the browser Network tab and server logs, reproduced the issue step by step, and found an edge case in request handling. Fixing the validation and adding clear error handling resolved it cleanly."
  },
  {
    id: "builtin-prod-debug",
    category: "Debugging",
    question: "How do you debug an API returning a 500 Internal Server Error?",
    quickHint: "Check browser Network payload -> Read backend error stack trace -> Reproduce -> Test edge cases.",
    starterPhrase: "When I see a 500 error, I check the browser Network tab and then inspect the server logs...",
    step1Meaning: "A 500 error indicates an unhandled exception on the server side.",
    step2Example: "First I look at the request URL and body in DevTools Network tab, then read the exact line number in backend logs to spot null references or DB errors.",
    step3Benefit: "Fixing the root cause and adding explicit 400 validation checks keeps future errors informative.",
    easyEnglishAnswer: "First, I inspect the failed request payload and headers in the browser Network tab. Next, I check the backend server logs and stack trace to locate the exact line failing—usually a null check or async error—fix it, and verify in Postman."
  },
  {
    id: "builtin-dsa-bigo",
    category: "DSA",
    question: "What is Time Complexity (Big-O), and how do you optimize an O(n²) loop?",
    quickHint: "Big-O shows how speed scales with input size; Hash Maps/Sets often turn O(n²) into O(n).",
    starterPhrase: "Big-O measures how an algorithm's time or memory grows as the input gets bigger...",
    step1Meaning: "Big-O describes worst-case growth, where O(n) scales linearly with input size while O(n²) slows down fast with nested loops.",
    step2Example: "For Two Sum or finding duplicates, storing seen numbers in a JavaScript Set or Map avoids the inner loop and brings time down from O(n²) to O(n).",
    step3Benefit: "Using Maps, Sets, or Two Pointers keeps backend and DSA code fast on large inputs.",
    easyEnglishAnswer: "Big-O shows how runtime scales as data grows. Nested loops usually take O(n²) time, which becomes slow on large arrays. By using a Hash Map or Set to look up values in O(1) time, we can often optimize those problems down to O(n)."
  },
  {
    id: "builtin-dsa-logic",
    category: "DSA",
    question: "How do you remove duplicates or find character frequency in JavaScript?",
    quickHint: "Use [...new Set(arr)] for unique items, and a plain object {} or Map to count frequencies.",
    starterPhrase: "For removing duplicates cleanly, I use a JavaScript Set with the spread operator...",
    step1Meaning: "A Set automatically keeps only unique values, and a frequency map counts occurrences in a single O(n) pass.",
    step2Example: "Using [...new Set(arr)] removes duplicates in one line, and a simple loop `counts[char] = (counts[char] || 0) + 1` builds a character frequency map.",
    step3Benefit: "Both approaches are clean, easy to read in interviews, and run in O(n) linear time.",
    easyEnglishAnswer: "To remove duplicates from an array in one clean line, I use `[...new Set(arr)]`. To count character frequency in a string, I loop through each character once and increment its count inside a JavaScript object or Map, which runs in O(n) time."
  },
  {
    id: "builtin-intro",
    category: "HR Round",
    question: "Tell me about yourself.",
    quickHint: "Flow: Name & city -> Education -> Skills & experience -> Key project -> Career goal.",
    starterPhrase: "Good morning! My name is ..., and I have completed my degree in...",
    step1Meaning: "Start with your name, education background, and core technical skills.",
    step2Example: "Briefly mention your hands-on experience and one key project you built using MERN stack.",
    step3Benefit: "End by sharing your strength and excitement to grow with the company.",
    easyEnglishAnswer: "Good morning! My name is Manoj, and I completed my B.Tech in Computer Science. I have hands-on experience in MERN stack development—building React interfaces, Express APIs, and MongoDB schemas. Recently, I built StudyFlow, a full-stack learning workspace, and now I am looking to contribute to a great engineering team."
  },
  {
    id: "builtin-hire",
    category: "HR Round",
    question: "Why should we hire you as a software developer?",
    quickHint: "Highlight: Real MERN project experience + fast learner + calm debugging & ownership.",
    starterPhrase: "You should hire me because I have strong hands-on MERN experience and learn fast...",
    step1Meaning: "I have built real full-stack projects, so I understand how frontend, backend, and databases work together.",
    step2Example: "When I face a new tool or error, I debug calmly using logs and docs until I solve it.",
    step3Benefit: "I am consistent, humble, and ready to take ownership and contribute to your team from week one.",
    easyEnglishAnswer: "You should hire me because I have practical hands-on experience building full-stack MERN projects and I learn very quickly. I stay calm while debugging, write clean code, and take full ownership of my tasks so I can add real value to your team."
  },
  {
    id: "builtin-weakness",
    category: "HR Round",
    question: "What are your strengths and one area you are improving?",
    quickHint: "Be genuine: Strength = consistency & debugging; Improvement = polishing spoken English daily.",
    starterPhrase: "My main strength is consistency and staying calm when debugging, and right now I am improving...",
    step1Meaning: "Mention two genuine strengths tied to coding work, plus one real habit you are actively making better.",
    step2Example: "For example, I debug patiently step by step, and to make my communication even clearer in team calls, I practice explaining tech topics in English daily.",
    step3Benefit: "Showing self-awareness and daily progress makes a very honest, positive impression.",
    easyEnglishAnswer: "My strengths are consistency and problem-solving—I don't give up easily when a bug takes time. One area I am actively improving is speaking English even more smoothly under pressure by practicing explaining technical concepts aloud every day."
  },
  {
    id: "builtin-stuck",
    category: "HR Round",
    question: "What do you do when you get stuck on a task or bug?",
    quickHint: "1) Read error/logs carefully -> 2) Reproduce & test small -> 3) Read docs -> 4) Ask smart questions.",
    starterPhrase: "When I get stuck, I first read the full error message and try to isolate the issue...",
    step1Meaning: "I follow a structured process instead of guessing randomly.",
    step2Example: "I check logs, test the smallest failing piece, read official docs, and if still blocked after trying two or three approaches, I ask a teammate sharing what I already tried.",
    step3Benefit: "This saves everyone's time and helps me learn faster from senior developers.",
    easyEnglishAnswer: "When I get stuck, I first read the error message carefully and check server or console logs. Next, I test small assumptions and review documentation. If I am still blocked after trying a few solutions, I ask a senior developer while clearly explaining what I already tested."
  },
  {
    id: "builtin-questions-us",
    category: "HR Round",
    question: "Do you have any questions for us at the end of the interview?",
    quickHint: "Never say 'No questions'. Ask about tech stack, current projects, or 3-month expectations.",
    starterPhrase: "Yes, thank you! I would love to know what main project the team is focused on right now...",
    step1Meaning: "Asking one thoughtful question shows genuine interest in the company and engineering team.",
    step2Example: "You can ask: 'What does a typical week look like for a junior developer here, and what technologies will I work on first?'",
    step3Benefit: "It leaves a warm, curious, and professional final impression.",
    easyEnglishAnswer: "Yes, thank you! I would love to know more about the main product or features your team is currently building, and what a junior developer is expected to focus on during the first three months."
  }
];
