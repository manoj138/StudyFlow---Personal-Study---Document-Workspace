export const DAILY_SPEAKING_TOPICS = [
  // JavaScript & TypeScript (8)
  {
    id: 1,
    category: "JavaScript",
    topic: "What is a closure in JavaScript? Explain simply.",
    hint: "Explain how an inner function still remembers variables from its outer function even after the outer function finishes.",
    starterExample: "Closure happen when inner function remember variable from outer function even after outer finish"
  },
  {
    id: 2,
    category: "JavaScript",
    topic: "What is async/await and why do we use try/catch with it?",
    hint: "We use async/await to make Promises easier to read, and try/catch to catch errors cleanly.",
    starterExample: "Async await help us write promise code clean and try catch handle error"
  },
  {
    id: 3,
    category: "JavaScript",
    topic: "Explain the difference between == and === in JavaScript.",
    hint: "== checks only the value after converting types, while === checks both value and data type.",
    starterExample: "Double equal check only value with type convert but triple equal check both value and type"
  },
  {
    id: 4,
    category: "JavaScript",
    topic: "What is debouncing in search inputs?",
    hint: "Wait briefly after the user stops typing before calling the API, which avoids unnecessary requests.",
    starterExample: "Debounce wait until user stop typing then call search API so server load reduce"
  },
  {
    id: 5,
    category: "JavaScript",
    topic: "Explain var, let, and const with hoisting.",
    hint: "var is function-scoped and hoisted as undefined; let and const are block-scoped and stay in the Temporal Dead Zone.",
    starterExample: "Var is function scope and can redeclare while let and const are block scope"
  },
  {
    id: 6,
    category: "JavaScript",
    topic: "Difference between shallow copy and deep copy.",
    hint: "Shallow copy shares nested objects by reference, whereas deep copy creates an independent clone at every level.",
    starterExample: "Shallow copy only copy top level but deep copy create new copy for nested object also"
  },
  {
    id: 7,
    category: "JavaScript",
    topic: "How do map, filter, and reduce work on arrays?",
    hint: "map transforms each item into a new array, filter selects matching items, and reduce combines everything into one result.",
    starterExample: "Map transform array item filter keep matching item and reduce combine all into single value"
  },
  {
    id: 8,
    category: "TypeScript",
    topic: "Why do developers use TypeScript instead of plain JavaScript?",
    hint: "TypeScript catches type errors at compile time before the code runs and improves editor autocomplete in large teams.",
    starterExample: "TypeScript catch type bug before run code and give good autocomplete in editor"
  },

  // React.js & Frontend (8)
  {
    id: 9,
    category: "React.js",
    topic: "Explain useEffect hook and its dependency array.",
    hint: "Runs side effects like API calls after rendering; passing an empty array [] runs it only once on mount.",
    starterExample: "useEffect run after render and call API one time using empty array"
  },
  {
    id: 10,
    category: "React.js",
    topic: "Difference between state and props in React?",
    hint: "Props are passed from a parent and are read-only; state is managed inside the component and updates the UI when changed.",
    starterExample: "Props come from parent and cannot change but state live inside component and update UI"
  },
  {
    id: 11,
    category: "React.js",
    topic: "What is Virtual DOM and how does React update UI?",
    hint: "Virtual DOM is a lightweight copy of the real DOM; React diffs the old and new trees to update only what changed.",
    starterExample: "Virtual DOM is lightweight copy of real DOM and React compare old and new tree to update fast"
  },
  {
    id: 12,
    category: "React.js",
    topic: "When do you use useMemo vs useCallback?",
    hint: "useMemo caches a computed value, while useCallback caches a function reference across re-renders.",
    starterExample: "useMemo cache calculated value and useCallback cache function between re render"
  },
  {
    id: 13,
    category: "React.js",
    topic: "What is prop drilling and how do you solve it?",
    hint: "Passing props through multiple middle components to reach a deep child; solve it using Context API or Redux.",
    starterExample: "Prop drilling pass data through many component so we solve it use Context API or Redux"
  },
  {
    id: 14,
    category: "React.js",
    topic: "Difference between controlled and uncontrolled forms.",
    hint: "Controlled inputs store their value in React state; uncontrolled inputs let the DOM handle it using useRef.",
    starterExample: "Controlled component store input value in React state while uncontrolled use DOM ref"
  },
  {
    id: 15,
    category: "React.js",
    topic: "Why are keys important when rendering lists in React?",
    hint: "Unique keys help React identify which list items changed, moved, or were deleted so the UI updates accurately.",
    starterExample: "Key help React know which list item change or delete so UI update correct"
  },
  {
    id: 16,
    category: "React.js",
    topic: "How do you optimize performance in a slow React app?",
    hint: "Mention lazy loading, React.memo, pagination, avoiding extra state updates, and proper list keys.",
    starterExample: "For improve React speed I use lazy loading React memo and API pagination"
  },

  // Node.js & Express.js (7)
  {
    id: 17,
    category: "Node.js",
    topic: "Why is Node.js fast for I/O tasks?",
    hint: "Using the Event Loop and non-blocking I/O, Node.js handles many concurrent requests without waiting for DB or file operations.",
    starterExample: "Node js not wait for database work it use event loop for handle many request"
  },
  {
    id: 18,
    category: "Express.js",
    topic: "What is middleware in Express.js?",
    hint: "A function that runs between the request and response (like auth checks or logging) and calls next() to continue.",
    starterExample: "Middleware run between request and response and check user token before controller"
  },
  {
    id: 19,
    category: "Express.js",
    topic: "How do you handle errors centrally in Express?",
    hint: "Catch errors inside routes, pass them to next(err), and handle them in one 4-parameter middleware (err, req, res, next).",
    starterExample: "I catch async error and pass to next so central error middleware send clean response"
  },
  {
    id: 20,
    category: "Node.js",
    topic: "What are Streams and Buffers in Node.js?",
    hint: "Streams process large files in small chunks instead of loading the entire file into RAM at once.",
    starterExample: "Stream process big file in small piece instead of load full file in memory"
  },
  {
    id: 21,
    category: "Express.js",
    topic: "Difference between 401 and 403 HTTP status codes.",
    hint: "401 means not logged in or invalid token; 403 means logged in, but lacks permission for that action.",
    starterExample: "401 mean user is not login or wrong token and 403 mean user have no permission"
  },
  {
    id: 22,
    category: "Express.js",
    topic: "What is CORS and why does browser block requests?",
    hint: "Browsers block requests across different origins/ports for security; Express uses the cors() middleware to allow trusted origins.",
    starterExample: "Browser block request from different port for security so backend enable CORS for frontend URL"
  },
  {
    id: 23,
    category: "Express.js",
    topic: "Why do we use rate limiting and Helmet in Node APIs?",
    hint: "Rate limiting stops spam or brute-force requests from one IP, and Helmet adds secure HTTP headers.",
    starterExample: "Rate limit stop too many request from same user and helmet add security header"
  },

  // MongoDB, SQL & Redis (7)
  {
    id: 24,
    category: "MongoDB",
    topic: "When do you use indexing in MongoDB?",
    hint: "Indexes speed up read queries without scanning the whole collection, though writes become slightly slower.",
    starterExample: "Index help MongoDB find data fast without scan full collection"
  },
  {
    id: 25,
    category: "MongoDB",
    topic: "Difference between embedding and referencing in MongoDB?",
    hint: "Embed small, closely coupled data inside one document; reference larger or shared data using ObjectId and populate().",
    starterExample: "Embedding keep related data inside same document and referencing link document by ID"
  },
  {
    id: 26,
    category: "MongoDB",
    topic: "Explain MongoDB Aggregation Pipeline ($match, $group, $lookup).",
    hint: "Data moves step by step: $match filters documents, $group calculates totals, and $lookup joins another collection.",
    starterExample: "Aggregation run data through stage like match for filter group for total and lookup for join"
  },
  {
    id: 27,
    category: "Databases",
    topic: "How do you choose between SQL and MongoDB (NoSQL)?",
    hint: "Pick SQL for fixed schemas and complex multi-table joins; pick MongoDB for flexible JSON documents and fast schema changes.",
    starterExample: "SQL use fix table for strict relation while MongoDB store flexible document for fast iteration"
  },
  {
    id: 28,
    category: "Caching",
    topic: "How does Redis caching speed up an API?",
    hint: "Storing frequently read data in RAM (Redis) with a TTL lets APIs respond in milliseconds without querying the database every time.",
    starterExample: "Redis store frequent data in memory so API return fast without query database every time"
  },
  {
    id: 29,
    category: "MongoDB",
    topic: "How do you implement search and pagination in MongoDB?",
    hint: "Use $regex or text indexes for search, and .skip() + .limit() to send page-by-page results.",
    starterExample: "For pagination I use skip and limit query so frontend load 10 item per page"
  },
  {
    id: 30,
    category: "MongoDB",
    topic: "Difference between find() and findOne() in Mongoose.",
    hint: "find() always returns an array of documents; findOne() returns only the first matching document or null.",
    starterExample: "Find always return array of document but findOne return single object or null"
  },

  // Auth, Security & Deployment (6)
  {
    id: 31,
    category: "Authentication",
    topic: "How does JWT authentication work?",
    hint: "User logs in -> server creates and signs a JWT -> client sends the token on protected routes for verification.",
    starterExample: "User login then server create token and verify it every time"
  },
  {
    id: 32,
    category: "Security",
    topic: "HttpOnly Cookies vs LocalStorage for storing JWT.",
    hint: "LocalStorage can be read by JavaScript (XSS risk); HttpOnly cookies are sent automatically and cannot be read by JS.",
    starterExample: "HttpOnly cookie is safer than localStorage because JavaScript cannot read cookie during XSS attack"
  },
  {
    id: 33,
    category: "Security",
    topic: "How do you store passwords safely in backend?",
    hint: "Never store plain passwords; hash them with bcrypt before saving and use bcrypt.compare during login.",
    starterExample: "We never save plain password we hash password using bcrypt before store in database"
  },
  {
    id: 34,
    category: "Security",
    topic: "How do you prevent XSS and NoSQL Injection?",
    hint: "Validate and sanitize user input, escape untrusted text, and pick only safe fields instead of passing raw req.body to queries.",
    starterExample: "I validate user input and escape untrusted text so attacker cannot inject script or query"
  },
  {
    id: 35,
    category: "Deployment",
    topic: "Explain how you deploy a MERN app to production.",
    hint: "Host the frontend on Vercel or Express dist, backend on Render/Railway, database on MongoDB Atlas, and keep secrets in .env.",
    starterExample: "I host database on MongoDB Atlas backend on Render and set environment variable safely"
  },
  {
    id: 36,
    category: "Deployment",
    topic: "What is Docker and why do teams use it?",
    hint: "Docker packs the app and all dependencies into a container so it runs identically on every developer machine and server.",
    starterExample: "Docker package app and dependency together so it run same way on every machine"
  },

  // Architecture, Standup, Debugging & HR (14)
  {
    id: 37,
    category: "Architecture",
    topic: "How do React and Express communicate in MERN?",
    hint: "React sends HTTP requests via Axios or Fetch -> Express queries MongoDB -> Express returns a JSON response.",
    starterExample: "React send API request by Axios then Express talk to MongoDB and return JSON"
  },
  {
    id: 38,
    category: "Debugging",
    topic: "Tell me about a bug you fixed recently.",
    hint: "Briefly share what broke, what you checked in Logs or the Network tab, and how you fixed it.",
    starterExample: "Yesterday login API fail so I check backend log and fix missing await"
  },
  {
    id: 39,
    category: "Debugging",
    topic: "How do you debug an API that returns 500 error?",
    hint: "Check the request payload and status in the browser Network tab first, then read server terminal logs and stack traces.",
    starterExample: "When API give 500 error I check request payload in browser then read server log to find line"
  },
  {
    id: 40,
    category: "Daily Standup",
    topic: "Give a quick daily standup update to your team.",
    hint: "Cover 3 points in 3 short sentences: what you finished yesterday, what you are working on today, and any blockers.",
    starterExample: "Yesterday I finish user profile API today I work on frontend page no blocker"
  },
  {
    id: 41,
    category: "Teamwork",
    topic: "How do you inform your lead if a task takes extra time?",
    hint: "Inform early rather than at the deadline: share what is done, where you are stuck, and your updated ETA.",
    starterExample: "I tell my lead early what part is complete why it take extra time and new finish time"
  },
  {
    id: 42,
    category: "Teamwork",
    topic: "How do you respond to code review feedback?",
    hint: "Take feedback positively, understand the better pattern, update your code cleanly, and re-test before replying.",
    starterExample: "I take code review positive learn better pattern from senior and update my pull request"
  },
  {
    id: 43,
    category: "Git & GitHub",
    topic: "Explain your Git workflow when building a new feature.",
    hint: "Create a feature branch from main, make small clear commits, pull latest changes to resolve conflicts, and open a Pull Request.",
    starterExample: "I create new branch from main make small commit test code and open pull request"
  },
  {
    id: 44,
    category: "Project",
    topic: "Explain your favorite MERN project in 3–4 simple lines.",
    hint: "State what the project does, the tech stack used, and how it helps end users.",
    starterExample: "I build study platform use React Node MongoDB where student upload PDF and practice interview"
  },
  {
    id: 45,
    category: "Project",
    topic: "What was the hardest challenge in your project?",
    hint: "Pick one real technical challenge (e.g., PDF parsing, auth security, or re-renders) and explain how you solved it.",
    starterExample: "Parsing messy PDF text was hard so I build cleaner regex parser and test edge case"
  },
  {
    id: 46,
    category: "HR Round",
    topic: "Tell me about yourself in 4 clear sentences.",
    hint: "Follow this flow: Name & education -> core skills -> key project -> career goal.",
    starterExample: "My name is Manoj I complete BTech in computer science and I work on MERN stack project"
  },
  {
    id: 47,
    category: "HR Round",
    topic: "Why should we hire you?",
    hint: "Highlight your hands-on project skills, fast learning mindset, and how you can contribute quickly to the team.",
    starterExample: "I have experience in MERN project and I learn fast and work hard for team"
  },
  {
    id: 48,
    category: "HR Round",
    topic: "What is your strength and one area you are improving?",
    hint: "Strength: staying calm and consistent while debugging; Improving: practicing spoken English daily for clearer team communication.",
    starterExample: "My strength is stay calm in debugging and I am improve my spoken English every day"
  },
  {
    id: 49,
    category: "HR Round",
    topic: "What do you do when you get stuck on a coding problem?",
    hint: "Read the error message carefully, check logs and official docs, isolate the issue, and ask a teammate if still blocked.",
    starterExample: "First I read error message check console log search docs then ask senior if still stuck"
  },
  {
    id: 50,
    category: "HR Round",
    topic: "Do you have any questions for us at the end of the interview?",
    hint: "Ask a thoughtful question about the core tech stack, team workflow, or expectations for the first 3 months.",
    starterExample: "Yes I want to know what main project team is work on and what skill help me grow here"
  }
];
