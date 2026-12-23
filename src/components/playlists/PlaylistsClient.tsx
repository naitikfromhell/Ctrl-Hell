"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, ListMusic, Lock, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";

export interface PlaylistSummary {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  problemCount: number;
  ownerUsername: string;
  isOwner: boolean;
  updatedAt: string;
}

export function PlaylistsClient({
  initialPlaylists,
  isAuthenticated,
}: {
  initialPlaylists: PlaylistSummary[];
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [playlists, setPlaylists] = useState(initialPlaylists);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, isPublic }),
      });
      const payload = await res.json();
      if (!res.ok) {
        pushToast({
          variant: "error",
          title: "Could not create playlist",
          description: payload.error ?? "Check inputs.",
        });
        return;
      }
      pushToast({
        variant: "success",
        title: "Playlist created",
        description: `Created "${payload.playlist.title}".`,
      });
      setTitle("");
      setDescription("");
      router.push(`/playlists/${payload.playlist.id}`);
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/playlists/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
      pushToast({ variant: "success", title: "Playlist deleted" });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-line pb-5">
        <span className="font-mono text-xs uppercase tracking-widest text-orange">
          Curated Practice Sets
        </span>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">
          Problem Playlists
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Organize custom study lists, interview drills, or shareable problem collections.
        </p>
      </div>

      {isAuthenticated && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4 text-crimson" />
              Create New Playlist
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-3">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Blind 75 Graph Sprint"
                required
              />
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description (optional)"
              />
              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 font-mono text-xs text-ink-secondary">
                  <Switch
                    checked={isPublic}
                    onCheckedChange={setIsPublic}
                    aria-label="Public playlist"
                  />
                  Public
                </label>
                <Button type="submit" disabled={creating}>
                  {creating ? "Creating..." : "Create Playlist"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {playlists.length === 0 ? (
          <Card className="sm:col-span-2 lg:col-span-3">
            <CardContent className="p-8 text-center font-mono text-xs text-ink-muted">
              No playlists yet. Create one above or browse public lists.
            </CardContent>
          </Card>
        ) : (
          playlists.map((pl) => (
            <Card key={pl.id} className="flex flex-col justify-between">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="gap-1">
                    {pl.isPublic ? (
                      <>
                        <Globe className="h-3 w-3 text-orange" /> Public
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3 text-ink-muted" /> Private
                      </>
                    )}
                  </Badge>
                  <span className="font-mono text-xs text-ink-muted">
                    {pl.problemCount} problems
                  </span>
                </div>

                <Link
                  href={`/playlists/${pl.id}`}
                  className="block text-lg font-semibold text-ink hover:text-crimson transition-colors"
                >
                  <ListMusic className="mr-2 inline h-4 w-4 text-crimson" />
                  {pl.title}
                </Link>
                {pl.description && (
                  <p className="text-xs text-ink-secondary line-clamp-2">
                    {pl.description}
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-line pt-3 font-mono text-[11px] text-ink-muted">
                  <span>by @{pl.ownerUsername}</span>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/playlists/${pl.id}`}
                      className="text-orange hover:underline"
                    >
                      Open →
                    </Link>
                    {pl.isOwner && (
                      <button
                        type="button"
                        aria-label="Delete playlist"
                        onClick={() => handleDelete(pl.id)}
                        className="text-ink-muted hover:text-crimson cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
