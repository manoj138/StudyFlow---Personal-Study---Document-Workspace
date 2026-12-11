/**
 * Trusted Job Portal Filtered URL Builder
 *
 * Constructs verified, filter-preapplied search URLs across major job portals
 * and direct company ATS career boards. Each portal entry documents which filters
 * are encoded natively in the URL and notes any portal-specific limitations.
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

const INDEED_FRESHNESS_MAP = {
  "24h": { code: "1", note: null },
  "3d": { code: "3", note: null },
  "7d": { code: "7", note: null },
  "14d": { code: "14", note: null },
  "30d": { code: "14", note: "Indeed caps URL freshness at 14 days — showing Last 14 Days." },
  any: { code: "", note: null }
};

const NAUKRI_WORK_MODE_MAP = {
  Onsite: "0",
  "Remote (WFH)": "2",
  Hybrid: "3"
};

const NAUKRI_FRESHNESS_MAP = {
  "24h": { code: "1", note: null },
  "3d": { code: "3", note: null },
  "7d": { code: "7", note: null },
  "14d": { code: "30", note: "Naukri offers 7d or 30d — mapped 14d to Last 30 Days." },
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

export const TRUSTED_PORTALS = [
  {
    id: "linkedin",
    name: "LinkedIn Jobs",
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
    category: "Full URL Filters",
    categoryVariant: "success",
    trackerPlatform: "Naukri.com",
    description: "Encodes keyword, city slug, jobAge (days), WFH/Hybrid toggle, internship flag, and experience.",
    build: (f) => {
      const fresh = NAUKRI_FRESHNESS_MAP[f.freshness] || NAUKRI_FRESHNESS_MAP.any;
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
      if (fresh.note) notes.push(fresh.note);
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
    category: "Full URL Filters",
    categoryVariant: "success",
    trackerPlatform: "Indeed",
    description: "Encodes search query (q), location (l), employment type (jt), and days posted (fromage).",
    build: (f) => {
      const fresh = INDEED_FRESHNESS_MAP[f.freshness] || INDEED_FRESHNESS_MAP.any;
      const locationVal = f.workMode === "Remote (WFH)" && !f.cleanLocation ? "Remote" : f.cleanLocation;

      const url = appendQuery("https://in.indeed.com/jobs", {
        q: f.role,
        l: locationVal,
        jt: INDEED_JOB_TYPE_MAP[f.jobType] || "",
        fromage: fresh.code
      });

      const notes = [];
      if (fresh.note) notes.push(fresh.note);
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
    id: "internshala",
    name: "Internshala",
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
    id: "wellfound",
    name: "Wellfound (Startups)",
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
    id: "foundit",
    name: "foundit (Monster India)",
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
    id: "company_ats",
    name: "Direct Company Career Boards (ATS)",
    category: "Google Site + Date",
    categoryVariant: "success",
    trackerPlatform: "Career Page (Form)",
    description: "Searches official Greenhouse, Lever, and Ashby career pages directly via Google site: + freshness filter.",
    build: (f) => {
      const terms = [
        "(site:boards.greenhouse.io OR site:job-boards.greenhouse.io OR site:jobs.lever.co OR site:jobs.ashbyhq.com)"
      ];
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
        "Boards: Greenhouse / Lever / Ashby",
        f.role && `Role: "${f.role}"`,
        f.cleanLocation && `Location: ${f.cleanLocation}`,
        f.jobType !== "Full-Time" && `Type: ${f.jobType}`,
        f.workMode === "Remote (WFH)" && "Remote",
        tbs && `Google Date: ${f.freshnessLabel}`
      ].filter(Boolean);

      return { url, applied, notes: [] };
    }
  }
];

export const buildPortalSearchLinks = (rawFilters = {}, selectedPortalIds = null) => {
  const filters = normalizeFilters(rawFilters);
  const selectedList = Array.isArray(selectedPortalIds)
    ? selectedPortalIds
    : TRUSTED_PORTALS.map((p) => p.id);
  const selectedSet = new Set(selectedList);

  return TRUSTED_PORTALS.filter((portal) => selectedSet.has(portal.id)).map((portal) => {
    const built = portal.build(filters);
    return {
      id: portal.id,
      name: portal.name,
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
