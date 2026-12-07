export const DAILY_SPEAKING_TOPICS = [
  // JavaScript & TypeScript (8)
  {
    id: 1,
    category: "JavaScript",
    topic: "What is a closure in JavaScript? Explain simply.",
    marathiHint: "आतील फंक्शन बाहेरील फंक्शनचे व्हेरिएबल्स फंक्शन संपल्यावरही लक्षात ठेवते — हे उदाहरण देऊन सांगा.",
    starterExample: "Closure happen when inner function remember variable from outer function even after outer finish"
  },
  {
    id: 2,
    category: "JavaScript",
    topic: "What is async/await and why do we use try/catch with it?",
    marathiHint: "Promises वाचायला सोपे करण्यासाठी async/await वापरतो आणि errors पकडण्यासाठी try/catch.",
    starterExample: "Async await help us write promise code clean and try catch handle error"
  },
  {
    id: 3,
    category: "JavaScript",
    topic: "Explain the difference between == and === in JavaScript.",
    marathiHint: "== फक्त किंमत (value) तपासतो व type बदलतो; === किंमत आणि डेटा प्रकार (type) दोन्ही तपासतो.",
    starterExample: "Double equal check only value with type convert but triple equal check both value and type"
  },
  {
    id: 4,
    category: "JavaScript",
    topic: "What is debouncing in search inputs?",
    marathiHint: "युझरने टाइप करणे थांबवल्यानंतर थोड्या वेळाने API कॉल होतो — त्यामुळे विनाकारण कॉल वाचतात.",
    starterExample: "Debounce wait until user stop typing then call search API so server load reduce"
  },
  {
    id: 5,
    category: "JavaScript",
    topic: "Explain var, let, and const with hoisting.",
    marathiHint: "var फंक्शन-स्कोप व undefined होते; let/const ब्लॉक-स्कोप आणि TDZ मध्ये राहतात.",
    starterExample: "Var is function scope and can redeclare while let and const are block scope"
  },
  {
    id: 6,
    category: "JavaScript",
    topic: "Difference between shallow copy and deep copy.",
    marathiHint: "Shallow copy मध्ये नेस्टेड ऑब्जेक्ट्स शेअर होतात; Deep copy मध्ये संपूर्ण स्वतंत्र प्रत तयार होते.",
    starterExample: "Shallow copy only copy top level but deep copy create new copy for nested object also"
  },
  {
    id: 7,
    category: "JavaScript",
    topic: "How do map, filter, and reduce work on arrays?",
    marathiHint: "map प्रत्येक आयटम बदलून नवा array देतो, filter अटीनुसार निवडतो, reduce एकच किंमत बनवतो.",
    starterExample: "Map transform array item filter keep matching item and reduce combine all into single value"
  },
  {
    id: 8,
    category: "TypeScript",
    topic: "Why do developers use TypeScript instead of plain JavaScript?",
    marathiHint: "कोड चालवण्यापूर्वीच Compile-time ला type errors सापडतात आणि मोठ्या टीममध्ये काम सोपे होते.",
    starterExample: "TypeScript catch type bug before run code and give good autocomplete in editor"
  },

  // React.js & Frontend (8)
  {
    id: 9,
    category: "React.js",
    topic: "Explain useEffect hook and its dependency array.",
    marathiHint: "कंपोनंट रेंडर झाल्यावर API कॉल चालवण्यासाठी; [] दिल्यास फक्त एकदाच चालतो.",
    starterExample: "useEffect run after render and call API one time using empty array"
  },
  {
    id: 10,
    category: "React.js",
    topic: "Difference between state and props in React?",
    marathiHint: "Props parent कडून येतात व read-only असतात; State कंपोनंटच्या आत बदलू शकते.",
    starterExample: "Props come from parent and cannot change but state live inside component and update UI"
  },
  {
    id: 11,
    category: "React.js",
    topic: "What is Virtual DOM and how does React update UI?",
    marathiHint: "Virtual DOM ही DOM ची हलकी प्रत आहे; React जुना व नवा ट्री तुलना (diffing) करून फक्त बदललेला भाग अपडेट करतो.",
    starterExample: "Virtual DOM is lightweight copy of real DOM and React compare old and new tree to update fast"
  },
  {
    id: 12,
    category: "React.js",
    topic: "When do you use useMemo vs useCallback?",
    marathiHint: "useMemo गणिती निकाल/डेटा कॅश करतो; useCallback फंक्शन रेफरन्स सेव्ह ठेवतो.",
    starterExample: "useMemo cache calculated value and useCallback cache function between re render"
  },
  {
    id: 13,
    category: "React.js",
    topic: "What is prop drilling and how do you solve it?",
    marathiHint: "खोलवरच्या चाइल्ड कंपोनंटपर्यंत डेटा पोहोचवायला मधल्या अनेक कंपोनंट्समधून props पाठवणे; Context किंवा Redux ने सुटते.",
    starterExample: "Prop drilling pass data through many component so we solve it use Context API or Redux"
  },
  {
    id: 14,
    category: "React.js",
    topic: "Difference between controlled and uncontrolled forms.",
    marathiHint: "Controlled मध्ये input value React state सांभाळतो; Uncontrolled मध्ये DOM ref वापरतो.",
    starterExample: "Controlled component store input value in React state while uncontrolled use DOM ref"
  },
  {
    id: 15,
    category: "React.js",
    topic: "Why are keys important when rendering lists in React?",
    marathiHint: "लिस्टमधील कोणता आयटम बदलला किंवा डिलीट झाला हे ओळखण्यासाठी unique key लागते.",
    starterExample: "Key help React know which list item change or delete so UI update correct"
  },
  {
    id: 16,
    category: "React.js",
    topic: "How do you optimize performance in a slow React app?",
    marathiHint: "Lazy loading, React.memo, pagination, unnecessary state updates टाळणे आणि योग्य keys.",
    starterExample: "For improve React speed I use lazy loading React memo and API pagination"
  },

  // Node.js & Express.js (7)
  {
    id: 17,
    category: "Node.js",
    topic: "Why is Node.js fast for I/O tasks?",
    marathiHint: "Event Loop आणि Non-blocking I/O मुळे Node.js एका वेळी अनेक रिक्वेस्ट थांबून न राहता हाताळतो.",
    starterExample: "Node js not wait for database work it use event loop for handle many request"
  },
  {
    id: 18,
    category: "Express.js",
    topic: "What is middleware in Express.js?",
    marathiHint: "रिक्वेस्ट आणि रिस्पॉन्सच्या मध्ये चालणारे फंक्शन (उदा. auth check, logging) जे next() वापरते.",
    starterExample: "Middleware run between request and response and check user token before controller"
  },
  {
    id: 19,
    category: "Express.js",
    topic: "How do you handle errors centrally in Express?",
    marathiHint: "try/catch मधून next(err) ने 4-parameter error middleware `(err, req, res, next)` कडे पाठवतो.",
    starterExample: "I catch async error and pass to next so central error middleware send clean response"
  },
  {
    id: 20,
    category: "Node.js",
    topic: "What are Streams and Buffers in Node.js?",
    marathiHint: "मोठी फाईल एकदाच RAM मध्ये न घेता छोट्या तुकड्यांत (chunks) प्रोसेस करण्यासाठी Streams वापरतात.",
    starterExample: "Stream process big file in small piece instead of load full file in memory"
  },
  {
    id: 21,
    category: "Express.js",
    topic: "Difference between 401 and 403 HTTP status codes.",
    marathiHint: "401 म्हणजे युझर लॉगिन केलेला नाही / टोकन चुकीचे; 403 म्हणजे लॉगिन आहे पण परवानगी (permission) नाही.",
    starterExample: "401 mean user is not login or wrong token and 403 mean user have no permission"
  },
  {
    id: 22,
    category: "Express.js",
    topic: "What is CORS and why does browser block requests?",
    marathiHint: "वेगळ्या domain/port वरून API कॉल केल्यास ब्राउझर सुरक्षा कारणाने अडवतो; Express मध्ये cors() ने परवानगी देतो.",
    starterExample: "Browser block request from different port for security so backend enable CORS for frontend URL"
  },
  {
    id: 23,
    category: "Express.js",
    topic: "Why do we use rate limiting and Helmet in Node APIs?",
    marathiHint: "Rate limiting स्पॅम/brute-force थांबवते आणि Helmet सुरक्षित HTTP headers लावते.",
    starterExample: "Rate limit stop too many request from same user and helmet add security header"
  },

  // MongoDB, SQL & Redis (7)
  {
    id: 24,
    category: "MongoDB",
    topic: "When do you use indexing in MongoDB?",
    marathiHint: "डेटा शोधण्याचा वेग वाढवण्यासाठी Index वापरतात, पण write/insert थोडे हळू होऊ शकते.",
    starterExample: "Index help MongoDB find data fast without scan full collection"
  },
  {
    id: 25,
    category: "MongoDB",
    topic: "Difference between embedding and referencing in MongoDB?",
    marathiHint: "छोटा सोबतचा डेटा असेल तर Embedding (आतच); स्वतंत्र मोठा डेटा असेल तर Referencing (ObjectId + populate).",
    starterExample: "Embedding keep related data inside same document and referencing link document by ID"
  },
  {
    id: 26,
    category: "MongoDB",
    topic: "Explain MongoDB Aggregation Pipeline ($match, $group, $lookup).",
    marathiHint: "डेटा फिल्टर ($match), ग्रुप/गणना ($group) आणि दुसऱ्या कलेक्शनशी जोडणी ($lookup) टप्प्याटप्प्याने होते.",
    starterExample: "Aggregation run data through stage like match for filter group for total and lookup for join"
  },
  {
    id: 27,
    category: "Databases",
    topic: "How do you choose between SQL and MongoDB (NoSQL)?",
    marathiHint: "निश्चित टेबल स्ट्रक्चर व जटिल JOIN साठी SQL; लवचिक JSON डेटा व वेगवान बदलांसाठी MongoDB.",
    starterExample: "SQL use fix table for strict relation while MongoDB store flexible document for fast iteration"
  },
  {
    id: 28,
    category: "Caching",
    topic: "How does Redis caching speed up an API?",
    marathiHint: "वारंवार लागणारा डेटा DB ऐवजी RAM (Redis) मध्ये TTL सह ठेवल्याने रिस्पॉन्स मिलिसेकंदात मिळतो.",
    starterExample: "Redis store frequent data in memory so API return fast without query database every time"
  },
  {
    id: 29,
    category: "MongoDB",
    topic: "How do you implement search and pagination in MongoDB?",
    marathiHint: "$regex किंवा text index ने शोधणे आणि skip/limit वापरून पेज-वाईज डेटा देणे.",
    starterExample: "For pagination I use skip and limit query so frontend load 10 item per page"
  },
  {
    id: 30,
    category: "MongoDB",
    topic: "Difference between find() and findOne() in Mongoose.",
    marathiHint: "find() नेहमी array परत देते; findOne() फक्त पहिला जुळणारा document किंवा null देते.",
    starterExample: "Find always return array of document but findOne return single object or null"
  },

  // Auth, Security & Deployment (6)
  {
    id: 31,
    category: "Authentication",
    topic: "How does JWT authentication work?",
    marathiHint: "युझर लॉगिन -> सर्व्हर JWT टोकन देतो -> प्रत्येक प्रोटेक्टेड रिक्वेस्टसोबत टोकन तपासले जाते.",
    starterExample: "User login then server create token and verify it every time"
  },
  {
    id: 32,
    category: "Security",
    topic: "HttpOnly Cookies vs LocalStorage for storing JWT.",
    marathiHint: "LocalStorage JavaScript ला दिसते (XSS धोका); HttpOnly cookie ब्राउझर आपोआप पाठवतो आणि JS वाचू शकत नाही.",
    starterExample: "HttpOnly cookie is safer than localStorage because JavaScript cannot read cookie during XSS attack"
  },
  {
    id: 33,
    category: "Security",
    topic: "How do you store passwords safely in backend?",
    marathiHint: "पासवर्ड सरळ सेव्ह करत नाही; bcrypt ने hash करतो आणि लॉगिनवेळी compare करतो.",
    starterExample: "We never save plain password we hash password using bcrypt before store in database"
  },
  {
    id: 34,
    category: "Security",
    topic: "How do you prevent XSS and NoSQL Injection?",
    marathiHint: "युझर इनपुट validate व sanitize करतो, req.body थेट query मध्ये न टाकता safe fields घेतो.",
    starterExample: "I validate user input and escape untrusted text so attacker cannot inject script or query"
  },
  {
    id: 35,
    category: "Deployment",
    topic: "Explain how you deploy a MERN app to production.",
    marathiHint: "Frontend Vercel/dist वर, Backend Render/Railway वर, DB MongoDB Atlas वर आणि .env मध्ये सीक्रेट्स.",
    starterExample: "I host database on MongoDB Atlas backend on Render and set environment variable safely"
  },
  {
    id: 36,
    category: "Deployment",
    topic: "What is Docker and why do teams use it?",
    marathiHint: "कोड व त्याच्या सर्व dependencies एकाच कंटेनरमध्ये पॅक होतात — त्यामुळे 'माझ्या लॅपटॉपवर चालतं' ही समस्या राहत नाही.",
    starterExample: "Docker package app and dependency together so it run same way on every machine"
  },

  // Architecture, Standup, Debugging & HR (14)
  {
    id: 37,
    category: "Architecture",
    topic: "How do React and Express communicate in MERN?",
    marathiHint: "React मधून Fetch किंवा Axios ने HTTP रिक्वेस्ट जाते, Express MongoDB मधून डेटा आणतो व JSON पाठवतो.",
    starterExample: "React send API request by Axios then Express talk to MongoDB and return JSON"
  },
  {
    id: 38,
    category: "Debugging",
    topic: "Tell me about a bug you fixed recently.",
    marathiHint: "कोणता बग आला होता, तुम्ही Logs/Network मध्ये काय तपासले, आणि तो कसा सोडवला ते सांगा.",
    starterExample: "Yesterday login API fail so I check backend log and fix missing await"
  },
  {
    id: 39,
    category: "Debugging",
    topic: "How do you debug an API that returns 500 error?",
    marathiHint: "प्रथम Network Tab मधील Payload तपासतो, मग Backend Terminal Logs व Stack Trace वाचतो.",
    starterExample: "When API give 500 error I check request payload in browser then read server log to find line"
  },
  {
    id: 40,
    category: "Daily Standup",
    topic: "Give a quick daily standup update to your team.",
    marathiHint: "काल काय केले, आज काय करणार आहात आणि काही अडचण (blocker) आहे का ते ३ वाक्यांत सांगा.",
    starterExample: "Yesterday I finish user profile API today I work on frontend page no blocker"
  },
  {
    id: 41,
    category: "Teamwork",
    topic: "How do you inform your lead if a task takes extra time?",
    marathiHint: "वेळ निघून गेल्यावर सांगण्यापेक्षा आधीच कळवा: काय पूर्ण झाले, कुठे अडकले आणि नवीन वेळ काय लागेल.",
    starterExample: "I tell my lead early what part is complete why it take extra time and new finish time"
  },
  {
    id: 42,
    category: "Teamwork",
    topic: "How do you respond to code review feedback?",
    marathiHint: "सकारात्मकतेने स्वीकारा, सुधारणा समजून घ्या, आवश्यक ते बदल करून पुन्हा टेस्ट करा.",
    starterExample: "I take code review positive learn better pattern from senior and update my pull request"
  },
  {
    id: 43,
    category: "Git & GitHub",
    topic: "Explain your Git workflow when building a new feature.",
    marathiHint: "main वरून नवीन branch काढतो, छोटे commits करतो, pull घेऊन conflicts सोडवतो आणि PR टाकतो.",
    starterExample: "I create new branch from main make small commit test code and open pull request"
  },
  {
    id: 44,
    category: "Project",
    topic: "Explain your favorite MERN project in 3–4 simple lines.",
    marathiHint: "प्रोजेक्ट कशासाठी आहे, कोणते तंत्रज्ञान वापरले आणि युझरला काय फायदा होतो ते सांगा.",
    starterExample: "I build study platform use React Node MongoDB where student upload PDF and practice interview"
  },
  {
    id: 45,
    category: "Project",
    topic: "What was the hardest challenge in your project?",
    marathiHint: "एक तांत्रिक आव्हान सांगा (उदा. PDF पार्सिंग/अथेंटिकेशन/री-रेंडर्स) आणि ते कसे सोडवले.",
    starterExample: "Parsing messy PDF text was hard so I build cleaner regex parser and test edge case"
  },
  {
    id: 46,
    category: "HR Round",
    topic: "Tell me about yourself in 4 clear sentences.",
    marathiHint: "नाव व शिक्षण -> अनुभव/स्किल्स -> मुख्य प्रोजेक्ट -> ध्येय.",
    starterExample: "My name is Manoj I complete BTech in computer science and I work on MERN stack project"
  },
  {
    id: 47,
    category: "HR Round",
    topic: "Why should we hire you?",
    marathiHint: "तुमचा प्रॅक्टिकल अनुभव, लवकर शिकण्याची वृत्ती आणि टीमला तुम्ही कशी मदत कराल ते सांगा.",
    starterExample: "I have experience in MERN project and I learn fast and work hard for team"
  },
  {
    id: 48,
    category: "HR Round",
    topic: "What is your strength and one area you are improving?",
    marathiHint: "ताकद: सातत्य व प्रॉब्लेम-सॉल्व्हिंग; सुधारणा: मी रोज स्पोकेन इंग्लिशचा सराव करून अधिक स्पष्ट बोलतोय.",
    starterExample: "My strength is stay calm in debugging and I am improve my spoken English every day"
  },
  {
    id: 49,
    category: "HR Round",
    topic: "What do you do when you get stuck on a coding problem?",
    marathiHint: "प्रथम error नीट वाचतो, console/logs पाहतो, docs तपासतो आणि गरज पडल्यास टीममेटशी बोलतो.",
    starterExample: "First I read error message check console log search docs then ask senior if still stuck"
  },
  {
    id: 50,
    category: "HR Round",
    topic: "Do you have any questions for us at the end of the interview?",
    marathiHint: "टेक स्टॅक, टीमची रचना किंवा पहिल्या ३ महिन्यांतील अपेक्षांबद्दल एक छान प्रश्न विचारा.",
    starterExample: "Yes I want to know what main project team is work on and what skill help me grow here"
  }
];
