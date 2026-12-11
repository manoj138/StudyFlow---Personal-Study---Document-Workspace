import React from "react";

const DENSITY_CONFIG = {
  comfortable: {
    pagePad: "13mm 14mm",
    nameSize: "text-[20pt]",
    headlineSize: "text-[10.5pt]",
    contactSize: "text-[8.8pt]",
    sectionHeadingSize: "text-[10pt]",
    bodySize: "text-[9.5pt]",
    metaSize: "text-[8.8pt]",
    sectionGap: "mt-3.5",
    itemGap: "mt-2",
    lineHeight: "leading-[1.38]"
  },
  balanced: {
    pagePad: "10.5mm 12.5mm",
    nameSize: "text-[18.5pt]",
    headlineSize: "text-[10pt]",
    contactSize: "text-[8.5pt]",
    sectionHeadingSize: "text-[9.5pt]",
    bodySize: "text-[9pt]",
    metaSize: "text-[8.4pt]",
    sectionGap: "mt-2.5",
    itemGap: "mt-1.5",
    lineHeight: "leading-[1.32]"
  },
  compact: {
    pagePad: "8.5mm 11mm",
    nameSize: "text-[17pt]",
    headlineSize: "text-[9.5pt]",
    contactSize: "text-[8.2pt]",
    sectionHeadingSize: "text-[9pt]",
    bodySize: "text-[8.5pt]",
    metaSize: "text-[8pt]",
    sectionGap: "mt-2",
    itemGap: "mt-1",
    lineHeight: "leading-[1.25]"
  }
};

const formatDisplayUrl = (url = "") =>
  String(url || "")
    .replace(/^https?:\/\/(www\.)?/i, "")
    .replace(/\/$/, "");

const ensureHref = (url = "") => {
  const s = String(url || "").trim();
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
};

const DEFAULT_SECTION_ORDER = [
  "summary",
  "skills",
  "experience",
  "projects",
  "education",
  "certifications"
];

const renderHighlightedText = (text = "", highlightKeywords = []) => {
  const str = String(text || "");
  if (!str || !Array.isArray(highlightKeywords) || highlightKeywords.length === 0) {
    return str;
  }
  const cleanKws = highlightKeywords
    .map((k) => String(k || "").trim())
    .filter((k) => k.length >= 2);
  if (cleanKws.length === 0) return str;

  const escaped = cleanKws
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(?<![A-Za-z0-9])(${escaped.join("|")})(?![A-Za-z0-9])`, "gi");
  const parts = str.split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} className="ats-kw-highlight">
        {part}
      </mark>
    ) : (
      part
    )
  );
};

export const AtsResumeSheet = React.forwardRef(({ resume, highlightKeywords = [] }, ref) => {
  if (!resume) return null;

  const d = DENSITY_CONFIG[resume.density] || DENSITY_CONFIG.balanced;
  const isModern = resume.templateStyle === "modern";
  const b = resume.basics || {};

  const visibleSkillGroups = (resume.skillGroups || []).filter(
    (g) => g.visible !== false && Array.isArray(g.skills) && g.skills.length > 0
  );
  const visibleExperience = (resume.experience || []).filter((e) => e.visible !== false);
  const visibleProjects = (resume.projects || []).filter((p) => p.visible !== false);
  const visibleEducation = (resume.education || []).filter((ed) => ed.visible !== false);
  const visibleCerts = (resume.certifications || []).filter((c) => c.visible !== false && c.text);

  const sectionTitleClass = isModern
    ? `${d.sectionHeadingSize} font-bold uppercase tracking-[0.06em] text-slate-800 border-b border-slate-300 pb-0.5 mb-1.5`
    : `${d.sectionHeadingSize} font-bold uppercase tracking-wider text-black border-b border-black pb-0.5 mb-1.5`;

  return (
    <div
      ref={ref}
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: d.pagePad,
        fontFamily: isModern ? "'Inter', Arial, sans-serif" : "'Georgia', 'Times New Roman', serif"
      }}
      className={`ats-resume-sheet bg-white text-black shadow-2xl mx-auto box-border overflow-hidden break-words ${d.lineHeight}`}
    >
      {/* Header / Basics */}
      <div className={isModern ? "text-left border-b-2 border-slate-800 pb-2" : "text-center pb-1.5"}>
        <h1 className={`${d.nameSize} font-bold tracking-tight text-black leading-tight`}>
          {b.fullName || "Your Name"}
        </h1>
        {b.headline && (
          <p className={`${d.headlineSize} font-semibold ${isModern ? "text-slate-700" : "text-neutral-800"} mt-0.5`}>
            {b.headline}
          </p>
        )}

        <div
          className={`${d.contactSize} text-neutral-800 mt-1 flex flex-wrap ${
            isModern ? "justify-start" : "justify-center"
          } items-center gap-x-2 gap-y-0.5`}
        >
          {b.location && <span>{b.location}</span>}
          {b.phone && (
            <>
              {b.location && <span>•</span>}
              <span>{b.phone}</span>
            </>
          )}
          {b.email && (
            <>
              {(b.location || b.phone) && <span>•</span>}
              <a href={`mailto:${b.email}`} className="underline text-black">
                {b.email}
              </a>
            </>
          )}
          {b.linkedinUrl && (
            <>
              <span>•</span>
              <a href={ensureHref(b.linkedinUrl)} target="_blank" rel="noreferrer" className="underline text-black">
                {formatDisplayUrl(b.linkedinUrl)}
              </a>
            </>
          )}
          {b.githubUrl && (
            <>
              <span>•</span>
              <a href={ensureHref(b.githubUrl)} target="_blank" rel="noreferrer" className="underline text-black">
                {formatDisplayUrl(b.githubUrl)}
              </a>
            </>
          )}
          {b.portfolioUrl && (
            <>
              <span>•</span>
              <a href={ensureHref(b.portfolioUrl)} target="_blank" rel="noreferrer" className="underline text-black">
                {formatDisplayUrl(b.portfolioUrl)}
              </a>
            </>
          )}
        </div>
      </div>

      {/* Dynamic Ordered Sections */}
      {(() => {
        const rawOrder = Array.isArray(resume.sectionOrder) && resume.sectionOrder.length > 0
          ? resume.sectionOrder
          : DEFAULT_SECTION_ORDER;
        const order = [
          ...rawOrder.filter((id) => DEFAULT_SECTION_ORDER.includes(id)),
          ...DEFAULT_SECTION_ORDER.filter((id) => !rawOrder.includes(id))
        ];

        const sectionsMap = {
          summary:
            resume.showSummary !== false && resume.summary ? (
              <section key="summary" className={d.sectionGap}>
                <h2 className={sectionTitleClass}>Summary</h2>
                <p className={`${d.bodySize} text-neutral-900`}>
                  {renderHighlightedText(resume.summary, highlightKeywords)}
                </p>
              </section>
            ) : null,
          skills:
            visibleSkillGroups.length > 0 ? (
              <section key="skills" className={d.sectionGap}>
                <h2 className={sectionTitleClass}>Technical Skills</h2>
                <div className="space-y-0.5">
                  {visibleSkillGroups.map((group, idx) => (
                    <div key={idx} className={`${d.bodySize} text-neutral-900`}>
                      <span className="font-bold text-black">{group.category}: </span>
                      <span>{renderHighlightedText(group.skills.join(", "), highlightKeywords)}</span>
                    </div>
                  ))}
                </div>
              </section>
            ) : null,
          experience:
            visibleExperience.length > 0 ? (
              <section key="experience" className={d.sectionGap}>
                <h2 className={sectionTitleClass}>Experience</h2>
                <div>
                  {visibleExperience.map((exp, idx) => {
                    const bullets = (exp.bullets || []).filter((bl) => bl.visible !== false && bl.text);
                    return (
                      <div key={idx} className={idx > 0 ? d.itemGap : ""}>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                          <div className={`${d.bodySize} font-bold text-black min-w-0 flex-1`}>
                            {exp.role}
                            {exp.company ? <span className="font-normal"> — {exp.company}</span> : null}
                            {exp.location ? <span className="font-normal text-neutral-700"> ({exp.location})</span> : null}
                          </div>
                          {exp.duration && (
                            <span
                              className={`${d.metaSize} font-semibold text-neutral-800 ${
                                String(exp.duration).length <= 28 ? "shrink-0 whitespace-nowrap" : "max-w-full break-words"
                              } text-right`}
                            >
                              {exp.duration}
                            </span>
                          )}
                        </div>
                        {bullets.length > 0 && (
                          <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                            {bullets.map((bl, bIdx) => (
                              <li key={bIdx} className={`${d.bodySize} text-neutral-900`}>
                                {renderHighlightedText(bl.text, highlightKeywords)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null,
          projects:
            visibleProjects.length > 0 ? (
              <section key="projects" className={d.sectionGap}>
                <h2 className={sectionTitleClass}>Projects</h2>
                <div>
                  {visibleProjects.map((proj, idx) => {
                    const bullets = (proj.bullets || []).filter((bl) => bl.visible !== false && bl.text);
                    return (
                      <div key={idx} className={idx > 0 ? d.itemGap : ""}>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                          <div className={`${d.bodySize} font-bold text-black min-w-0 flex-1`}>
                            {proj.name}
                            {proj.techStack && (
                              <span className={`${d.metaSize} font-normal italic text-neutral-800`}>
                                {" "}
                                | {renderHighlightedText(proj.techStack, highlightKeywords)}
                              </span>
                            )}
                          </div>
                          {proj.linkUrl && (
                            <a
                              href={ensureHref(proj.linkUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className={`${d.metaSize} underline text-black shrink-0`}
                            >
                              Link
                            </a>
                          )}
                        </div>
                        {bullets.length > 0 && (
                          <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                            {bullets.map((bl, bIdx) => (
                              <li key={bIdx} className={`${d.bodySize} text-neutral-900`}>
                                {renderHighlightedText(bl.text, highlightKeywords)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null,
          education:
            visibleEducation.length > 0 ? (
              <section key="education" className={d.sectionGap}>
                <h2 className={sectionTitleClass}>Education</h2>
                <div className="space-y-1">
                  {visibleEducation.map((ed, idx) => (
                    <div key={idx} className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <div className={d.bodySize}>
                        <span className="font-bold text-black">{ed.degree}</span>
                        {ed.institution ? <span className="text-neutral-800"> — {ed.institution}</span> : null}
                        {ed.score ? <span className="text-neutral-700"> ({ed.score})</span> : null}
                      </div>
                      {ed.year && (
                        <span className={`${d.metaSize} font-semibold text-neutral-800 shrink-0`}>
                          {ed.year}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ) : null,
          certifications:
            visibleCerts.length > 0 ? (
              <section key="certifications" className={d.sectionGap}>
                <h2 className={sectionTitleClass}>Certifications &amp; Highlights</h2>
                <ul className="list-disc pl-4 space-y-0.5">
                  {visibleCerts.map((c, idx) => (
                    <li key={idx} className={`${d.bodySize} text-neutral-900`}>
                      {renderHighlightedText(c.text, highlightKeywords)}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null
        };

        return order.map((key) => sectionsMap[key]);
      })()}
    </div>
  );
});

AtsResumeSheet.displayName = "AtsResumeSheet";
export default AtsResumeSheet;
