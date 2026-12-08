import React, { useEffect, useImperativeHandle, useRef, useState } from "react";

let ytApiPromise = null;

const loadYouTubeIframeApi = () => {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    const prevCallback = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === "function") prevCallback();
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("YT API failed"));
      }
    };

    if (!existingScript) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = () => reject(new Error("Could not load YouTube IFrame API"));
      document.head.appendChild(tag);
    }

    setTimeout(() => {
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        reject(new Error("YouTube IFrame API timeout"));
      }
    }, 6000);
  });

  return ytApiPromise;
};

export const formatSeconds = (totalSeconds = 0) => {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(remSec).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(remSec).padStart(2, "0")}`;
};

export const YouTubeStudyPlayer = React.forwardRef(
  ({ videoId, title = "YouTube Study Video", initialSeconds = 0, onProgressSave, onTimeUpdate }, ref) => {
    const mountRef = useRef(null);
    const ytPlayerRef = useRef(null);
    const [apiReady, setApiReady] = useState(false);
    const [useFallbackIframe, setUseFallbackIframe] = useState(false);
    const [fallbackStart, setFallbackStart] = useState(Math.max(0, Math.floor(initialSeconds || 0)));
    const [fallbackAutoPlay, setFallbackAutoPlay] = useState(false);
    const lastSavedRef = useRef(0);

    useImperativeHandle(ref, () => ({
      seekTo: (seconds = 0, autoPlay = true) => {
        const cleanSec = Math.max(0, Math.floor(Number(seconds) || 0));
        if (ytPlayerRef.current && typeof ytPlayerRef.current.seekTo === "function") {
          try {
            ytPlayerRef.current.seekTo(cleanSec, true);
            if (autoPlay && typeof ytPlayerRef.current.playVideo === "function") {
              ytPlayerRef.current.playVideo();
            }
            onTimeUpdate?.(cleanSec);
            return;
          } catch {
            // Fall through to fallback
          }
        }
        setFallbackStart(cleanSec);
        setFallbackAutoPlay(autoPlay);
      },
      getCurrentTime: () => {
        if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === "function") {
          try {
            return Math.floor(ytPlayerRef.current.getCurrentTime() || 0);
          } catch {
            return fallbackStart;
          }
        }
        return fallbackStart;
      },
      getDuration: () => {
        if (ytPlayerRef.current && typeof ytPlayerRef.current.getDuration === "function") {
          try {
            return Math.floor(ytPlayerRef.current.getDuration() || 0);
          } catch {
            return 0;
          }
        }
        return 0;
      }
    }));

    useEffect(() => {
      if (!videoId) return;
      let cancelled = false;
      let intervalId = null;

      loadYouTubeIframeApi()
        .then((YT) => {
          if (cancelled || !mountRef.current) return;
          if (ytPlayerRef.current && typeof ytPlayerRef.current.destroy === "function") {
            ytPlayerRef.current.destroy();
          }

          ytPlayerRef.current = new YT.Player(mountRef.current, {
            videoId,
            width: "100%",
            height: "100%",
            playerVars: {
              rel: 0,
              modestbranding: 1,
              start: Math.max(0, Math.floor(initialSeconds || 0))
            },
            events: {
              onReady: () => {
                if (cancelled) return;
                setApiReady(true);
                intervalId = setInterval(() => {
                  try {
                    const player = ytPlayerRef.current;
                    if (!player || typeof player.getCurrentTime !== "function") return;
                    const sec = Math.floor(player.getCurrentTime() || 0);
                    const dur = Math.floor(player.getDuration?.() || 0);
                    onTimeUpdate?.(sec);

                    const state = player.getPlayerState?.();
                    if (state === YT.PlayerState.PLAYING && Math.abs(sec - lastSavedRef.current) >= 10) {
                      lastSavedRef.current = sec;
                      onProgressSave?.(sec, dur);
                    }
                  } catch {
                    // ignore transient errors
                  }
                }, 1500);
              },
              onStateChange: (event) => {
                if (cancelled) return;
                if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED) {
                  try {
                    const sec = Math.floor(event.target.getCurrentTime?.() || 0);
                    const dur = Math.floor(event.target.getDuration?.() || 0);
                    lastSavedRef.current = sec;
                    onTimeUpdate?.(sec);
                    onProgressSave?.(sec, dur);
                  } catch {
                    // ignore
                  }
                }
              },
              onError: () => {
                if (!cancelled) setUseFallbackIframe(true);
              }
            }
          });
        })
        .catch(() => {
          if (!cancelled) setUseFallbackIframe(true);
        });

      return () => {
        cancelled = true;
        if (intervalId) clearInterval(intervalId);
        if (ytPlayerRef.current && typeof ytPlayerRef.current.destroy === "function") {
          try {
            ytPlayerRef.current.destroy();
          } catch {
            // ignore
          }
          ytPlayerRef.current = null;
        }
      };
    }, [videoId]);

    if (!videoId) {
      return (
        <div className="w-full h-full flex items-center justify-center text-xs text-zinc-400 p-4 text-center">
          Video embed URL unavailable. Use the YouTube link above.
        </div>
      );
    }

    if (useFallbackIframe) {
      const embedUrl = `https://www.youtube.com/embed/${videoId}?rel=0&start=${fallbackStart}${
        fallbackAutoPlay ? "&autoplay=1" : ""
      }`;
      return (
        <iframe
          key={`${videoId}-${fallbackStart}-${fallbackAutoPlay}`}
          src={embedUrl}
          title={title}
          className="w-full h-full border-none"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      );
    }

    return (
      <div className="relative w-full h-full bg-black">
        <div ref={mountRef} className="w-full h-full" />
        {!apiReady && (
          <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-zinc-500 pointer-events-none">
            Loading interactive YouTube player...
          </div>
        )}
      </div>
    );
  }
);

YouTubeStudyPlayer.displayName = "YouTubeStudyPlayer";
