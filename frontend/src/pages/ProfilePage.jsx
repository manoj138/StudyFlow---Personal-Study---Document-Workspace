import React, { useState, useEffect } from "react";
import {
  Trophy,
  Award,
  Medal,
  Crown,
  Lock,
  CheckCircle2,
  Edit3,
  Save,
  ExternalLink,
  Code2,
  Mic,
  Briefcase,
  BookOpen,
  Sparkles,
  Flame
} from "lucide-react";
import { getProfileWithTrophies, updateUserProfile } from "../services/profileService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { DocumentScannerLoader } from "../components/common/DocumentScannerLoader";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  MetricCard,
  PageHeader,
  SegmentedTabs,
  ProgressBar,
  Input,
  Textarea,
  Select,
  Modal
} from "../components/ui";

const TIER_STYLES = {
  bronze: {
    label: "Bronze",
    icon: Medal,
    cardBg: "bg-gradient-to-br from-[#19120D] to-[#0E1015] border-amber-700/45",
    iconWrap: "bg-amber-900/35 border-amber-600/45 text-amber-400",
    badgeClass: "bg-amber-900/30 border-amber-600/40 text-amber-300",
    barVariant: "warning"
  },
  silver: {
    label: "Silver",
    icon: Award,
    cardBg: "bg-gradient-to-br from-[#141820] to-[#0E1015] border-slate-400/40",
    iconWrap: "bg-slate-400/15 border-slate-300/40 text-slate-200",
    badgeClass: "bg-slate-400/15 border-slate-300/35 text-slate-200",
    barVariant: "neutral"
  },
  gold: {
    label: "Gold",
    icon: Trophy,
    cardBg: "bg-gradient-to-br from-[#1B170A] to-[#0E1015] border-yellow-400/50",
    iconWrap: "bg-yellow-500/20 border-yellow-400/50 text-yellow-300",
    badgeClass: "bg-yellow-500/15 border-yellow-400/45 text-yellow-300",
    barVariant: "warning"
  },
  platinum: {
    label: "Platinum",
    icon: Crown,
    cardBg: "bg-gradient-to-br from-[#0D1A24] via-[#131828] to-[#0E1015] border-cyan-400/55 shadow-[0_0_24px_rgba(34,211,238,0.08)]",
    iconWrap: "bg-cyan-500/20 border-cyan-300/55 text-cyan-300",
    badgeClass: "bg-cyan-500/15 border-cyan-400/45 text-cyan-200",
    barVariant: "accent"
  }
};

const ensureUrl = (url = "") => {
  const clean = String(url || "").trim();
  if (!clean) return "";
  return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
};

export const ProfilePage = () => {
  const { updateAuthUser } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [achievements, setAchievements] = useState(null);

  const [filterTab, setFilterTab] = useState("all");
  const [pillarFilter, setPillarFilter] = useState("all");

  // Edit Profile Modal
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    targetRole: "",
    bio: "",
    githubUrl: "",
    linkedinUrl: "",
    portfolioUrl: "",
    theme: "dark"
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await getProfileWithTrophies();
      if (res?.success) {
        setProfile(res.user);
        setAchievements(res.achievements);
        setForm({
          name: res.user?.name || "",
          targetRole: res.user?.targetRole || "Full Stack MERN Developer",
          bio: res.user?.bio || "",
          githubUrl: res.user?.githubUrl || "",
          linkedinUrl: res.user?.linkedinUrl || "",
          portfolioUrl: res.user?.portfolioUrl || "",
          theme: res.user?.preferences?.theme || "dark"
        });
        if (Array.isArray(res.achievements?.newlyUnlocked) && res.achievements.newlyUnlocked.length > 0) {
          res.achievements.newlyUnlocked.slice(0, 3).forEach((badge) => {
            toast.success(`${badge.tier.toUpperCase()} Prize Unlocked: ${badge.title} (+${badge.xp} XP)!`);
          });
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not load Profile & Trophies.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.warning("Name is required.");
      return;
    }
    try {
      setSaving(true);
      const res = await updateUserProfile({
        name: form.name.trim(),
        targetRole: form.targetRole.trim(),
        bio: form.bio.trim(),
        githubUrl: form.githubUrl.trim(),
        linkedinUrl: form.linkedinUrl.trim(),
        portfolioUrl: form.portfolioUrl.trim(),
        preferences: { theme: form.theme }
      });
      if (res?.success && res.user) {
        setProfile(res.user);
        updateAuthUser(res.user);
        setEditOpen(false);
        toast.success("Profile updated!");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <DocumentScannerLoader message="Loading Profile & Trophy Cabinet..." fullScreen={false} />;
  }

  const summary = achievements?.summary || {};
  const tierCounts = summary.tierCounts || { bronze: 0, silver: 0, gold: 0, platinum: 0 };
  const stats = achievements?.pillarStats || {};
  const trophies = achievements?.trophies || [];
  const rankMeta = TIER_STYLES[summary.rankTier] || TIER_STYLES.bronze;
  const RankIcon = rankMeta.icon;

  const pillars = ["all", ...new Set(trophies.map((t) => t.pillar))];
  const filteredTrophies = trophies.filter((t) => {
    if (pillarFilter !== "all" && t.pillar !== pillarFilter) return false;
    if (filterTab === "unlocked") return t.unlocked;
    if (filterTab === "locked") return !t.unlocked;
    if (["bronze", "silver", "gold", "platinum"].includes(filterTab)) {
      return t.tier === filterTab;
    }
    return true;
  });

  const tabs = [
    { id: "all", label: "All Prizes", count: trophies.length },
    { id: "unlocked", label: "Unlocked", count: summary.unlockedCount || 0 },
    { id: "locked", label: "Locked", count: Math.max(0, trophies.length - (summary.unlockedCount || 0)) },
    { id: "platinum", label: "Platinum", count: tierCounts.platinum || 0 },
    { id: "gold", label: "Gold", count: tierCounts.gold || 0 },
    { id: "silver", label: "Silver", count: tierCounts.silver || 0 },
    { id: "bronze", label: "Bronze", count: tierCounts.bronze || 0 }
  ];

  return (
    <div className="min-h-[calc(100dvh-53px)] text-zinc-100 p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1500px] mx-auto font-sans">
      <PageHeader
        breadcrumb="STUDYFLOW // PROFILE & TROPHY CABINET"
        title="Developer Profile & Prizes"
        description="Every Bronze, Silver, Gold & Platinum trophy unlocks automatically from your real coding, recall, communication, and job-hunt progress."
        badge={summary.rank || "Rookie Starter"}
        actions={
          <Button variant="indigo" size="sm" icon={Edit3} onClick={() => setEditOpen(true)}>
            Edit Profile
          </Button>
        }
      />

      {/* Profile Hero + XP Rank Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 bg-[#0E1015]">
          <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-cyan-500/20 border border-indigo-400/40 flex items-center justify-center text-2xl font-bold text-white shrink-0">
              {(profile?.name || "U").charAt(0).toUpperCase()}
            </div>

            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-white truncate">{profile?.name}</h2>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono border inline-flex items-center gap-1 ${rankMeta.badgeClass}`}>
                  <RankIcon size={12} /> {summary.rank || "Rookie Starter"}
                </span>
              </div>
              <p className="text-xs font-mono text-indigo-300">
                {profile?.targetRole || "Full Stack MERN Developer"} • {profile?.email}
              </p>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {profile?.bio || "Building daily MERN muscle memory, interview fluency, and ATS-ready applications inside StudyFlow."}
              </p>

              {(profile?.githubUrl || profile?.linkedinUrl || profile?.portfolioUrl) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {profile?.githubUrl && (
                    <a
                      href={ensureUrl(profile.githubUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-mono text-zinc-300 hover:text-white inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#08090C] border border-white/[0.08]"
                    >
                      GitHub <ExternalLink size={10} />
                    </a>
                  )}
                  {profile?.linkedinUrl && (
                    <a
                      href={ensureUrl(profile.linkedinUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-mono text-zinc-300 hover:text-white inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#08090C] border border-white/[0.08]"
                    >
                      LinkedIn <ExternalLink size={10} />
                    </a>
                  )}
                  {profile?.portfolioUrl && (
                    <a
                      href={ensureUrl(profile.portfolioUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-mono text-zinc-300 hover:text-white inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#08090C] border border-white/[0.08]"
                    >
                      Portfolio <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 bg-[#0E1015] border-indigo-500/25">
          <CardContent className="p-5 flex flex-col justify-between h-full gap-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono uppercase text-zinc-400">Career XP &amp; Rank Ladder</div>
                <div className="text-2xl font-bold text-white font-mono">
                  {summary.totalXp || 0} <span className="text-xs text-indigo-300 font-normal">XP Earned</span>
                </div>
              </div>
              <Badge variant="accent" size="sm">
                {summary.unlockedCount || 0}/{summary.totalCount || 20} Prizes
              </Badge>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>
                  {summary.nextRank
                    ? `Next Rank: ${summary.nextRank.name}`
                    : "Top Rank Achieved: Platinum Architect!"}
                </span>
                <span>
                  {summary.nextRank ? `${summary.nextRank.remainingXp} XP left` : "MAX"}
                </span>
              </div>
              <ProgressBar
                value={summary.rankProgressPercent || 0}
                size="sm"
                variant="accent"
              />
            </div>

            <div className="grid grid-cols-4 gap-2 pt-1">
              {["bronze", "silver", "gold", "platinum"].map((tier) => {
                const st = TIER_STYLES[tier];
                const Icon = st.icon;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setFilterTab(tier)}
                    className={`p-2 rounded-lg border text-center cursor-pointer transition-colors ${st.badgeClass}`}
                  >
                    <Icon size={14} className="mx-auto mb-0.5" />
                    <div className="text-sm font-bold font-mono">{tierCounts[tier] || 0}</div>
                    <div className="text-[10px] uppercase">{st.label}</div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Cross-Workspace Proof Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
        <MetricCard
          label="Coding Drills"
          value={stats.solvedDrills || 0}
          subtext={`${stats.codingStreak || 0}d streak • ${stats.firstTryRate || 0}% 1st-try`}
          icon={Code2}
        />
        <MetricCard
          label="Interview Qs"
          value={stats.masteredQs || 0}
          subtext={`${stats.reviewedQs || 0} reviewed • ${stats.mockAttempts || 0} mocks`}
          icon={Mic}
        />
        <MetricCard
          label="Communication"
          value={stats.englishCount || 0}
          subtext={`${stats.calmCount || 0} Calm Interview drills`}
          icon={Sparkles}
        />
        <MetricCard
          label="Career & ATS"
          value={stats.jobsApplied || 0}
          subtext={`ATS ${stats.bestAtsScore || 0}/100 • ${stats.callbacksCount || 0} callbacks`}
          icon={Briefcase}
        />
        <MetricCard
          label="Study & Roadmap"
          value={`${stats.roadmapDaysDone || 0}d`}
          subtext={`${stats.roadmapTasksDone || 0} tasks • ${stats.docsCount || 0} docs`}
          icon={BookOpen}
        />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-[#0E1015] p-2.5 rounded-lg border border-white/[0.08]">
        <div className="overflow-x-auto no-scrollbar">
          <SegmentedTabs tabs={tabs} activeTab={filterTab} onChange={setFilterTab} />
        </div>

        <div className="w-full sm:w-52 shrink-0">
          <Select
            value={pillarFilter}
            onChange={(e) => setPillarFilter(e.target.value)}
            options={pillars.map((p) => ({
              value: p,
              label: p === "all" ? "All Pillars (5)" : p
            }))}
          />
        </div>
      </div>

      {/* Trophy Cabinet Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {filteredTrophies.map((trophy) => {
          const st = TIER_STYLES[trophy.tier] || TIER_STYLES.bronze;
          const Icon = st.icon;
          const isUnlocked = Boolean(trophy.unlocked);

          return (
            <Card
              key={trophy.id}
              className={`p-4 flex flex-col justify-between gap-3 transition-all ${
                isUnlocked
                  ? st.cardBg
                  : "bg-[#0B0D12] border-white/[0.07] opacity-80"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    isUnlocked ? st.iconWrap : "bg-zinc-900 border-zinc-800 text-zinc-600"
                  }`}>
                    {isUnlocked ? <Icon size={20} /> : <Lock size={16} />}
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border ${
                      isUnlocked ? st.badgeClass : "bg-zinc-900 border-zinc-800 text-zinc-500"
                    }`}>
                      {st.label} • +{trophy.xp} XP
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">{trophy.pillar}</span>
                  </div>
                </div>

                <div>
                  <h4 className={`text-sm font-semibold ${isUnlocked ? "text-white" : "text-zinc-300"}`}>
                    {trophy.title}
                  </h4>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{trophy.condition}</p>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={isUnlocked ? "text-emerald-400 flex items-center gap-1" : "text-zinc-400"}>
                    {isUnlocked ? (
                      <>
                        <CheckCircle2 size={12} /> Unlocked
                      </>
                    ) : (
                      `Progress: ${Math.min(trophy.current, trophy.target)} / ${trophy.target}`
                    )}
                  </span>
                  <span className="text-zinc-500">
                    {isUnlocked && trophy.unlockedAt
                      ? new Date(trophy.unlockedAt).toLocaleDateString()
                      : `${trophy.progressPercent}%`}
                  </span>
                </div>
                <ProgressBar
                  value={trophy.progressPercent}
                  size="xs"
                  variant={isUnlocked ? "success" : st.barVariant}
                />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Edit Profile Modal */}
      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Developer Profile"
        icon={Edit3}
        description="Update your target role, links, and reader preferences."
      >
        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label="Target Role"
              placeholder="e.g. Full Stack MERN Developer"
              value={form.targetRole}
              onChange={(e) => setForm((p) => ({ ...p, targetRole: e.target.value }))}
            />
          </div>

          <Textarea
            label="Short Bio"
            rows={3}
            placeholder="Your focus stack, experience, and career goal..."
            value={form.bio}
            onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="GitHub URL"
              placeholder="https://github.com/..."
              value={form.githubUrl}
              onChange={(e) => setForm((p) => ({ ...p, githubUrl: e.target.value }))}
            />
            <Input
              label="LinkedIn URL"
              placeholder="https://linkedin.com/in/..."
              value={form.linkedinUrl}
              onChange={(e) => setForm((p) => ({ ...p, linkedinUrl: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Portfolio URL"
              placeholder="https://..."
              value={form.portfolioUrl}
              onChange={(e) => setForm((p) => ({ ...p, portfolioUrl: e.target.value }))}
            />
            <Select
              label="Reader Theme"
              value={form.theme}
              onChange={(e) => setForm((p) => ({ ...p, theme: e.target.value }))}
              options={[
                { value: "dark", label: "Dark Mode" },
                { value: "light", label: "Light Paper" },
                { value: "sepia", label: "Sepia Focus" }
              ]}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-white/[0.08]">
            <Button variant="outline" size="sm" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="indigo" size="sm" icon={Save} loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProfilePage;
