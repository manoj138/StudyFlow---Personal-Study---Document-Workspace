import React, { useEffect, useState } from "react";
import { Wand2, RotateCcw, Copy, Check, Save } from "lucide-react";
import { Modal, Button, Textarea } from "../ui";
import {
  getRoadmapFormatPrompts,
  updateRoadmapFormatPrompt,
  resetRoadmapFormatPrompt
} from "../../services/challengeService";
import { useToast } from "../../context/ToastContext";

const FILE_TYPES = ["md", "txt", "docx", "pdf"];

export const RoadmapFormatPromptsModal = ({ isOpen, onClose }) => {
  const { toast } = useToast();
  const [formatPrompts, setFormatPrompts] = useState({});
  const [activeTab, setActiveTab] = useState("md");
  const [draftText, setDraftText] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [copiedType, setCopiedType] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    const loadPrompts = async () => {
      try {
        setLoading(true);
        const res = await getRoadmapFormatPrompts();
        if (active && res?.success && res.prompts) {
          setFormatPrompts(res.prompts);
          setDraftText(res.prompts[activeTab]?.promptText || "");
        }
      } catch (err) {
        toast.error("Could not load Roadmap format prompts.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPrompts();
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (formatPrompts[activeTab]) {
      setDraftText(formatPrompts[activeTab].promptText || "");
    }
  }, [activeTab, formatPrompts]);

  const handleCopy = async () => {
    const textToCopy = draftText || formatPrompts[activeTab]?.promptText || "";
    if (!textToCopy.trim()) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedType(activeTab);
      toast.success(`Copied Roadmap .${activeTab.toUpperCase()} prompt!`);
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      toast.error("Failed to copy prompt.");
    }
  };

  const handleSave = async () => {
    if (!draftText.trim()) {
      toast.warning("Prompt text cannot be empty.");
      return;
    }
    try {
      setSaving(true);
      const res = await updateRoadmapFormatPrompt(activeTab, draftText);
      if (res?.success && res.prompts) {
        setFormatPrompts(res.prompts);
        toast.success(res.message || `Saved custom .${activeTab.toUpperCase()} prompt!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not save Roadmap prompt.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    try {
      setResetting(true);
      const res = await resetRoadmapFormatPrompt(activeTab);
      if (res?.success && res.prompts) {
        setFormatPrompts(res.prompts);
        setDraftText(res.prompts[activeTab]?.promptText || "");
        toast.success(res.message || `Reset .${activeTab.toUpperCase()} prompt to default.`);
      }
    } catch (err) {
      toast.error("Could not reset Roadmap prompt.");
    } finally {
      setResetting(false);
    }
  };

  const activeInfo = formatPrompts[activeTab];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Roadmap Format Prompts"
      icon={Wand2}
      description="Copy or customize exact AI prompts for .md, .txt, .docx, and .pdf so uploaded roadmaps parse deterministically day-by-day."
      maxWidth="max-w-2xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={RotateCcw}
            loading={resetting}
            disabled={loading}
            onClick={handleReset}
          >
            Reset .{activeTab.toUpperCase()} Default
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={copiedType === activeTab ? Check : Copy}
              disabled={loading || !draftText.trim()}
              onClick={handleCopy}
            >
              {copiedType === activeTab ? "Copied!" : "Copy Prompt"}
            </Button>
            <Button
              type="button"
              variant="indigo"
              size="sm"
              icon={Save}
              loading={saving}
              disabled={loading}
              onClick={handleSave}
            >
              Save .{activeTab.toUpperCase()} Prompt
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-1.5 bg-[#08090C] p-1 rounded-lg border border-white/[0.08]">
          {FILE_TYPES.map((ft) => {
            const info = formatPrompts[ft];
            const isSelected = activeTab === ft;
            return (
              <button
                key={ft}
                type="button"
                onClick={() => setActiveTab(ft)}
                className={`py-2 px-2 rounded-md text-xs font-mono transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  isSelected
                    ? "bg-[#1C202C] text-white font-semibold border border-indigo-500/40"
                    : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                }`}
              >
                <span>.{ft.toUpperCase()}</span>
                {info?.isCustomized && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Customized" />
                )}
              </button>
            );
          })}
        </div>

        {activeInfo?.parserRules?.length > 0 && (
          <div className="p-3 rounded-lg bg-[#08090C] border border-white/[0.08] space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
              How Roadmap Parser Reads .{activeTab.toUpperCase()} Files
            </div>
            <ul className="space-y-1 text-[11px] text-zinc-300 list-disc list-inside">
              {activeInfo.parserRules.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </div>
        )}

        <Textarea
          label={`${activeInfo?.label || `.${activeTab.toUpperCase()}`} Roadmap Prompt`}
          rows={12}
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          placeholder={loading ? "Loading prompt..." : "Enter custom roadmap format prompt..."}
          className="font-mono text-xs leading-relaxed"
        />
      </div>
    </Modal>
  );
};
