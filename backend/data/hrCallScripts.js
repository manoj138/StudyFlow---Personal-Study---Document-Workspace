export const INCOMING_HR_CALL_STEPS = [
  {
    id: "hr-greeting",
    stepNumber: 1,
    stage: "Greeting & Availability",
    hrAsks: "Hi, am I speaking with Manoj? We received your application. Is this a good time to talk for two minutes?",
    easyReply: "Yes, this is Manoj speaking. Good afternoon! Yes, this is a great time to talk. Thank you for calling.",
    altReply: "Yes, speaking! I am currently in a noisy spot — could I call you back in 5 minutes or step outside right now?",
    tip: "Smile slightly while answering — it naturally makes your voice sound warm, polite, and confident."
  },
  {
    id: "hr-quick-intro",
    stepNumber: 2,
    stage: "20-Sec Phone Summary",
    hrAsks: "Can you briefly walk me through your background and current experience?",
    easyReply: "Sure! I completed my B.Tech in Computer Science and have hands-on experience as a MERN Stack Developer working with React, Node.js, Express, and MongoDB. I have built full-stack web apps with REST APIs and authentication, and I am looking for a full-time developer role.",
    altReply: "Of course! I have around 11 months of practical software development experience building MERN Stack projects, handling both React frontend UI and Node/MongoDB backend APIs.",
    tip: "Keep phone intros under 25 seconds. Mention your degree, core tech stack, and experience clearly."
  },
  {
    id: "hr-tech-stack",
    stepNumber: 3,
    stage: "Skills & Hands-On Work",
    hrAsks: "What technologies have you worked on mostly, and what did you handle in your last project?",
    easyReply: "Mostly I work with JavaScript, React, Tailwind CSS, Node.js, Express, and MongoDB. In my recent project, I built reusable UI components, created REST APIs, added JWT login security, and tested everything end-to-end.",
    altReply: "My core stack is MERN (MongoDB, Express, React, Node.js), along with Git, REST APIs, and Postman. I handled both frontend pages and backend CRUD APIs.",
    tip: "Name 4 to 5 exact skills you actually know well — avoid listing tools you only touched briefly."
  },
  {
    id: "hr-ctc",
    stepNumber: 4,
    stage: "Current & Expected Salary (CTC)",
    hrAsks: "What is your current CTC and what salary package are you expecting?",
    easyReply: "My expectations are flexible and open as per your company standards for this role. Based on my hands-on MERN skills, I am looking around [Your Expected Range, e.g. 3.5 to 4.5 LPA], though learning and growth are my main priority.",
    altReply: "I am open to a fair offer matching company standards and the role's responsibilities. Could you share the budget range allocated for this position?",
    tip: "Stay calm when salary comes up. Saying 'open as per company standards' keeps negotiations smooth."
  },
  {
    id: "hr-notice-location",
    stepNumber: 5,
    stage: "Notice Period & Relocation",
    hrAsks: "What is your notice period, and are you comfortable working from our office location?",
    easyReply: "I am available to join immediately. And yes, I am completely comfortable relocating and working onsite or hybrid at your office location.",
    altReply: "My notice period is [e.g. 15 days / 1 month], and I can discuss early release if needed. Yes, I am open to relocating.",
    tip: "Be clear and direct. Clear availability makes HR move your profile to the technical round faster."
  },
  {
    id: "hr-closing",
    stepNumber: 6,
    stage: "Confirming Next Steps & Closing",
    hrAsks: "Alright, I will share your profile with the hiring team and schedule the next round.",
    easyReply: "Thank you so much! Should I share my updated resume on your email or WhatsApp for quick reference? I look forward to hearing from you. Have a great day!",
    altReply: "Thank you for considering my profile! May I know your email ID so I can send a quick thank-you note with my portfolio links?",
    tip: "Always politely confirm where to share your resume or follow up — this avoids silent ghosting."
  }
];

export const OUTGOING_CALL_SCRIPTS = [
  {
    id: "followup-applied",
    category: "Follow-Up After Applying",
    title: "Checking Application Status (No Reply Yet)",
    whenToUse: "When you applied on LinkedIn, Naukri, or a Career page 3–7 days ago and haven't heard back.",
    script: `Hello, good afternoon! May I speak with someone from the HR / Hiring team?\n\nMy name is [Your Name]. I applied for the [Role Name, e.g. Junior MERN Developer] position a few days ago through [LinkedIn / Career Portal]. I am really interested in your company and wanted to politely check if there is any update on my application or if I can share any additional details like my GitHub projects.\n\nThank you for your time!`,
    ifBusyOrNoUpdate: "No problem at all! Thank you for checking. May I have the right email address so I can keep my updated resume with you for this role?",
    tip: "Always sound polite and concise (under 30 seconds). Call between 11:00 AM – 1:00 PM or 3:00 PM – 5:00 PM on weekdays."
  },
  {
    id: "cold-call-vacancy",
    category: "Vacancy Inquiry Call",
    title: "Calling a Company to Ask About Open Vacancies",
    whenToUse: "When you want to ask a local/target IT company directly if they have any developer openings.",
    script: `Hello, good morning! Am I speaking with the HR department?\n\nMy name is [Your Name], and I am a Full Stack MERN Developer with hands-on experience in React, Node.js, Express, and MongoDB. I have been following your company's work and wanted to check if you currently have any openings for a Junior Software Developer or MERN Stack role.\n\nIf there is an opening, could you please let me know the email address where I can send my resume?`,
    ifBusyOrNoUpdate: "Thank you for letting me know! Could I still share my resume via email so you can reach out whenever a suitable opening comes up?",
    tip: "Do not ask 'Do you have any job?'. Always lead with your role + skills ('MERN Developer with React & Node experience')."
  },
  {
    id: "post-interview-followup",
    category: "After Interview Round",
    title: "Polite Follow-Up After Technical / HR Round",
    whenToUse: "When you completed Round 1 and haven't received feedback after 3–5 business days.",
    script: `Good afternoon [HR Name]! This is [Your Name] calling. I appeared for the technical interview round for the [Role Name] role on [Day/Date].\n\nI really enjoyed speaking with the team and learning about the product. I wanted to politely follow up on the feedback and check when the next steps might be scheduled.`,
    ifBusyOrNoUpdate: "Thank you for the update! Looking forward to hearing from you soon. Have a great day ahead!",
    tip: "Never sound frustrated or impatient. Show enthusiasm for the product and ask calmly about next steps."
  },
  {
    id: "referral-reachout-call",
    category: "Referral / Connection Call",
    title: "Calling a Contact / Senior for a Job Referral",
    whenToUse: "When calling a friend, alumni, or previous colleague who works at a company hiring developers.",
    script: `Hi [Name], hope you are doing well! Do you have two quick minutes?\n\nI noticed there is an opening for a [Role Name] at your company right now. Since I have been working hands-on with React, Node.js, and MongoDB and built real projects, I thought it matches my profile really well. If you feel comfortable, could you please refer my resume or share the hiring manager's email?`,
    ifBusyOrNoUpdate: "Completely understand! Whenever you get a free moment, I will drop my resume and job link on WhatsApp/LinkedIn. Thanks a lot!",
    tip: "Keep your resume PDF and the exact Job ID ready to send immediately right after the call."
  },
  {
    id: "voicemail-whatsapp-note",
    category: "Short Voice / WhatsApp Note",
    title: "If HR Doesn't Pick Up (Short Text / Voice Note)",
    whenToUse: "Send this polite 3-line message on WhatsApp, LinkedIn, or SMS right after a missed call.",
    script: `Hi [HR Name / Team], this is [Your Name]. I just tried calling regarding the [Role Name] opening I applied for. I have hands-on experience in MERN Stack (React, Node.js, MongoDB) and am available to join immediately. Please let me know a good time to connect — happy to share my resume right away!`,
    ifBusyOrNoUpdate: "Wait 3–4 days before sending one polite reminder.",
    tip: "Sending a crisp 3-line message after a missed call shows professionalism without spamming."
  }
];
