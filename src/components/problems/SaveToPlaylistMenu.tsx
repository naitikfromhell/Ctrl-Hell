"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ListPlus, Plus } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

interface SimplePlaylist {
  id: string;
  title: string;
  isOwner: boolean;
  problemIds: string[];
}

export function SaveToPlaylistMenu({
  problemId,
  isAuthenticated,
}: {
  problemId: string;
  isAuthenticated: boolean;
}) {
  const { pushToast } = useToast();
  const [open, setOpen] = useState(false);
  const [playlists, setPlaylists] = useState<SimplePlaylist[]>([]);

  useEffect(() => {
    if (!open || !isAuthenticated) return;
    fetch("/api/playlists", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { playlists: [] }))
      .then((d) =>
        setPlaylists(
          (d.playlists ?? []).filter((pl: SimplePlaylist) => pl.isOwner),
        ),
      )
      .catch(() => {});
  }, [open, isAuthenticated]);

  async function addToPlaylist(playlistId: string, title: string) {
    const res = await fetch(`/api/playlists/${playlistId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addProblemId: problemId }),
    });
    if (res.ok) {
      pushToast({
        variant: "success",
        title: "Added to playlist",
        description: `Saved to "${title}".`,
      });
      setOpen(false);
    }
  }

  if (!isAuthenticated) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-8 items-center gap-1 rounded border border-line-strong bg-code px-2.5 font-mono text-xs text-ink-secondary hover:text-ink cursor-pointer"
      >
        <ListPlus className="h-3.5 w-3.5" />
        <span>Playlist</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-60 rounded-md border border-line-strong bg-surface p-2 shadow-xl z-40 space-y-1">
          <p className="px-2 py-1 font-mono text-[10px] uppercase text-ink-muted">
            Add to Your Playlist
          </p>
          {playlists.length === 0 ? (
            <p className="px-2 py-2 text-xs text-ink-muted">
              No personal playlists yet.
            </p>
          ) : (
            playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => void addToPlaylist(pl.id, pl.title)}
                className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-ink hover:bg-elevated cursor-pointer"
              >
                <span className="truncate">{pl.title}</span>
                {pl.problemIds.includes(problemId) && (
                  <span className="font-mono text-[10px] text-emerald-400">
                    Saved
                  </span>
                )}
              </button>
            ))
          )}
          <div className="border-t border-line pt-1">
            <Link
              href="/playlists"
              className="flex items-center gap-1 rounded px-2 py-1.5 font-mono text-[11px] text-orange hover:bg-elevated"
            >
              <Plus className="h-3 w-3" /> Manage Playlists
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
