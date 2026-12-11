/**
 * Trusted Job Portal Filtered URL Builder
 *
 * Constructs verified, filter-preapplied search URLs across 20 trusted Indian,
 * global remote, startup, fresher, and direct company ATS job portals.
 * Each entry encodes the parameters natively supported by that portal and notes
 * any platform-specific URL quirks honestly.
 */

export const FRESHNESS_OPTIONS = [
  { value: "24h", label: "Last 24 Hours" },
  { value: "3d", label: "Last 3 Days" },
  { value: "7d", label: "Last 7 Days" },
  { value: "14d", label: "Last 14 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "any", label: "Anytime" }
];

export const PORTAL_WORK_MODE_OPTIONS = [
  { value: "all", label: "All Work Modes" },
  { value: "Remote (WFH)", label: "Remote (WFH)" },
  { value: "Hybrid", label: "Hybrid" },
  { value: "Onsite", label: "Onsite" }
];

export const EXPERIENCE_FILTER_OPTIONS = [
  { value: "any", label: "Any Experience" },
  { value: "0", label: "Fresher (0 yrs)" },
  { value: "1", label: "1+ Year" },
  { value: "2", label: "2+ Years" },
  { value: "3", label: "3+ Years" }
];

export const QUICK_ROLE_PRESETS = [
  "MERN Stack Developer",
  "Full Stack Developer",
  "React.js Developer",
  "Node.js Developer",
  "Frontend Developer",
  "Backend Developer"
];

export const QUICK_LOCATION_PRESETS = [
  "Pune",
  "Bangalore",
  "Mumbai",
  "Hyderabad",
  "India",
  "Remote"
];

export const PORTAL_GROUPS = [
  "Major Portals",
  "Tech & Startups",
  "Freshers & Internships",
  "Remote & Global",
  "Direct Company ATS"
];

export const DEFAULT_CORE_PORTAL_IDS = [
  "linkedin",
  "naukri",
  "indeed",
  "glassdoor",
  "hirist",
  "instahyre",
  "internshala",
  "wellfound",
  "foundit",
  "company_ats"
];

export const PORTAL_PACKS = [
  { id: "core", label: "Core 10", portalIds: DEFAULT_CORE_PORTAL_IDS },
  {
    id: "india",
    label: "India Portals",
    portalIds: ["linkedin", "naukri", "indeed", "glassdoor", "foundit", "simplyhired", "shine", "timesjobs", "hirist", "instahyre", "cutshort"]
  },
  {
    id: "tech_startup",
    label: "Tech & Startups",
    portalIds: ["linkedin", "hirist", "instahyre", "cutshort", "wellfound", "workatastartup", "company_ats"]
  },
  {
    id: "fresher",
    label: "Freshers & Internships",
    portalIds: ["internshala", "unstop", "freshersworld", "naukri", "linkedin", "indeed", "workatastartup"]
  },
  {
    id: "remote",
    label: "100% Remote",
    portalIds: ["linkedin", "remotive", "weworkremotely", "wellfound", "workatastartup", "cutshort", "internshala"]
  },
  {
    id: "direct_ats",
    label: "Direct ATS Boards",
    portalIds: ["company_ats", "enterprise_ats"]
  }
];

export const toUrlSlug = (value = "") =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\.(js|ts)\b/g, "$1")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const appendQuery = (baseUrl, params = {}) => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      sp.set(key, String(val).trim());
    }
  });
  const qs = sp.toString();
  return qs ? `${baseUrl}?${qs}` : baseUrl;
};

const getFreshnessLabel = (freshness) =>
  FRESHNESS_OPTIONS.find((opt) => opt.value === freshness)?.label || "Anytime";

const extractPrimarySkillSlug = (role = "", mode = "cutshort") => {
  const r = String(role || "").toLowerCase();
  if (r.includes("react")) return mode === "instahyre" ? "react.js" : "react-js";
  if (r.includes("node")) return mode === "instahyre" ? "node.js" : "node-js";
  if (r.includes("next")) return mode === "instahyre" ? "next.js" : "next-js";
  if (r.includes("mern") || r.includes("full stack") || r.includes("fullstack")) return "javascript";
  if (r.includes("javascript") || r.includes("frontend")) return "javascript";
  if (r.includes("python") || r.includes("django") || r.includes("flask")) return "python";
  if (r.includes("java")) return "java";
  if (r.includes("backend")) return mode === "instahyre" ? "node.js" : "node-js";
  return "";
};

const normalizeFilters = (raw = {}) => {
  const role = String(raw.role || "").trim();
  const rawLocation = String(raw.location || "").trim();
  const isRemoteLocationText = rawLocation.toLowerCase() === "remote";
  const jobType = String(raw.jobType || "Full-Time").trim() || "Full-Time";
  const rawWorkMode = String(raw.workMode || "all").trim() || "all";
  const workMode = rawWorkMode === "all" && isRemoteLocationText ? "Remote (WFH)" : rawWorkMode;
  const freshness = String(raw.freshness || "7d").trim() || "7d";
  const experience = String(raw.experience || "any").trim() || "any";

  return {
    role,
    rawLocation,
    cleanLocation: isRemoteLocationText ? "" : rawLocation,
    isRemoteLocationText,
    roleSlug: toUrlSlug(role),
    locSlug: toUrlSlug(isRemoteLocationText ? "" : rawLocation),
    jobType,
    workMode,
    freshness,
    freshnessLabel: getFreshnessLabel(freshness),
    experience
  };
};

const LINKEDIN_JOB_TYPE_MAP = {
  "Full-Time": "F",
  "Part-Time": "P",
  "Contract / Freelance": "C",
  Internship: "I"
};

const LINKEDIN_WORK_MODE_MAP = {
  Onsite: "1",
  "Remote (WFH)": "2",
  Hybrid: "3"
};

const LINKEDIN_FRESHNESS_MAP = {
  "24h": { code: "r86400", note: null },
  "3d": { code: "r604800", note: "LinkedIn offers 24h or 7d — mapped 3d to Past 7 Days." },
  "7d": { code: "r604800", note: null },
  "14d": { code: "r2592000", note: "LinkedIn offers 7d or 30d — mapped 14d to Past 30 Days." },
  "30d": { code: "r2592000", note: null },
  any: { code: "", note: null }
};

const INDEED_JOB_TYPE_MAP = {
  "Full-Time": "fulltime",
  "Part-Time": "parttime",
  "Contract / Freelance": "contract",
  Internship: "internship"
};

const DAYS_FRESHNESS_14_CAP_MAP = {
  "24h": { code: "1", note: null },
  "3d": { code: "3", note: null },
  "7d": { code: "7", note: null },
  "14d": { code: "14", note: null },
  "30d": { code: "14", note: "Portal caps URL freshness at 14 days — showing Last 14 Days." },
  any: { code: "", note: null }
};

const NAUKRI_WORK_MODE_MAP = {
  Onsite: "0",
  "Remote (WFH)": "2",
  Hybrid: "3"
};

const DAYS_FRESHNESS_30_MAP = {
  "24h": { code: "1", note: null },
  "3d": { code: "3", note: null },
  "7d": { code: "7", note: null },
  "14d": { code: "30", note: "Portal offers 7d or 30d — mapped 14d to Last 30 Days." },
  "30d": { code: "30", note: null },
  any: { code: "", note: null }
};

const GLASSDOOR_JOB_TYPE_MAP = {
  "Full-Time": "fulltime",
  "Part-Time": "parttime",
  "Contract / Freelance": "contract",
  Internship: "internship"
};

const GLASSDOOR_FRESHNESS_MAP = {
  "24h": "1",
  "3d": "3",
  "7d": "7",
  "14d": "14",
  "30d": "30",
  any: "-1"
};

const GOOGLE_TBS_MAP = {
  "24h": "qdr:d",
  "3d": "qdr:d3",
  "7d": "qdr:w",
  "14d": "qdr:w2",
  "30d": "qdr:m",
  any: ""
};

const buildGoogleAtsUrl = (f, domains, labelTag) => {
  const siteClause = `(${domains.map((d) => `site:${d}`).join(" OR ")})`;
  const terms = [siteClause];
  if (f.role) terms.push(`"${f.role}"`);
  if (f.jobType === "Internship") terms.push("internship");
  else if (f.jobType === "Part-Time") terms.push(`"part-time"`);
  else if (f.jobType === "Contract / Freelance") terms.push("contract");
  if (f.workMode === "Remote (WFH)") terms.push("remote");
  if (f.cleanLocation) terms.push(`"${f.cleanLocation}"`);

  const tbs = GOOGLE_TBS_MAP[f.freshness] || "";
  const url = appendQuery("https://www.google.com/search", {
    q: terms.join(" "),
    tbs
  });

  const applied = [
    labelTag,
    f.role && `Role: "${f.role}"`,
    f.cleanLocation && `Location: ${f.cleanLocation}`,
    f.jobType !== "Full-Time" && `Type: ${f.jobType}`,
    f.workMode === "Remote (WFH)" && "Remote",
    tbs && `Google Date: ${f.freshnessLabel}`
  ].filter(Boolean);

  return { url, applied, notes: [] };
};

export const TRUSTED_PORTALS = [
  // =========================================================================
  // 1. MAJOR INDIA & GLOBAL PORTALS
  // =========================================================================
  {
    id: "linkedin",
    name: "LinkedIn Jobs",
    group: "Major Portals",
    category: "Full URL Filters",
    categoryVariant: "success",
    trackerPlatform: "LinkedIn",
    description: "Encodes keywords, location, job type, work mode (WFH/Hybrid/Onsite), and date posted.",
    build: (f) => {
      const fresh = LINKEDIN_FRESHNESS_MAP[f.freshness] || LINKEDIN_FRESHNESS_MAP.any;
      const effectiveLocation = f.cleanLocation || (f.isRemoteLocationText ? "India" : "");
      const url = appendQuery("https://www.linkedin.com/jobs/search/", {
        keywords: f.role,
        location: effectiveLocation,
        f_TPR: fresh.code,
        f_JT: LINKEDIN_JOB_TYPE_MAP[f.jobType] || "",
        f_WT: LINKEDIN_WORK_MODE_MAP[f.workMode] || ""
      });

      const applied = [
        f.role && `Role: ${f.role}`,
        effectiveLocation && `Location: ${effectiveLocation}`,
        `Type: ${f.jobType}`,
        f.workMode !== "all" && `Mode: ${f.workMode}`,
        fresh.code && `Freshness: ${f.freshness === "3d" ? "Last 7 Days" : f.freshness === "14d" ? "Last 30 Days" : f.freshnessLabel}`
      ].filter(Boolean);

      return { url, applied, notes: fresh.note ? [fresh.note] : [] };
    }
  },
  {
    id: "naukri",
    name: "Naukri.com",
    group: "Major Portals",
    category: "Full URL Filters",
    categoryVariant: "success",
    trackerPlatform: "Naukri.com",
    description: "Encodes keyword, city slug, jobAge (days), WFH/Hybrid toggle, internship flag, and experience.",
    build: (f) => {
      const fresh = DAYS_FRESHNESS_30_MAP[f.freshness] || DAYS_FRESHNESS_30_MAP.any;
      let path = "/jobs-in-india";
      if (f.roleSlug && f.locSlug) {
        path = `/${f.roleSlug}-jobs-in-${f.locSlug}`;
      } else if (f.roleSlug) {
        path = `/${f.roleSlug}-jobs`;
      } else if (f.locSlug) {
        path = `/jobs-in-${f.locSlug}`;
      }

      const url = appendQuery(`https://www.naukri.com${path}`, {
        k: f.role,
        l: f.cleanLocation,
        experience: f.experience !== "any" ? f.experience : "",
        jobAge: fresh.code,
        wfhType: NAUKRI_WORK_MODE_MAP[f.workMode] || "",
        qinternship: f.jobType === "Internship" ? "1" : ""
      });

      const notes = [];
      if (fresh.note) notes.push(fresh.note.replace("Portal", "Naukri"));
      if (f.jobType === "Part-Time" || f.jobType === "Contract / Freelance") {
        notes.push(`Select "${f.jobType}" in Naukri's sidebar if needed.`);
      }

      const applied = [
        f.role && `Role: ${f.role}`,
        f.cleanLocation && `Location: ${f.cleanLocation}`,
        f.jobType === "Internship" && "Internship Only",
        f.workMode !== "all" && `Mode: ${f.workMode}`,
        fresh.code && `jobAge: ${fresh.code}d`,
        f.experience !== "any" && `Exp: ${f.experience}y`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "indeed",
    name: "Indeed India",
    group: "Major Portals",
    category: "Full URL Filters",
    categoryVariant: "success",
    trackerPlatform: "Indeed",
    description: "Encodes search query (q), location (l), employment type (jt), and days posted (fromage).",
    build: (f) => {
      const fresh = DAYS_FRESHNESS_14_CAP_MAP[f.freshness] || DAYS_FRESHNESS_14_CAP_MAP.any;
      const locationVal = f.workMode === "Remote (WFH)" && !f.cleanLocation ? "Remote" : f.cleanLocation;

      const url = appendQuery("https://in.indeed.com/jobs", {
        q: f.role,
        l: locationVal,
        jt: INDEED_JOB_TYPE_MAP[f.jobType] || "",
        fromage: fresh.code
      });

      const notes = [];
      if (fresh.note) notes.push(fresh.note.replace("Portal", "Indeed"));
      if (f.workMode === "Hybrid" || (f.workMode === "Remote (WFH)" && f.cleanLocation)) {
        notes.push(`Toggle "${f.workMode}" inside Indeed's Remote filter bar for city-specific filtering.`);
      }

      const applied = [
        f.role && `Role: ${f.role}`,
        locationVal && `Location: ${locationVal}`,
        `Type: ${f.jobType}`,
        fresh.code && `fromage: ${fresh.code}d`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "glassdoor",
    name: "Glassdoor",
    group: "Major Portals",
    category: "Full URL Filters",
    categoryVariant: "success",
    trackerPlatform: "Glassdoor",
    description: "Encodes sc.keyword, locKeyword, fromAge (days), jobType, and remoteWorkType.",
    build: (f) => {
      const fromAge = GLASSDOOR_FRESHNESS_MAP[f.freshness] || "-1";
      const url = appendQuery("https://www.glassdoor.com/Job/jobs.htm", {
        "sc.keyword": f.role,
        locKeyword: f.cleanLocation,
        fromAge: fromAge !== "-1" ? fromAge : "",
        jobType: GLASSDOOR_JOB_TYPE_MAP[f.jobType] || "",
        remoteWorkType: f.workMode === "Remote (WFH)" ? "1" : ""
      });

      const notes = [];
      if (f.workMode === "Hybrid" || f.workMode === "Onsite") {
        notes.push("Glassdoor public URL exposes Remote-only toggle; use UI filter for Hybrid/Onsite.");
      }

      const applied = [
        f.role && `Role: ${f.role}`,
        f.cleanLocation && `Location: ${f.cleanLocation}`,
        `Type: ${f.jobType}`,
        f.workMode === "Remote (WFH)" && "Remote Only",
        fromAge !== "-1" && `fromAge: ${fromAge}d`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "foundit",
    name: "foundit (Monster India)",
    group: "Major Portals",
    category: "Date-Sorted Search",
    categoryVariant: "accent",
    trackerPlatform: "Other",
    trackerCustomPlatform: "foundit (Monster India)",
    description: "Opens foundit search with keyword, location, experience, and sort=date (newest first).",
    build: (f) => {
      const url = appendQuery("https://www.foundit.in/search", {
        query: f.role,
        locations: f.cleanLocation,
        experience: f.experience !== "any" ? f.experience : "",
        sort: "date"
      });

      const notes = [
        "Sorted by newest posts (sort=date); refine Work Mode / Freshness from foundit sidebar if needed."
      ];

      const applied = [
        f.role && `Query: ${f.role}`,
        f.cleanLocation && `Location: ${f.cleanLocation}`,
        f.experience !== "any" && `Exp: ${f.experience}y`,
        "Sort: Latest Date"
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "simplyhired",
    name: "SimplyHired India",
    group: "Major Portals",
    category: "Full URL Filters",
    categoryVariant: "success",
    trackerPlatform: "Other",
    trackerCustomPlatform: "SimplyHired India",
    description: "Aggregates Indian listings with query (q), location (l), and posted-within days (fromage).",
    build: (f) => {
      const fresh = DAYS_FRESHNESS_14_CAP_MAP[f.freshness] || DAYS_FRESHNESS_14_CAP_MAP.any;
      const locationVal = f.workMode === "Remote (WFH)" && !f.cleanLocation ? "Remote" : f.cleanLocation;
      const url = appendQuery("https://www.simplyhired.co.in/search", {
        q: f.role,
        l: locationVal,
        fromage: fresh.code
      });

      const notes = [];
      if (fresh.note) notes.push(fresh.note.replace("Portal", "SimplyHired"));

      const applied = [
        f.role && `q: ${f.role}`,
        locationVal && `l: ${locationVal}`,
        fresh.code && `fromage: ${fresh.code}d`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "shine",
    name: "Shine.com",
    group: "Major Portals",
    category: "Path + Latest Sort",
    categoryVariant: "accent",
    trackerPlatform: "Other",
    trackerCustomPlatform: "Shine.com",
    description: "Popular Indian recruiter portal using role/city path slugs sorted by latest postings (sortBy=1).",
    build: (f) => {
      let path = "/job-search/";
      if (f.roleSlug && f.locSlug) {
        path = `/job-search/${f.roleSlug}-jobs-in-${f.locSlug}`;
      } else if (f.roleSlug) {
        path = `/job-search/${f.roleSlug}-jobs`;
      } else if (f.locSlug) {
        path = `/job-search/jobs-in-${f.locSlug}`;
      }

      const url = appendQuery(`https://www.shine.com${path}`, { sortBy: "1" });
      const notes = ["Sorted by latest listings (sortBy=1); toggle WFH or experience in Shine's left filters."];

      const applied = [
        f.role && `Role: ${f.roleSlug}`,
        f.cleanLocation && `Location: ${f.locSlug}`,
        "Sort: Latest (sortBy=1)"
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "timesjobs",
    name: "TimesJobs",
    group: "Major Portals",
    category: "Keyword + Location",
    categoryVariant: "accent",
    trackerPlatform: "Other",
    trackerCustomPlatform: "TimesJobs",
    description: "Direct Indian enterprise/IT job search encoding txtKeywords and txtLocation parameters.",
    build: (f) => {
      const url = appendQuery("https://www.timesjobs.com/candidate/job-search.html", {
        searchType: "personalizedSearch",
        txtKeywords: f.role,
        txtLocation: f.cleanLocation
      });

      const notes = ["Select exact freshness (1d / 3d / 7d) or work mode from TimesJobs' top filter bar after opening."];

      const applied = [
        f.role && `Keywords: ${f.role}`,
        f.cleanLocation && `Location: ${f.cleanLocation}`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },

  // =========================================================================
  // 2. INDIAN TECH & STARTUP SPECIALISTS
  // =========================================================================
  {
    id: "hirist",
    name: "Hirist.tech",
    group: "Tech & Startups",
    category: "Full Tech Filters",
    categoryVariant: "success",
    trackerPlatform: "Other",
    trackerCustomPlatform: "Hirist.tech",
    description: "India's IT & software engineering specialist portal with loc, minexp, and posting age filters.",
    build: (f) => {
      const fresh = DAYS_FRESHNESS_30_MAP[f.freshness] || DAYS_FRESHNESS_30_MAP.any;
      const slug = f.roleSlug || "software";
      const url = appendQuery(`https://www.hirist.tech/search/${slug}-jobs`, {
        loc: f.cleanLocation,
        minexp: f.experience !== "any" ? f.experience : "",
        posting: fresh.code
      });

      const notes = [];
      if (fresh.note) notes.push(fresh.note.replace("Portal", "Hirist"));
      if (f.workMode === "Remote (WFH)") {
        notes.push("Toggle Remote filter in Hirist results header if needed.");
      }

      const applied = [
        `Role: ${slug}`,
        f.cleanLocation && `loc: ${f.cleanLocation}`,
        f.experience !== "any" && `minexp: ${f.experience}y`,
        fresh.code && `posting: ${fresh.code}d`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "instahyre",
    name: "Instahyre",
    group: "Tech & Startups",
    category: "Tech City / Skill Path",
    categoryVariant: "warning",
    trackerPlatform: "Other",
    trackerCustomPlatform: "Instahyre",
    description: "Curated Indian product companies & high-pay tech startups routed by city or primary tech stack.",
    build: (f) => {
      const skillSlug = extractPrimarySkillSlug(f.role, "instahyre");
      let path = "/jobs-by-skill/javascript/";
      if (f.locSlug) {
        path = `/jobs-in-${f.locSlug}/`;
      } else if (skillSlug) {
        path = `/jobs-by-skill/${skillSlug}/`;
      }

      const url = `https://www.instahyre.com${path}`;
      const notes = [
        "Instahyre uses location or single-skill routes; apply job type, WFH & date filters inside your logged-in Instahyre feed."
      ];

      const applied = [
        f.locSlug ? `City: ${f.locSlug}` : skillSlug && `Skill: ${skillSlug}`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "cutshort",
    name: "Cutshort",
    group: "Tech & Startups",
    category: "Startup Path Routes",
    categoryVariant: "warning",
    trackerPlatform: "Other",
    trackerCustomPlatform: "Cutshort",
    description: "Trusted Indian startup hiring portal with skill, city, and dedicated remote-skill paths.",
    build: (f) => {
      const skillSlug = extractPrimarySkillSlug(f.role, "cutshort");
      let path = "/jobs";
      if (f.workMode === "Remote (WFH)") {
        path = skillSlug ? `/jobs/remote-${skillSlug}-jobs` : "/jobs/remote-jobs";
      } else if (f.locSlug) {
        path = `/jobs/${f.locSlug}`;
      } else if (skillSlug) {
        path = `/jobs/${skillSlug}`;
      }

      const url = `https://cutshort.io${path}`;
      const notes = [
        "Cutshort exposes category/remote paths; fine-tune experience & latest activity inside Cutshort after opening."
      ];

      const applied = [
        f.workMode === "Remote (WFH)"
          ? `Remote${skillSlug ? `: ${skillSlug}` : ""}`
          : f.locSlug
          ? `City: ${f.locSlug}`
          : skillSlug && `Skill: ${skillSlug}`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },

  // =========================================================================
  // 3. FRESHERS & INTERNSHIPS
  // =========================================================================
  {
    id: "internshala",
    name: "Internshala",
    group: "Freshers & Internships",
    category: "Path + Recent Order",
    categoryVariant: "accent",
    trackerPlatform: "Wellfound / Internshala",
    description: "Builds path slugs for internships vs jobs, keyword, city, and work-from-home routes.",
    build: (f) => {
      const isInternship = f.jobType === "Internship";
      const section = isInternship ? "internships" : "jobs";
      const noun = isInternship ? "internship" : "jobs";
      const pluralNoun = isInternship ? "internships" : "jobs";

      let slugSegment = "";
      if (f.workMode === "Remote (WFH)") {
        slugSegment = f.roleSlug ? `work-from-home-${f.roleSlug}-${pluralNoun}` : `work-from-home-${pluralNoun}`;
      } else if (f.roleSlug && f.locSlug) {
        slugSegment = `${f.roleSlug}-${noun}-in-${f.locSlug}`;
      } else if (f.roleSlug) {
        slugSegment = `${f.roleSlug}-${noun}`;
      } else if (f.locSlug) {
        slugSegment = `${noun}-in-${f.locSlug}`;
      }

      const url = slugSegment
        ? `https://internshala.com/${section}/${slugSegment}/`
        : `https://internshala.com/${section}/`;

      const notes = [
        "Internshala uses path slugs sorted natively by latest posts (no exact N-days URL parameter)."
      ];
      if (f.workMode === "Remote (WFH)" && f.cleanLocation) {
        notes.push("Work-from-home path overrides city filter on Internshala.");
      }

      const applied = [
        `Section: ${isInternship ? "Internships" : "Fresher Jobs"}`,
        f.role && `Role slug: ${f.roleSlug}`,
        f.workMode === "Remote (WFH)" ? "Work from Home" : f.cleanLocation && `Location: ${f.cleanLocation}`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "unstop",
    name: "Unstop",
    group: "Freshers & Internships",
    category: "Section Route",
    categoryVariant: "warning",
    trackerPlatform: "Other",
    trackerCustomPlatform: "Unstop",
    description: "India's top student, fresher & campus tech hiring platform separating Jobs vs Internships.",
    build: (f) => {
      const isInternship = f.jobType === "Internship";
      const url = isInternship ? "https://unstop.com/internships" : "https://unstop.com/jobs";
      const notes = [
        "Unstop applies role, city, WFH, and status filters client-side inside its sidebar after opening."
      ];

      const applied = [isInternship ? "Section: Internships" : "Section: Jobs"];
      return { url, applied, notes };
    }
  },
  {
    id: "freshersworld",
    name: "Freshersworld",
    group: "Freshers & Internships",
    category: "Keyword / City Route",
    categoryVariant: "accent",
    trackerPlatform: "Other",
    trackerCustomPlatform: "Freshersworld",
    description: "Dedicated entry-level & 0-2 yr hiring board supporting keyword query and city routes.",
    build: (f) => {
      const url = f.role
        ? appendQuery("https://www.freshersworld.com/jobs", { keyword: f.role })
        : f.locSlug
        ? `https://www.freshersworld.com/jobs/${f.locSlug}-jobs`
        : "https://www.freshersworld.com/jobs";

      const notes = ["Refine city, fresher batch year, and posting age inside Freshersworld filters if needed."];
      const applied = [
        f.role && `keyword: ${f.role}`,
        !f.role && f.locSlug && `City: ${f.locSlug}`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },

  // =========================================================================
  // 4. REMOTE & STARTUP GLOBAL
  // =========================================================================
  {
    id: "wellfound",
    name: "Wellfound (AngelList)",
    group: "Remote & Global",
    category: "Path-Based",
    categoryVariant: "warning",
    trackerPlatform: "Wellfound / Internshala",
    description: "Startup jobs directory mapped cleanly to /role/[slug] and /location/[slug] paths.",
    build: (f) => {
      let path = "/jobs";
      if (f.roleSlug && f.locSlug) {
        path = `/role/l/${f.roleSlug}/${f.locSlug}`;
      } else if (f.roleSlug) {
        path = `/role/${f.roleSlug}`;
      } else if (f.locSlug) {
        path = `/location/${f.locSlug}`;
      }

      const url = `https://wellfound.com${path}`;
      const notes = [
        "Wellfound public URLs filter by role/location path; set Remote / Internship / Newest filters inside Wellfound after opening."
      ];

      const applied = [
        f.role && `Role path: ${f.roleSlug}`,
        f.cleanLocation && `Location path: ${f.locSlug}`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "workatastartup",
    name: "YC Work at a Startup",
    group: "Remote & Global",
    category: "Startup URL Filters",
    categoryVariant: "accent",
    trackerPlatform: "Other",
    trackerCustomPlatform: "YC Work at a Startup",
    description: "Y Combinator startup engineering roles with jobType (fulltime/intern/contract) and remoteOnly.",
    build: (f) => {
      const jobTypeMap = {
        "Full-Time": "fulltime",
        Internship: "intern",
        "Contract / Freelance": "contract"
      };

      const url = appendQuery("https://www.workatastartup.com/jobs", {
        role: "eng",
        jobType: jobTypeMap[f.jobType] || "",
        remoteOnly: f.workMode === "Remote (WFH)" ? "true" : "",
        q: f.role
      });

      const notes = ["Includes curated YC-backed startups; sign in with a free YC account to view recruiter details."];
      const applied = [
        "Track: Engineering",
        jobTypeMap[f.jobType] && `Type: ${jobTypeMap[f.jobType]}`,
        f.workMode === "Remote (WFH)" && "remoteOnly=true",
        f.role && `q: ${f.role}`
      ].filter(Boolean);

      return { url, applied, notes };
    }
  },
  {
    id: "remotive",
    name: "Remotive (100% Remote)",
    group: "Remote & Global",
    category: "Remote Tech Feed",
    categoryVariant: "accent",
    trackerPlatform: "Other",
    trackerCustomPlatform: "Remotive",
    description: "Curated 100% remote software engineering job board (no unpaid/spam listings).",
    build: (f) => {
      const url = "https://remotive.com/remote-jobs/software-dev";
      const notes = [
        "Opens Remotive's verified Software Development remote feed (filter stack tags & India/Worldwide timezone inside the page)."
      ];
      return { url, applied: ["100% Remote", "Category: Software Dev"], notes };
    }
  },
  {
    id: "weworkremotely",
    name: "We Work Remotely",
    group: "Remote & Global",
    category: "Remote Stack Category",
    categoryVariant: "accent",
    trackerPlatform: "Other",
    trackerCustomPlatform: "We Work Remotely",
    description: "Trusted global remote board automatically routed to Full-Stack, Frontend, or Backend category.",
    build: (f) => {
      const r = f.role.toLowerCase();
      let slug = "remote-programming-jobs";
      let track = "All Programming";
      if (r.includes("mern") || r.includes("full stack") || r.includes("fullstack")) {
        slug = "remote-full-stack-programming-jobs";
        track = "Full-Stack Programming";
      } else if (r.includes("front") || r.includes("react") || r.includes("next")) {
        slug = "remote-front-end-programming-jobs";
        track = "Front-End Programming";
      } else if (r.includes("back") || r.includes("node") || r.includes("express")) {
        slug = "remote-back-end-programming-jobs";
        track = "Back-End Programming";
      }

      const url = `https://weworkremotely.com/categories/${slug}`;
      const notes = ["Listings display newest remote roles first; check timezone compatibility (Worldwide / EMEA / APAC)."];
      return { url, applied: ["100% Remote", `Category: ${track}`], notes };
    }
  },

  // =========================================================================
  // 5. DIRECT COMPANY CAREER BOARDS (ATS)
  // =========================================================================
  {
    id: "company_ats",
    name: "Direct ATS — Tech Startups",
    group: "Direct Company ATS",
    category: "Google Site + Date",
    categoryVariant: "success",
    trackerPlatform: "Career Page (Form)",
    description: "Searches official Greenhouse, Lever, and Ashby company career pages directly with Google freshness filter.",
    build: (f) =>
      buildGoogleAtsUrl(
        f,
        ["boards.greenhouse.io", "job-boards.greenhouse.io", "jobs.lever.co", "jobs.ashbyhq.com"],
        "Boards: Greenhouse / Lever / Ashby"
      )
  },
  {
    id: "enterprise_ats",
    name: "Direct ATS — Enterprise MNCs",
    group: "Direct Company ATS",
    category: "Google Site + Date",
    categoryVariant: "success",
    trackerPlatform: "Career Page (Form)",
    description: "Searches Workday, SmartRecruiters, and Workable official company career portals directly with date filter.",
    build: (f) =>
      buildGoogleAtsUrl(
        f,
        ["myworkdayjobs.com", "jobs.smartrecruiters.com", "apply.workable.com"],
        "Boards: Workday / SmartRecruiters / Workable"
      )
  }
];

export const buildPortalSearchLinks = (rawFilters = {}, selectedPortalIds = null) => {
  const filters = normalizeFilters(rawFilters);
  const selectedList = Array.isArray(selectedPortalIds)
    ? selectedPortalIds
    : DEFAULT_CORE_PORTAL_IDS;
  const selectedSet = new Set(selectedList);

  return TRUSTED_PORTALS.filter((portal) => selectedSet.has(portal.id)).map((portal) => {
    const built = portal.build(filters);
    return {
      id: portal.id,
      name: portal.name,
      group: portal.group,
      category: portal.category,
      categoryVariant: portal.categoryVariant,
      description: portal.description,
      trackerPlatform: portal.trackerPlatform,
      trackerCustomPlatform: portal.trackerCustomPlatform || "",
      url: built.url,
      applied: built.applied,
      notes: built.notes || [],
      normalizedFilters: filters
    };
  });
};
