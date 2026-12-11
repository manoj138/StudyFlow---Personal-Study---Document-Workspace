import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Filter,
  Globe,
  Info,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2
} from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Badge,
  Input,
  Select,
  EmptyState
} from "./ui";
import {
  DEFAULT_CORE_PORTAL_IDS,
  EXPERIENCE_FILTER_OPTIONS,
  FRESHNESS_OPTIONS,
  PORTAL_GROUPS,
  PORTAL_PACKS,
  PORTAL_WORK_MODE_OPTIONS,
  QUICK_LOCATION_PRESETS,
  QUICK_ROLE_PRESETS,
  TRUSTED_PORTALS,
  buildPortalSearchLinks
} from "../utils/jobPortalLinks";

const STORAGE_KEY_FILTERS = "studyflow_portal_search_filters_v1";
const STORAGE_KEY_PORTALS = "studyflow_portal_selected_ids_v2";
const STORAGE_KEY_PRESETS = "studyflow_portal_search_presets_v1";

const DEFAULT_FILTERS = {
  role: "MERN Stack Developer",
  location: "Pune",
  jobType: "Full-Time",
  workMode: "all",
  freshness: "24h",
  experience: "any"
};

const ALL_PORTAL_IDS = TRUSTED_PORTALS.map((portal) => portal.id);

const readStoredJson = (key, fallback) => {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const writeStoredJson = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

export const PortalSearchTab = ({
  jobTypeOptions = [],
  onCopy,
  copiedKey,
  onLogAppliedJob,
  flashStatus
}) => {
  const [filters, setFilters] = useState(() => {
    const saved = readStoredJson(STORAGE_KEY_FILTERS, null);
    return saved && typeof saved === "object"
      ? { ...DEFAULT_FILTERS, ...saved }
      : DEFAULT_FILTERS;
  });

  const [selectedPortalIds, setSelectedPortalIds] = useState(() => {
    const saved = readStoredJson(STORAGE_KEY_PORTALS, null);
    if (!Array.isArray(saved)) return DEFAULT_CORE_PORTAL_IDS;
    const validIds = new Set(ALL_PORTAL_IDS);
    return saved.filter((id) => validIds.has(id));
  });

  const [savedPresets, setSavedPresets] = useState(() => {
    const saved = readStoredJson(STORAGE_KEY_PRESETS, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [popupWarning, setPopupWarning] = useState("");

  useEffect(() => {
    writeStoredJson(STORAGE_KEY_FILTERS, filters);
  }, [filters]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEY_PORTALS, selectedPortalIds);
  }, [selectedPortalIds]);

  useEffect(() => {
    writeStoredJson(STORAGE_KEY_PRESETS, savedPresets);
  }, [savedPresets]);

  const portalLinks = useMemo(
    () => buildPortalSearchLinks(filters, selectedPortalIds),
    [filters, selectedPortalIds]
  );

  const updateFilter = (field, value) => {
    setPopupWarning("");
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const togglePortal = (portalId) => {
    setPopupWarning("");
    setSelectedPortalIds((prev) =>
      prev.includes(portalId) ? prev.filter((id) => id !== portalId) : [...prev, portalId]
    );
  };

  const handleSavePreset = () => {
    const freshnessShort =
      FRESHNESS_OPTIONS.find((f) => f.value === filters.freshness)?.label || filters.freshness;
    const labelParts = [
      filters.role.trim() || "Any Role",
      filters.workMode === "Remote (WFH)" && !filters.location.trim()
        ? "Remote"
        : filters.location.trim() || "India",
      filters.jobType,
      freshnessShort
    ];
    const label = labelParts.join(" · ");

    if (savedPresets.some((p) => p.label === label && p.portalIds?.length === selectedPortalIds.length)) {
      if (flashStatus) flashStatus("This exact filter preset is already saved.");
      return;
    }

    const nextPreset = {
      id: `${Date.now()}`,
      label,
      filters: { ...filters },
      portalIds: [...selectedPortalIds]
    };
    setSavedPresets((prev) => [nextPreset, ...prev].slice(0, 8));
    if (flashStatus) flashStatus(`Saved search preset: ${label}`);
  };

  const handleApplyPreset = (preset) => {
    if (!preset) return;
    setFilters({ ...DEFAULT_FILTERS, ...(preset.filters || {}) });
    if (Array.isArray(preset.portalIds) && preset.portalIds.length > 0) {
      const validIds = new Set(ALL_PORTAL_IDS);
      setSelectedPortalIds(preset.portalIds.filter((id) => validIds.has(id)));
    }
    setPopupWarning("");
    if (flashStatus) flashStatus(`Loaded preset: ${preset.label}`);
  };

  const handleDeletePreset = (id) => {
    setSavedPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleCopyAllLinks = () => {
    if (portalLinks.length === 0 || !onCopy) return;
    const text = portalLinks.map((item) => `${item.name}: ${item.url}`).join("\n");
    onCopy("all-portal-links", text);
    if (flashStatus) flashStatus(`Copied ${portalLinks.length} filtered job links!`);
  };

  const handleOpenAllSelected = () => {
    if (portalLinks.length === 0) return;
    setPopupWarning("");
    let blockedCount = 0;
    portalLinks.forEach((item) => {
      const win = window.open(item.url, "_blank", "noopener,noreferrer");
      if (!win) blockedCount += 1;
    });
    if (blockedCount > 0) {
      setPopupWarning(
        `Browser blocked ${blockedCount} pop-up tab(s). Allow pop-ups for this site or click "Open Filtered Jobs" on each portal card below.`
      );
    }
  };

  const normalizedJobTypes =
    jobTypeOptions.length > 0
      ? jobTypeOptions
      : ["Full-Time", "Internship", "Part-Time", "Contract / Freelance"];

  return (
    <div className="space-y-5">
      {/* Top Filter Studio Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Filter size={16} className="text-indigo-400" />
              <span>Trusted Job Portal Filter Studio</span>
            </CardTitle>
            <CardDescription>
              Pick your trusted portals, enter role, location, job/internship type & upload freshness — live pre-filtered links update below.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="secondary" size="sm" icon={Save} onClick={handleSavePreset}>
              Save Preset
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={RotateCcw}
              onClick={() => {
                setFilters(DEFAULT_FILTERS);
                setSelectedPortalIds(DEFAULT_CORE_PORTAL_IDS);
                setPopupWarning("");
              }}
            >
              Reset
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* 1. Trusted Portal Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
                1. Select Trusted Portals ({selectedPortalIds.length}/{TRUSTED_PORTALS.length})
              </label>
              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                {PORTAL_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => {
                      setSelectedPortalIds(pack.portalIds);
                      setPopupWarning("");
                    }}
                    className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-zinc-300 hover:text-white hover:border-indigo-500/40 cursor-pointer transition-colors"
                  >
                    {pack.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPortalIds(ALL_PORTAL_IDS);
                    setPopupWarning("");
                  }}
                  className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/35 text-indigo-300 hover:text-indigo-200 cursor-pointer"
                >
                  All ({TRUSTED_PORTALS.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPortalIds([]);
                    setPopupWarning("");
                  }}
                  className="px-2 py-0.5 rounded border border-white/[0.08] text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {PORTAL_GROUPS.map((groupName) => {
                const groupPortals = TRUSTED_PORTALS.filter((p) => p.group === groupName);
                if (groupPortals.length === 0) return null;
                return (
                  <div
                    key={groupName}
                    className="flex flex-col sm:flex-row sm:items-start gap-2 pt-2 first:pt-0 border-t first:border-t-0 border-white/[0.05]"
                  >
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 sm:w-40 shrink-0 sm:pt-1.5">
                      {groupName}
                    </span>
                    <div className="flex flex-wrap gap-1.5 flex-1">
                      {groupPortals.map((portal) => {
                        const isSelected = selectedPortalIds.includes(portal.id);
                        return (
                          <button
                            key={portal.id}
                            type="button"
                            onClick={() => togglePortal(portal.id)}
                            className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer select-none ${
                              isSelected
                                ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-200"
                                : "bg-[#08090C] border-white/[0.08] text-zinc-400 hover:text-zinc-200 hover:border-white/[0.16]"
                            }`}
                          >
                            <span
                              className={`w-3.5 h-3.5 rounded-[3px] flex items-center justify-center border ${
                                isSelected
                                  ? "bg-indigo-500 border-indigo-400 text-white"
                                  : "border-zinc-600 bg-transparent"
                              }`}
                            >
                              {isSelected && <Check size={10} strokeWidth={3} />}
                            </span>
                            <span>{portal.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Role & Location Inputs with Quick Chips */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Input
                label="Job Title / Role Keywords"
                placeholder="e.g. MERN Stack Developer, React.js Developer"
                value={filters.role}
                onChange={(e) => updateFilter("role", e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ROLE_PRESETS.map((presetRole) => {
                  const active = filters.role.trim().toLowerCase() === presetRole.toLowerCase();
                  return (
                    <button
                      key={presetRole}
                      type="button"
                      onClick={() => updateFilter("role", presetRole)}
                      className={`px-2 py-0.5 rounded text-[11px] border transition-colors cursor-pointer ${
                        active
                          ? "bg-indigo-500/20 border-indigo-500/40 text-indigo-300"
                          : "bg-white/[0.03] border-white/[0.07] text-zinc-400 hover:text-zinc-200 hover:border-white/[0.15]"
                      }`}
                    >
                      {presetRole}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Input
                label="Location (City or Country)"
                placeholder="e.g. Pune, Bangalore, India, or leave empty"
                value={filters.location}
                onChange={(e) => updateFilter("location", e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_LOCATION_PRESETS.map((presetLoc) => {
                  const active = filters.location.trim().toLowerCase() === presetLoc.toLowerCase();
                  return (
                    <button
                      key={presetLoc}
                      type="button"
                      onClick={() => {
                        if (presetLoc === "Remote") {
                          setFilters((prev) => ({
                            ...prev,
                            location: "",
                            workMode: "Remote (WFH)"
                          }));
                        } else {
                          updateFilter("location", presetLoc);
                        }
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] border transition-colors cursor-pointer ${
                        active || (presetLoc === "Remote" && filters.workMode === "Remote (WFH)" && !filters.location.trim())
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                          : "bg-white/[0.03] border-white/[0.07] text-zinc-400 hover:text-zinc-200 hover:border-white/[0.15]"
                      }`}
                    >
                      {presetLoc}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Job Type, Work Mode, Last Uploaded Freshness, Experience */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select
              label="Internship vs Job"
              value={filters.jobType}
              onChange={(e) => updateFilter("jobType", e.target.value)}
              options={normalizedJobTypes.map((t) => ({ value: t, label: t }))}
            />
            <Select
              label="Work Mode (WFH / Office)"
              value={filters.workMode}
              onChange={(e) => updateFilter("workMode", e.target.value)}
              options={PORTAL_WORK_MODE_OPTIONS}
            />
            <Select
              label="Last Uploaded (Freshness)"
              value={filters.freshness}
              onChange={(e) => updateFilter("freshness", e.target.value)}
              options={FRESHNESS_OPTIONS}
            />
            <Select
              label="Experience Filter"
              value={filters.experience}
              onChange={(e) => updateFilter("experience", e.target.value)}
              options={EXPERIENCE_FILTER_OPTIONS}
            />
          </div>

          {/* 4. Saved Quick Presets */}
          {savedPresets.length > 0 && (
            <div className="pt-2 border-t border-white/[0.06] space-y-2">
              <div className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={12} className="text-amber-400" />
                <span>Saved Filter Presets (1-Click Reload)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {savedPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="inline-flex items-center rounded-md bg-[#08090C] border border-white/[0.09] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="px-2.5 py-1 text-xs text-zinc-200 hover:bg-white/[0.05] cursor-pointer transition-colors"
                    >
                      {preset.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePreset(preset.id)}
                      title="Remove preset"
                      className="px-1.5 py-1 text-zinc-500 hover:text-rose-400 hover:bg-white/[0.04] border-l border-white/[0.06] cursor-pointer"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <Globe size={15} className="text-indigo-400" />
          <span>
            <strong>{portalLinks.length}</strong> live filtered{" "}
            {portalLinks.length === 1 ? "portal link" : "portal links"} ready
          </span>
        </div>
        {portalLinks.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              icon={copiedKey === "all-portal-links" ? Check : Copy}
              onClick={handleCopyAllLinks}
            >
              {copiedKey === "all-portal-links" ? "Copied All URLs" : "Copy All Links"}
            </Button>
            {portalLinks.length > 1 && (
              <Button variant="indigo" size="sm" icon={ExternalLink} onClick={handleOpenAllSelected}>
                Open Selected ({portalLinks.length})
              </Button>
            )}
          </div>
        )}
      </div>

      {popupWarning && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-3">
          <span>{popupWarning}</span>
          <button
            type="button"
            onClick={() => setPopupWarning("")}
            className="text-amber-300 hover:text-white shrink-0 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Generated Portal Cards */}
      {portalLinks.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No trusted portals selected"
          description="Select one or more job portals above to generate live pre-filtered links."
          action={
            <Button variant="indigo" size="sm" onClick={() => setSelectedPortalIds(ALL_PORTAL_IDS)}>
              Select All {TRUSTED_PORTALS.length} Portals
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {portalLinks.map((item) => {
            const copyId = `portal-${item.id}`;
            const isCopied = copiedKey === copyId;

            return (
              <Card key={item.id} className="flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-semibold text-zinc-100">{item.name}</h3>
                        <Badge variant={item.categoryVariant} size="sm">
                          {item.category}
                        </Badge>
                        {item.group && (
                          <Badge variant="outline" size="sm">
                            {item.group}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{item.description}</p>
                    </div>
                  </div>

                  {/* Active Filters Encoded */}
                  {item.applied.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.applied.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.07] text-zinc-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Limitation / Portal Quirk Notes */}
                  {item.notes.length > 0 && (
                    <div className="p-2 rounded-md bg-amber-500/[0.07] border border-amber-500/20 text-[11px] text-amber-200/90 flex items-start gap-1.5">
                      <Info size={13} className="text-amber-400 shrink-0 mt-0.5" />
                      <span>{item.notes.join(" ")}</span>
                    </div>
                  )}

                  {/* Generated URL Preview */}
                  <div
                    className="p-2 rounded-md bg-[#08090C] border border-white/[0.08] font-mono text-[11px] text-zinc-400 break-all line-clamp-2 select-all"
                    title={item.url}
                  >
                    {item.url}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center min-h-[34px] sm:min-h-[32px] px-3 py-1.5 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_1px_3px_rgba(0,0,0,0.5)] transition-all duration-150 gap-1.5"
                    >
                      <ExternalLink size={13} />
                      <span>Open Filtered Jobs</span>
                    </a>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={isCopied ? Check : Copy}
                      onClick={() => onCopy && onCopy(copyId, item.url)}
                    >
                      {isCopied ? "Copied" : "Copy Link"}
                    </Button>
                  </div>

                  {onLogAppliedJob && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Plus}
                      onClick={() =>
                        onLogAppliedJob({
                          roleTitle: filters.role.trim() || "Full Stack Developer",
                          location:
                            filters.workMode === "Remote (WFH)" && !filters.location.trim()
                              ? "Remote"
                              : filters.location.trim(),
                          jobType: filters.jobType,
                          workMode: filters.workMode === "all" ? "Onsite" : filters.workMode,
                          appliedPlatform: item.trackerPlatform,
                          customPlatform: item.trackerCustomPlatform || ""
                        })
                      }
                    >
                      Log Applied Job
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PortalSearchTab;
