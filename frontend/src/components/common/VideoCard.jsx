import React from "react";
import { Play, Trash2, ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { Card, CardContent, CardFooter, Badge, Button, ProgressBar } from "../ui";

const formatShortDuration = (sec = 0) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
};

/**
 * VideoCard - Standardized YouTube Video Course Card with AI Notes Overlay & Progress
 */
export const VideoCard = ({
  document: doc,
  onOpen,
  onDelete,
  className = ""
}) => {
  const thumbnail =
    doc.youtubeThumbnail ||
    `https://img.youtube.com/vi/${doc.youtubeVideoId}/hqdefault.jpg`;
  const chapters = Array.isArray(doc.aiChapters) ? doc.aiChapters : [];
  const chapterCount = chapters.length;
  const completedChapters = chapters.filter((c) => c.completed).length;
  const completionPct = Math.round(doc.progress?.completionPercentage || 0);
  const lastSec = doc.progress?.videoLastPositionSeconds || 0;

  return (
    <Card
      interactive
      onClick={() => onOpen(doc._id)}
      className={`space-y-3 flex flex-col justify-between overflow-hidden ${className}`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-zinc-950 border-b border-zinc-800">
        <img
          src={thumbnail}
          alt={doc.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-80 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-zinc-900/90 text-zinc-100 border border-zinc-700/80 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
            <Play size={16} className="ml-0.5 fill-current" />
          </div>
        </div>

        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 flex-1">
            <Badge variant="neutral" size="sm">
              {doc.subjectId?.name || "General"}
            </Badge>
          </div>
          <Badge variant="danger" size="sm" className="shrink-0">
            YouTube
          </Badge>
        </div>

        {lastSec > 10 && (
          <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 border border-white/10 text-[10px] font-mono text-emerald-300 flex items-center gap-1">
            <Clock size={10} />
            Resume @ {formatShortDuration(lastSec)}
          </div>
        )}
      </div>

      <CardContent className="space-y-2 py-0">
        <h4
          className="text-xs sm:text-sm font-semibold text-zinc-100 line-clamp-2 leading-snug [overflow-wrap:anywhere] break-words"
          title={doc.title}
        >
          {doc.title}
        </h4>

        {doc.aiSummary ? (
          <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
            {doc.aiSummary}
          </p>
        ) : null}

        {(chapterCount > 0 || completionPct > 0) && (
          <div className="pt-1 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
              <span className="flex items-center gap-1">
                <CheckCircle2 size={10} className={completedChapters > 0 ? "text-emerald-400" : "text-zinc-600"} />
                {chapterCount > 0 ? `${completedChapters}/${chapterCount} chapters` : "Watch progress"}
              </span>
              <span className={completionPct >= 95 ? "text-emerald-400 font-semibold" : "text-zinc-300"}>
                {completionPct}%
              </span>
            </div>
            <ProgressBar
              value={completionPct}
              size="xs"
              variant={completionPct >= 95 ? "success" : "accent"}
            />
          </div>
        )}
      </CardContent>

      <CardFooter className="pt-2 text-xs flex items-center justify-between">
        <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1">
          {lastSec > 10 ? "Resume & Notes" : "Watch & Notes"} <ArrowRight size={12} />
        </span>

        {onDelete && (
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(doc._id);
            }}
            title="Delete Video"
            className="text-zinc-500 hover:text-rose-400 h-7 w-7 p-0"
          />
        )}
      </CardFooter>
    </Card>
  );
};

export default VideoCard;
