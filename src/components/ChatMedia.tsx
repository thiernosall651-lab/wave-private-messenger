import { useEffect, useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";

import { chatMediaUrl } from "@/lib/chat-media";

function useSignedUrl(path: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setUrl(null);
    setFailed(false);
    if (!path) return;
    void chatMediaUrl(path).then((u) => {
      if (!active) return;
      if (u) setUrl(u);
      else setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [path]);
  return { url, failed };
}

export function ImageMessage({ path, onOpen }: { path: string; onOpen: (url: string) => void }) {
  const { url, failed } = useSignedUrl(path);
  const [loaded, setLoaded] = useState(false);
  if (failed) return <p className="px-3 py-2 text-xs opacity-80">Photo unavailable</p>;
  return (
    <button onClick={() => url && onOpen(url)} className="block w-full max-w-[min(16rem,calc(100vw-6.5rem))] min-w-0 overflow-hidden rounded-xl" aria-label="View photo">
      {!loaded && <div className="h-48 w-full max-w-full animate-pulse bg-muted" />}
      {url && (
        <img
          src={url}
          alt="Shared photo"
          onLoad={() => setLoaded(true)}
          className={`block max-h-72 w-full max-w-full object-cover ${loaded ? "fade-img" : "hidden"}`}
        />
      )}
    </button>
  );
}

export function VideoMessage({ path }: { path: string }) {
  const { url, failed } = useSignedUrl(path);
  if (failed) return <p className="px-3 py-2 text-xs opacity-80">Video unavailable</p>;
  if (!url) return <div className="h-40 w-full max-w-[min(16rem,calc(100vw-6.5rem))] animate-pulse rounded-xl bg-muted" />;
  return <video src={url} controls playsInline preload="metadata" className="fade-img block max-h-72 w-full max-w-[min(16rem,calc(100vw-6.5rem))] rounded-xl bg-background" />;
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function AudioMessage({ path, own }: { path: string; own: boolean }) {
  const { url, failed } = useSignedUrl(path);
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  if (failed) return <p className="px-3 py-2 text-xs opacity-80">Voice message unavailable</p>;
  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) void a.play().catch(() => setPlaying(false));
    else a.pause();
  };
  return (
    <div className="flex w-full min-w-0 max-w-[min(16rem,calc(100vw-6.5rem))] items-center gap-2 px-2 py-2">
      <button
        onClick={toggle}
        disabled={!url}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${own ? "bg-primary-foreground/20" : "bg-primary text-primary-foreground"} disabled:opacity-50`}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>
      <div className="flex min-w-0 flex-1 items-end gap-[3px]" aria-hidden>
        {Array.from({ length: 14 }).map((_, i) => (
          <span
            key={i}
            className={`w-[3px] rounded-full ${own ? "bg-primary-foreground/70" : "bg-primary/70"} ${playing ? "eq-bar" : ""}`}
            style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${(i % 5) * 0.12}s` }}
          />
        ))}
      </div>
      <span className="text-[11px] tabular-nums opacity-80">{fmt(playing || time ? time : dur)}</span>
      {url && (
        <audio
          ref={ref}
          src={url}
          preload="metadata"
          onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDur(e.currentTarget.duration)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setTime(0);
          }}
        />
      )}
    </div>
  );
}

export function Lightbox({ url, onClose }: { url: string; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4" onClick={onClose} role="dialog" aria-label="Photo">
      <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-full bg-secondary p-2">
        <X className="h-5 w-5" />
      </button>
      <img src={url} alt="Shared photo" className="fade-img max-h-full max-w-full rounded-xl object-contain" />
    </div>
  );
}

export type ChatMediaGalleryItem = {
  id: string;
  user_id: string;
  created_at: string;
  kind: "image" | "video";
  media_path: string;
  view_once?: boolean | null;
  deleted_at?: string | null;
};

function GalleryTile({ item, onOpen }: { item: ChatMediaGalleryItem; onOpen: (item: ChatMediaGalleryItem, url: string) => void }) {
  const { url, failed } = useSignedUrl(item.media_path);
  return (
    <button
      type="button"
      disabled={!url}
      onClick={() => url && onOpen(item, url)}
      className="relative aspect-square min-w-0 overflow-hidden rounded-xl bg-secondary disabled:opacity-60"
      aria-label={item.kind === "image" ? "Open shared photo" : "Play shared video"}
    >
      {url ? item.kind === "image" ? (
        <img src={url} alt="Shared media" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <video src={url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full items-center justify-center text-xs text-muted-foreground">{failed ? "Unavailable" : "Loading…"}</span>
      )}
      {item.kind === "video" && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-white">
          <Play className="h-8 w-8 drop-shadow" />
        </span>
      )}
    </button>
  );
}

export function MediaGallery({
  items,
  loading,
  error,
  peerName,
  onClose,
}: {
  items: ChatMediaGalleryItem[];
  loading: boolean;
  error: string | null;
  peerName: string;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<{ item: ChatMediaGalleryItem; url: string } | null>(null);
  const photos = items.filter((item) => item.kind === "image").length;
  const videos = items.filter((item) => item.kind === "video").length;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label={peerName + " shared media"}>
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 py-3">
        <button type="button" onClick={onClose} aria-label="Back to conversation" className="rounded-full p-2 hover:bg-secondary">
          <X className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{peerName}</p>
          <p className="text-xs text-muted-foreground">Médias · {photos} photos · {videos} vidéos</p>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading && <p className="py-10 text-center text-sm text-muted-foreground">Chargement des médias…</p>}
        {!loading && error && <p role="alert" className="py-10 text-center text-sm text-destructive">{error}</p>}
        {!loading && !error && items.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Aucune photo ou vidéo partagée pour le moment.</p>}
        {!loading && !error && items.length > 0 && (
          <div className="grid grid-cols-3 gap-1.5">
            {items.map((item) => <GalleryTile key={item.id} item={item} onOpen={(media, url) => setSelected({ item: media, url })} />)}
          </div>
        )}
      </div>
      {selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/95 p-3" role="dialog" aria-modal="true" aria-label="Shared media preview" onClick={() => setSelected(null)}>
          <button type="button" onClick={() => setSelected(null)} aria-label="Close media" className="absolute right-4 top-4 z-10 rounded-full bg-white/15 p-2 text-white">
            <X className="h-5 w-5" />
          </button>
          {selected.item.kind === "image" ? (
            <img src={selected.url} alt="Shared photo" className="max-h-full max-w-full rounded-lg object-contain" onClick={(event) => event.stopPropagation()} />
          ) : (
            <video src={selected.url} controls autoPlay playsInline className="max-h-full max-w-full rounded-lg" onClick={(event) => event.stopPropagation()} />
          )}
        </div>
      )}
    </div>
  );
}
