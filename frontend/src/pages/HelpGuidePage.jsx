import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Terminal,
  Code2,
  Zap,
  Mic,
  FileText,
  Sparkles,
  Shield,
  Flame,
  Briefcase,
  ClipboardList,
  BookOpen,
  CalendarCheck,
  RotateCcw,
  Trophy,
  LayoutDashboard,
  ArrowRight,
  Clock,
  CheckCircle2,
  Keyboard
} from "lucide-react";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  PageHeader,
  SearchInput,
  SegmentedTabs
} from "../components/ui";

const GUIDE_ITEMS = [
  {
    id: "dashboard-cockpit",
    category: "workspace",
    route: "/dashboard",
    icon: LayoutDashboard,
    iconColor: "text-zinc-200",
    title: "Dashboard Cockpit",
    badge: "Daily Control Room",
    mr: {
      what: "पूर्ण StudyFlow मधून आज काय करायचं आहे हे दाखवणारी मुख्य स्क्रीन (Continue Reading, 1-Click Links, Rank & Trophy Shelf).",
      how: [
        "लॉगिन केल्यावर थेट इथे येता — वरच्या Rank & Trophy Shelf मध्ये तुमची XP, Bronze/Silver/Gold/Platinum संख्या पहा.",
        "1-Click Apply Vault बारवरून LinkedIn, GitHub, Portfolio व Resume लिंक एका क्लिकवर कॉपी करा.",
        "Continue Reading आणि Active Roadmap वरून काल जिथे थांबलात तिथून पुन्हा सुरू करा."
      ],
      result: "वेगवेगळे tabs न उघडता एकाच नजरेत आजचा अभ्यास, interview recall, आणि job readiness दिसते."
    },
    en: {
      what: "Your daily command center combining Rank & Prizes Shelf, 1-Click Apply Vault links, Due Sprint, and Continue Reading.",
      how: [
        "Check your Rank & XP shelf at the top to see unlocked medals and next targets.",
        "Copy LinkedIn, GitHub, Portfolio, or Resume links in 1 click from the Quick Vault strip.",
        "Resume your latest PDF, Roadmap, or Coding Sprint directly from the cards."
      ],
      result: "Gives instant visibility into coding streak, interview readiness, and active job targets without hunting across pages."
    }
  },
  {
    id: "daily-15m-arena",
    category: "coding",
    route: "/coding-lab",
    icon: Terminal,
    iconColor: "text-emerald-400",
    title: "Daily 15m Arena (Coding Lab)",
    badge: "No Copy-Paste",
    mr: {
      what: "AI वर अवलंबून राहिल्यामुळे तुटलेली manual coding ची सवय (muscle memory) पुन्हा पक्की करणारी coding gym.",
      how: [
        "वरच्या 'New Stack' बटनावर क्लिक करून तुमच्या Stack ला नाव द्या (उदा. 'MERN 500 Tasks', 'React Hooks').",
        "'Format Prompt' कॉपी करून तुमच्या AI कडून एका वेळी 50–100 tasks चा `.md` format तयार करून घ्या.",
        "'Upload .md Tasks' वर क्लिक करून `.md` फाईल अपलोड करा (500+ tasks 1 सेकंदात import होतात). नमुना हवा असल्यास 0 stacks असताना 'Load 15 Starter MERN Tasks' दाबू शकता.",
        "रोज 'Start 15m Sprint' उघडून स्वतः हाताने कोड टाइप करा (Copy-Paste बंद आहे) आणि Run/Submit करा."
      ],
      result: "कोड पास झाला की हा task 'Solved' होतो आणि Spaced Repetition नुसार काही दिवसांनी पुन्हा 'Due For Recall' मध्ये येतो. Stack Rustiness Radar मध्ये तुमचा कोणता Stack गंजला आहे ते लगेच कळते."
    },
    en: {
      what: "A paste-disabled manual coding gym designed to rebuild raw coding muscle memory after heavy AI/vibe-coding.",
      how: [
        "Click 'New Stack' to create a Stack (e.g., 'MERN 500 Tasks', 'React Hooks').",
        "Copy the 'Format Prompt' so AI can generate Markdown (.md) drills cleanly.",
        "Click 'Upload .md Tasks' and drop your `.md` file (or use 'Load 15 Starter MERN Tasks' when empty).",
        "Open 'Start 15m Sprint' daily, type code by hand (paste disabled), and run tests."
      ],
      result: "Solved tasks update your streak, 1st-try pass rate, Stack Rustiness Radar, and schedule future spaced recall."
    }
  },
  {
    id: "vibe-to-practice",
    category: "coding",
    route: "/coding-lab?tab=vibe",
    icon: Code2,
    iconColor: "text-indigo-400",
    title: "Vibe-to-Practice Converter",
    badge: "Single Snippet",
    mr: {
      what: "AI कडून घेतलेला एखादा कामाचा code snippet विसरू नये म्हणून त्याचं manual practice drill मध्ये रूपांतर करते.",
      how: [
        "AI कडून मिळालेला Express route, React hook किंवा utility function इथे Paste करा.",
        "Target Stack आणि Format ('Fill Missing Core Lines', 'Bug Hunt', किंवा 'Rewrite From Scratch') निवडा.",
        "'Convert & Practice Now' वर क्लिक करा — थेट practice editor उघडेल."
      ],
      result: "तुमचा snippet तुमच्या Stack मध्ये custom drill म्हणून सेव्ह होतो, आणि आतील महत्वाच्या ओळी लपवून/bug टाकून तुमची परीक्षा घेतली जाते."
    },
    en: {
      what: "Turns any single AI-generated function, hook, or Express route into a hands-on drill so you actually retain it.",
      how: [
        "Paste your AI-generated snippet into the code box and enter a title.",
        "Choose Target Stack and Practice Format (Fill Logic, Bug Hunt, or Rewrite From Scratch).",
        "Click 'Convert & Practice Now' to jump straight into the arena."
      ],
      result: "Saves the drill under your chosen Stack with core logic masked or buggy for manual practice."
    }
  },
  {
    id: "due-only-sprint",
    category: "interview",
    route: "/interview/sprint",
    icon: Zap,
    iconColor: "text-amber-400",
    title: "Due-Only Sprint (Daily Recall)",
    badge: "Daily 15 Qs",
    mr: {
      what: "तुमच्या सर्व Interview Sets मधून आज revision साठी बाकी असलेले टॉप 15 प्रश्न एकत्र दाखवते.",
      how: [
        "दररोज 'Due-Only Sprint' उघडा आणि प्रत्येक प्रश्नाचं उत्तर मनात किंवा बोलून द्या.",
        "उत्तर तपासल्यानंतर खालील ४ पैकी एक बटन नक्की दाबा: Again / Hard / Good / Easy."
      ],
      result: "'Again' दाबल्यास प्रश्न उद्या पुन्हा येतो; 'Good' दाबल्यास 3+ दिवसांनी येतो; 'Easy' दाबल्यास 7+ दिवसांनी येतो — म्हणजे रोज नवीन प्रश्न आपोआप येत राहतात! Rating न दाबता पुढे गेल्यास तोच प्रश्न उद्या परत येऊ शकतो."
    },
    en: {
      what: "Pulls up to 15 due questions across all your Interview Sets into one focused daily recall queue.",
      how: [
        "Open Due-Only Sprint daily and answer each question aloud or mentally.",
        "After checking the answer, always rate it using Again / Hard / Good / Easy."
      ],
      result: "'Again' schedules 1 day, 'Good' schedules 3+ days, and 'Easy' schedules 7+ days — rotating fresh questions daily."
    }
  },
  {
    id: "interview-hub",
    category: "interview",
    route: "/interview",
    icon: Mic,
    iconColor: "text-indigo-400",
    title: "Tech Q&A Hub & Mock Rounds",
    badge: "Voice + AI Eval",
    mr: {
      what: "Topic-wise तांत्रिक प्रश्नसंच (React, Node, MongoDB, System Design) आणि Voice Mock Interview.",
      how: [
        "कोणताही Interview Set उघडा — 'Practice Mode' किंवा 'Mock Round' निवडा (किंवा स्वतःचा नवीन set तयार करा).",
        "माइक वापरून बोलून उत्तर द्या किंवा टाइप करून सबमिट करा."
      ],
      result: "तुमच्या उत्तरातील तांत्रिक keywords तपासले जातात, AI score देते, आणि तुमची attempt history सेव्ह होते."
    },
    en: {
      what: "Topic-wise technical question banks and timed Voice/Text Mock Interview rounds.",
      how: [
        "Open any Interview Set and pick Practice Mode or Mock Round (or generate a custom set).",
        "Speak using the microphone or type your explanation to evaluate technical coverage."
      ],
      result: "Scores keyword accuracy, tracks attempt history, and schedules spaced repetition."
    }
  },
  {
    id: "self-intro-studio",
    category: "interview",
    route: "/self-intro",
    icon: Sparkles,
    iconColor: "text-emerald-400",
    title: "Self-Intro Studio",
    badge: "30s / 60s Pitch",
    mr: {
      what: "'Tell me about yourself' आणि प्रोजेक्ट एक्सप्लेनेशनसाठी तुमच्या Resume वरून सोप्या इंग्रजीत Intro स्क्रिप्ट बनवते.",
      how: [
        "तुमचा Resume PDF किंवा text इथे अपलोड करून 'Generate Scripts' दाबा.",
        "30-Second Intro, 60-Second Intro, Project Pitches आणि Resume वर विचारले जाणारे संभाव्य प्रश्न वाचा व बोला."
      ],
      result: "HR कॉल किंवा Technical Round च्या सुरुवातीला न अडखळता स्वतःची ओळख देण्यासाठी तयार स्क्रिप्ट आणि मराठी अर्थ मिळतो."
    },
    en: {
      what: "Generates natural 30s/60s self-introductions, project pitches, and likely resume questions from your Resume.",
      how: [
        "Upload your Resume PDF or paste text and generate personalized speaking scripts.",
        "Practice reading with the built-in cues and Marathi explanations."
      ],
      result: "Gives you ready-to-speak intro scripts and project pitches tailored to your actual resume."
    }
  },
  {
    id: "english-coach",
    category: "interview",
    route: "/english-polisher",
    icon: Sparkles,
    iconColor: "text-cyan-400",
    title: "English Fluency Coach",
    badge: "50 Daily Topics",
    mr: {
      what: "तुमचं मोडक्या-तोडक्या किंवा सोप्या इंग्रजीचं वाक्य नैसर्गिक, स्पष्ट आणि Professional English मध्ये रूपांतरित करतं.",
      how: [
        "रोजच्या 50 topics पैकी एक निवडा किंवा मनातील वाक्य इंग्रजीत लिहा/बोला.",
        "'Polish' बटनावर क्लिक करा — Easy English, Pro English आणि चुकलेल्या ग्रामरचं मराठी स्पष्टीकरण दिसेल."
      ],
      result: "रोजचा English Streak वाढतो, तुमची वाक्यं जतन होतात आणि इंटरव्ह्यूमध्ये बोलण्याचा आत्मविश्वास वाढतो."
    },
    en: {
      what: "Turns rough English sentences into clear Easy & Pro English with grammar explanations and daily speaking topics.",
      how: [
        "Pick today's topic out of 50 interview-focused themes and speak or type your answer.",
        "Run the polisher to inspect Easy vs Pro versions and mistake breakdowns."
      ],
      result: "Builds your daily speaking streak and saves polished sentences for quick review."
    }
  },
  {
    id: "calm-coach",
    category: "interview",
    route: "/calm-interview",
    icon: Shield,
    iconColor: "text-rose-400",
    title: "Calm Interview Coach",
    badge: "Anti-Freeze",
    mr: {
      what: "इंटरव्ह्यूमध्ये अचानक प्रश्न ऐकून डोकं सुन्न (blank/freeze) होण्याची भीती घालवणारा 5-second simulator.",
      how: [
        "Rescue Phrases शिका ('That's a great question, let me structure my thoughts...').",
        "Simulator सुरू करून 5 सेकंदाच्या आत बोलणं सुरू करायचा सराव करा."
      ],
      result: "तुमचा reaction time (sec) आणि calmness score मोजला जातो, ज्यामुळे प्रत्यक्ष इंटरव्ह्यूमध्ये घाई न करता शांत उत्तर देता येतं."
    },
    en: {
      what: "Anti-panic and 5-second response trainer to stop freezing during live HR or technical calls.",
      how: [
        "Review practical rescue phrases and breathing resets.",
        "Start the 3-question simulator and begin speaking within the 5-second window."
      ],
      result: "Measures reaction time, speaking pace (WPM), and calmness score per session."
    }
  },
  {
    id: "war-room",
    category: "interview",
    route: "/war-room",
    icon: Flame,
    iconColor: "text-orange-400",
    title: "Emergency War-Room",
    badge: "Pre-Call 15m",
    mr: {
      what: "अवघ्या १५ मिनिटांत कॉल किंवा इंटरव्ह्यू असल्यास तात्काळ तयारी करून देणारी emergency briefing sheet.",
      how: [
        "ज्या कंपनीचा इंटरव्ह्यू आहे तिची Job Description किंवा Role इथे टाका.",
        "'Generate War-Room Briefing' दाबा — Top likely questions, JD Traps आणि Last-Minute Revision points तयार होतील."
      ],
      result: "कॉलच्या १०–१५ मिनिटं आधी काय विचारलं जाऊ शकतं याची अचूक cheat-sheet समोर मिळते."
    },
    en: {
      what: "Last-minute 15-minute pre-interview cheat sheet with JD traps and likely technical questions.",
      how: [
        "Paste the target company's role and JD right before your interview call.",
        "Generate the War-Room briefing for rapid-fire points and trap warnings."
      ],
      result: "Delivers a high-priority briefing sheet you can scan in under 10 minutes."
    }
  },
  {
    id: "ats-resume-builder",
    category: "career",
    route: "/resume-builder",
    icon: FileText,
    iconColor: "text-amber-300",
    title: "ATS Resume Studio (.PDF & .DOCX + Audit)",
    badge: "All-Platform Shortlist",
    mr: {
      what: "Naukri, LinkedIn, Indeed, Workday, Greenhouse वर shortlist होणारा 1-Page ATS Resume, Live Audit आणि Portal Copy Kit.",
      how: [
        "तुमची जुनी PDF 'Import PDF' ने अपलोड करा किंवा Master Resume मधील 'Edit' गटात (Basics..Education) बदल करा; 'Clone Role' ने MERN / React / Node वेगळे clones बनवा.",
        "'Optimize' गटातील 'ATS Audit' मध्ये 0–100 Shortlist Score पहा आणि कमजोर bullets पुढे 'Wand (Rewrite With Impact)' दाबा.",
        "'Optimize' मधील 'Tailor JD' मध्ये कंपनीची JD पेस्ट करून Missing Keywords व Suggested Bullets 1-click add करा.",
        "Preview वर 'ATS Bot View' तपासा, 'Portal Sync' मधून Naukri 250-char Headline व Skills copy करा, आणि 'Export .docx' किंवा 'Export PDF' डाउनलोड करा."
      ],
      result: "एक पानाची (`100% Fit`) स्वच्छ, machine-readable `.docx` आणि selectable-text `.pdf` तयार होते, ज्यामुळे सर्व portals वर ATS parser तुमचे नाव, skills आणि metrics अचूक वाचतो."
    },
    en: {
      what: "1-Page ATS Resume Studio with Role Cloning, 0–100 Shortlist Audit, Impact Rewriter, ATS Bot View, Portal Sync, and .docx/.pdf Export.",
      how: [
        "Import your existing PDF/DOCX or refine content in the 'Edit' tabs (Basics..Education), then clone variants per target role.",
        "Open the 'Optimize' tabs: check 'ATS Audit' for weak verbs/missing metrics and use the Wand button to rewrite bullets.",
        "Paste a JD in 'Tailor JD' to inject missing skills and suggested bullets in 1 click.",
        "Verify 'ATS Bot View', copy Naukri/LinkedIn fields in 'Portal Sync', and export clean `.docx` or `.pdf`."
      ],
      result: "Outputs a 1-page OOXML `.docx` and text-layer `.pdf` verified for Naukri, Workday, Greenhouse, and Lever parsers."
    }
  },
  {
    id: "job-tracker",
    category: "career",
    route: "/apply-kit?tab=tracker",
    icon: ClipboardList,
    iconColor: "text-emerald-400",
    title: "Job Application Tracker",
    badge: "1-Paste JD Log",
    mr: {
      what: "रोज कुठे, कधी आणि कसं (Career Page Form, Gmail, Naukri, LinkedIn, Indeed, Glassdoor) apply केलं याची नोंद.",
      how: [
        "'Log Job Application' वर क्लिक करा; Company, Location, Full-Time/Part-Time, Onsite/WFH/Hybrid, Platform, आणि वापरलेला Resume Variant निवडा.",
        "संपूर्ण Job Description एकाच बॉक्समध्ये कॉपी-पेस्ट करून Save करा.",
        "त्याच JD नुसार resume बदलायचा असल्यास card वर 'Tailor Resume' दाबा — थेट Resume Builder उघडेल."
      ],
      result: "JD मधील skills आपोआप शोधल्या जातात, आधी त्याच कंपनीत apply केलं असल्यास alert मिळतो, आणि कोणत्या Resume Variant वर जास्त HR Calls (%) येतात ते stats मध्ये दिसते."
    },
    en: {
      what: "Logs every job application across portals with 1-box raw JD parsing, workMode/jobType filters, and Resume Variant analytics.",
      how: [
        "Click 'Log Job Application' and fill Company, Job Type, Work Mode, Platform, and Resume Variant Used.",
        "Paste the full raw JD in one box and save — skills are extracted automatically.",
        "Click 'Tailor Resume' on any job card to open Resume Builder with that JD pre-filled."
      ],
      result: "Tracks callback % per Resume clone, flags duplicate applications, and lets you view the exact JD instantly when HR calls."
    }
  },
  {
    id: "apply-kit-vault",
    category: "career",
    route: "/apply-kit?tab=vault",
    icon: Briefcase,
    iconColor: "text-sky-400",
    title: "Apply Kit (Vault, HR Emails & Call Scripts)",
    badge: "1-Click Apply",
    mr: {
      what: "Trusted Job Portals वर 1-click filtered search, Links/CTC Vault, HR Email, Cover Letter, Form Q&A आणि HR Call Scripts.",
      how: [
        "'Job Search Portals' tab मध्ये Role, Location, Internship/Job, Work Mode आणि Freshness (24h/3d/7d) निवडून सर्व trusted portals च्या filtered links थेट उघडा.",
        "'Quick Apply Vault' tab मध्ये तुमचे Links, Notice Period व CTC सेव्ह करा.",
        "'Email / Cover Letter / Form Q&A' tab मध्ये कंपनीचं नाव टाकून 1-click उत्तरं व मेल तयार करा.",
        "'Incoming / Outgoing HR Calls' tabs मध्ये पगार (CTC) किंवा नोटिस पिरियड बद्दल नेमकं काय बोलायचं याचे scripts वाचा."
      ],
      result: "दर वेळी नोकरीच्या portals वर filters लावत बसण्याची आणि forms मध्ये links कॉपी करण्याची गरज राहत नाही व HR ला व्यावसायिक उत्तरं पाठवता येतात."
    },
    en: {
      what: "1-click filtered search across trusted job portals, Quick Apply Vault links/CTC, tailored Cover Letters & HR emails, and HR call scripts.",
      how: [
        "Use 'Job Search Portals' to pick portals, role, location, job/internship, work mode, and freshness (24h/3d/7d) to open pre-filtered job feeds.",
        "Save LinkedIn, GitHub, Portfolio, Resume Drive link, and Notice Period in Quick Apply Vault.",
        "Generate tailored form answers, cover letters, and Gmail outreach messages.",
        "Practice CTC and notice-period replies in Incoming/Outgoing HR Call script tabs."
      ],
      result: "Cuts daily job-hunting and form-filling time drastically while keeping ready scripts for HR phone screenings."
    }
  },
  {
    id: "library-reader",
    category: "study",
    route: "/library",
    icon: BookOpen,
    iconColor: "text-emerald-400",
    title: "Library & PDF/Markdown Reader",
    badge: "Notes + Highlights",
    mr: {
      what: "तुमच्या सर्व Study PDFs, Markdown Notes आणि YouTube संदर्भांचं व्यवस्थित collection + Reader.",
      how: [
        "'Library' मध्ये Subject/Track तयार करा आणि PDF, `.md`, किंवा `.txt` फाईल अपलोड करा.",
        "कोणतीही फाईल उघडून Reader मध्ये महत्त्वाच्या ओळी Highlight करा, Notes आणि Bookmarks सेव्ह करा."
      ],
      result: "तुमचा वाचण्याचा वेग, पूर्ण झालेले documents आणि reading time आपोआप सेव्ह होतो आणि जिथे थांबलात तिथून पुढे वाचता येते."
    },
    en: {
      what: "Organized subject library for PDFs, Markdown notes, and study docs with highlights, bookmarks, and reading notes.",
      how: [
        "Create a Subject in Library and upload your PDF, `.md`, or `.txt` study material.",
        "Open any document in Reader to highlight key lines, add notes, and bookmark pages."
      ],
      result: "Saves last reading position, total reading minutes, and completed document counts."
    }
  },
  {
    id: "roadmap-challenges",
    category: "study",
    route: "/challenge",
    icon: CalendarCheck,
    iconColor: "text-amber-400",
    title: "Study Roadmaps (Daily Challenges)",
    badge: "Streak Tracker",
    mr: {
      what: "15 किंवा 30 दिवसांचे टप्प्याटप्प्याचे अभ्यासाचे आराखडे आणि रोजचे checklists.",
      how: [
        "Prompt, Template किंवा Document वरून तुमचा नवीन Roadmap तयार करा.",
        "दररोज त्या दिवसातील subtasks पूर्ण करून टिक (✓) करा."
      ],
      result: "तुमचा Roadmap Streak (`🔥 d`) आणि Progress `%` वाढतो, ज्यामुळे Study & Consistency Medals unlock होतात."
    },
    en: {
      what: "15-day or 30-day structured study plans with daily subtasks and streak tracking.",
      how: [
        "Create a Roadmap from a prompt, template, or document.",
        "Open today's day plan and check off subtasks as you complete them."
      ],
      result: "Calculates consecutive active streak days and completion percentage toward Study trophies."
    }
  },
  {
    id: "revision-center",
    category: "study",
    route: "/revision",
    icon: RotateCcw,
    iconColor: "text-sky-400",
    title: "Revision Center",
    badge: "Quick Recall",
    mr: {
      what: "वाचलेल्या Notes, Highlights आणि महत्त्वाच्या संकल्पनांची झटपट उजळणी (Spaced Flashcards).",
      how: [
        "'Revision' पेज उघडून तुमच्या subjects मधील due flashcards तपासा.",
        "लक्षात राहिलं की नाही ते mark करा."
      ],
      result: "महत्त्वाच्या व्याख्या व संकल्पना विसरण्यापूर्वीच वेळेवर समोर येतात."
    },
    en: {
      what: "Spaced repetition review queue for notes, highlights, and revision flashcards.",
      how: [
        "Open Revision Center and step through scheduled review cards.",
        "Mark confidence to adjust when each card reappears."
      ],
      result: "Prevents forgetting core concepts from notes and documents."
    }
  },
  {
    id: "profile-and-prizes",
    category: "profile",
    route: "/profile",
    icon: Trophy,
    iconColor: "text-yellow-300",
    title: "Profile & Bronze–Silver–Gold–Platinum Prizes",
    badge: "20 Real Trophies",
    mr: {
      what: "तुमचं Developer Profile आणि तुमच्या खऱ्या मेहनतीवर आधारित 20 Medals (Bronze, Silver, Gold, Platinum) + XP Rank Ladder.",
      how: [
        "वरच्या Navbar मध्ये तुमच्या नावावर किंवा Sidebar मधील 'Profile & Prizes' वर क्लिक करा.",
        "'Edit Profile' मधून तुमचं नाव, Target Role, Bio आणि GitHub/LinkedIn लिंक सेव्ह करा.",
        "Coding Lab, Interview Sprint, English/Calm, Job Tracker आणि Roadmap वापरत राहिल्यावर medals आपोआप unlock होतात."
      ],
      result: "प्रत्येक Bronze (+10 XP), Silver (+25 XP), Gold (+60 XP), Platinum (+120 XP) medal मिळाल्यावर तुमची Rank (Rookie → Bronze Coder → Silver Builder → Gold Engineer → Platinum Architect) वाढते आणि notification येते!"
    },
    en: {
      what: "Your Developer Profile & 20 real-progress trophies across 5 pillars (Bronze, Silver, Gold, Platinum) plus XP Rank Ladder.",
      how: [
        "Click your name pill in the top Navbar or 'Profile & Prizes' in the Sidebar.",
        "Use 'Edit Profile' to set your Target Role, Bio, GitHub/LinkedIn links, and theme.",
        "Keep practicing across Coding Lab, Interview Sprint, English/Calm, Job Tracker, and Roadmaps."
      ],
      result: "Automatically unlocks medals (+10 to +120 XP each), levels up your Rank toward Platinum Architect, and tracks locked progress bars."
    }
  }
];

export const HelpGuidePage = () => {
  const navigate = useNavigate();
  const [lang, setLang] = useState("mr"); // "mr" (Marathi) | "en" (English)
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");

  const isMr = lang === "mr";

  const categories = [
    { id: "all", label: isMr ? "सगळे Features" : "All Features", count: GUIDE_ITEMS.length },
    { id: "workspace", label: "Workspace", count: GUIDE_ITEMS.filter((i) => i.category === "workspace").length },
    { id: "coding", label: "Coding", count: GUIDE_ITEMS.filter((i) => i.category === "coding").length },
    { id: "interview", label: "Interview & Speaking", count: GUIDE_ITEMS.filter((i) => i.category === "interview").length },
    { id: "career", label: "Career", count: GUIDE_ITEMS.filter((i) => i.category === "career").length },
    { id: "study", label: "Study", count: GUIDE_ITEMS.filter((i) => i.category === "study").length },
    { id: "profile", label: "Profile & Prizes", count: GUIDE_ITEMS.filter((i) => i.category === "profile").length }
  ];

  const q = search.trim().toLowerCase();
  const visibleItems = GUIDE_ITEMS.filter((item) => {
    if (category !== "all" && item.category !== category) return false;
    if (!q) return true;
    const text = `${item.title} ${item.badge} ${item.mr.what} ${item.mr.how.join(" ")} ${item.mr.result} ${item.en.what} ${item.en.how.join(" ")} ${item.en.result}`.toLowerCase();
    return text.includes(q);
  });

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1440px] mx-auto font-sans">
      <PageHeader
        breadcrumb="STUDYFLOW // COMPLETE MANUAL & WORKFLOWS"
        title="StudyFlow Help & User Guide"
        description={
          isMr
            ? "सर्व 16 pages आणि प्रत्येक feature कसं वापरायचं, काय करायचं आणि ते केल्यावर नेमकं काय होतं — सगळं एकाच जागी सोप्या मराठीत!"
            : "Step-by-step guide to all 16 StudyFlow modules: what each does, how to use it, and what happens when you complete it."
        }
        badge={isMr ? "16 Modules • मराठी + EN" : "16 Modules • Complete Guide"}
        actions={
          <div className="inline-flex rounded-lg border border-white/[0.1] bg-[#0E1015] p-1 text-xs">
            <button
              type="button"
              onClick={() => setLang("mr")}
              className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                isMr ? "bg-indigo-600 text-white font-semibold" : "text-zinc-400 hover:text-white"
              }`}
            >
              मराठी (सोपी भाषा)
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                !isMr ? "bg-indigo-600 text-white font-semibold" : "text-zinc-400 hover:text-white"
              }`}
            >
              English
            </button>
          </div>
        }
      />

      {/* Recommended Daily 60-Min Routine */}
      <Card className="border-indigo-500/25 bg-gradient-to-r from-[#0E1015] via-[#131622] to-[#0E1015]">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Clock size={15} className="text-indigo-400" />
                <span>
                  {isMr
                    ? "रोजचा बेस्ट 60-Min Routine (ही सवय लावा!)"
                    : "Recommended Daily 60-Min StudyFlow Routine"}
                </span>
              </CardTitle>
              <CardDescription>
                {isMr
                  ? "हे ४ टप्पे रोज केल्यास coding विसरणार नाही, interview भीती जाईल आणि जास्त jobs shortlist होतील."
                  : "Follow these 4 focused 15-minute blocks daily to keep coding muscle memory sharp and boost shortlists."}
              </CardDescription>
            </div>
            <Badge variant="neutral" size="sm" icon={Keyboard}>
              Shortcut: Press / or Ctrl+K anywhere
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                step: "1. 15 Min",
                title: "Daily 15m Arena",
                desc: isMr
                  ? "हाताने 2–3 tasks सोडवा (Paste बंद). विसरलेले syntax लगेच ताजे होतात."
                  : "Solve 2–3 manual drills without copy-paste to retain raw syntax.",
                to: "/coding-lab"
              },
              {
                step: "2. 15 Min",
                title: "Due-Only Sprint",
                desc: isMr
                  ? "15 due प्रश्न बोलून revise करा आणि Again/Hard/Good/Easy दाबा."
                  : "Recall 15 due Q&A items and rate Again/Hard/Good/Easy.",
                to: "/interview/sprint"
              },
              {
                step: "3. 15 Min",
                title: "English + Calm Coach",
                desc: isMr
                  ? "रोज 1 topic वर बोला आणि 5-second freeze drill करा."
                  : "Practice 1 daily speaking topic + a 5-second calm drill.",
                to: "/english-polisher"
              },
              {
                step: "4. 15 Min",
                title: "ATS Resume + Job Tracker",
                desc: isMr
                  ? "JD match करून apply करा आणि Job Tracker मध्ये save करा."
                  : "Tailor resume to JD, apply with .docx/.pdf, and log in Tracker.",
                to: "/apply-kit?tab=tracker"
              }
            ].map((block) => (
              <div
                key={block.title}
                onClick={() => navigate(block.to)}
                className="p-3.5 rounded-lg bg-[#08090C] border border-white/[0.08] hover:border-indigo-500/45 transition-colors cursor-pointer flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <Badge variant="accent" size="sm">{block.step}</Badge>
                  <h4 className="text-xs font-semibold text-white pt-1">{block.title}</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">{block.desc}</p>
                </div>
                <span className="text-[11px] text-indigo-400 font-medium inline-flex items-center gap-1 pt-1">
                  Open <ArrowRight size={11} />
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filter & Search Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-[#0E1015] p-2.5 rounded-lg border border-white/[0.08]">
        <div className="overflow-x-auto no-scrollbar">
          <SegmentedTabs tabs={categories} activeTab={category} onChange={setCategory} />
        </div>
        <div className="w-full xl:w-72 shrink-0">
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch("")}
            placeholder={isMr ? "Feature शोधा (उदा. .md, resume, calm)..." : "Search help topic..."}
          />
        </div>
      </div>

      {/* Feature Manuals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const copy = isMr ? item.mr : item.en;

          return (
            <Card key={item.id} className="bg-[#0E1015] flex flex-col justify-between">
              <CardHeader className="pb-3 border-b border-white/[0.06]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#08090C] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <Icon size={17} className={item.iconColor} />
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="text-sm font-semibold text-white truncate">
                        {item.title}
                      </CardTitle>
                      <Badge variant="neutral" size="sm" className="mt-1">
                        {item.badge}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={ArrowRight}
                    onClick={() => navigate(item.route)}
                  >
                    {isMr ? "उघडा" : "Open"}
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="pt-4 space-y-3.5 text-xs">
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-300">
                    {isMr ? "१. हे Feature काय करतं?" : "1. What it does"}
                  </div>
                  <p className="text-zinc-300 leading-relaxed">{copy.what}</p>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                    {isMr ? "२. कसं वापरायचं? (Step-by-Step)" : "2. How to use (Step-by-Step)"}
                  </div>
                  <ul className="space-y-1.5">
                    {copy.how.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-zinc-300 leading-relaxed">
                        <span className="w-4 h-4 rounded-full bg-white/[0.06] text-[10px] font-mono text-zinc-300 flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-lg bg-emerald-500/[0.06] border border-emerald-500/20 space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 size={12} />
                    <span>{isMr ? "३. हे केल्यावर काय होतं?" : "3. What happens when you do this"}</span>
                  </div>
                  <p className="text-emerald-100/90 leading-relaxed">{copy.result}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default HelpGuidePage;
