import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCollection } from "../context/CollectionContext";
import { supabase } from "../lib/supabaseClient";
import type { MangaEntry } from "../lib/types";

export function MangaDetailPage() {
  const { id } = useParams();
  const { entries, updateOwned, updateStatus, removeEntry } = useCollection();
  const entry = entries.find((item) => String(item.id) === id);
  const [ownedSet, setOwnedSet] = useState<Set<number>>(new Set());
  const [savedOwnedSet, setSavedOwnedSet] = useState<Set<number>>(new Set());
  const [volumeLoading, setVolumeLoading] = useState(false);
  const [volumeError, setVolumeError] = useState<string | null>(null);
  const amazonDomain = import.meta.env.VITE_AMAZON_DOMAIN;

  const progress = useMemo(() => {
    if (!entry) return 0;
    if (!entry.totalVolumes) return 0;
    return Math.min((entry.ownedVolumes / entry.totalVolumes) * 100, 100);
  }, [entry]);

  const volumeMax = useMemo(() => {
    if (!entry) return 0;
    return Math.max(entry.totalVolumes ?? 0, entry.ownedVolumes ?? 0);
  }, [entry?.totalVolumes, entry?.ownedVolumes]);

  const hasOwnedChanges =
    ownedSet.size !== savedOwnedSet.size ||
    [...ownedSet].some((volume) => !savedOwnedSet.has(volume));

  useEffect(() => {
    if (!entry) return;
    let alive = true;
    setVolumeLoading(true);
    setVolumeError(null);

    supabase
      .from("user_manga_volumes")
      .select("volume")
      .eq("user_manga_id", entry.id)
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) {
          setVolumeError(error.message);
          setOwnedSet(new Set());
          setSavedOwnedSet(new Set());
        } else {
          const storedVolumes = (data ?? []).map((row) => row.volume);
          const initialVolumes = storedVolumes.length
            ? storedVolumes
            : Array.from({ length: entry.ownedVolumes }, (_, index) => index + 1);
          const initialSet = new Set(initialVolumes);
          setOwnedSet(initialSet);
          setSavedOwnedSet(initialSet);
        }
      })
      .then(() => {
        if (!alive) return;
        setVolumeLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [entry?.id]);

  const resolvedAmazonDomain = useMemo(() => {
    if (amazonDomain) return amazonDomain.replace(/^https?:\/\//, "");
    if (typeof navigator === "undefined") return "amazon.de";
    const locale = navigator.language?.toLowerCase() ?? "";
    if (locale.startsWith("nl")) return "amazon.nl";
    if (locale.startsWith("de")) return "amazon.de";
    if (locale.startsWith("en-gb")) return "amazon.co.uk";
    if (locale.startsWith("en-us")) return "amazon.com";
    if (locale.startsWith("fr")) return "amazon.fr";
    if (locale.startsWith("it")) return "amazon.it";
    if (locale.startsWith("es")) return "amazon.es";
    return "amazon.de";
  }, [amazonDomain]);

  if (!entry) {
    return (
      <div className="glass-card rounded-3xl p-8 text-center">
        <p className="text-sm text-ink/60">Manga not found.</p>
        <Link to="/collection" className="btn-ghost mt-4">
          Back to collection
        </Link>
      </div>
    );
  }

  const amazonUrl = `https://${resolvedAmazonDomain}/s?k=${encodeURIComponent(
    `${entry.title} manga`
  )}`;

  const toggleVolume = (volume: number) => {
    const next = new Set(ownedSet);
    if (next.has(volume)) next.delete(volume);
    else next.add(volume);
    setOwnedSet(next);
  };

  const markAllOwned = () => {
    if (!entry || volumeMax === 0) return;
    const volumes = Array.from({ length: volumeMax }, (_, idx) => idx + 1);
    setOwnedSet(new Set(volumes));
  };

  const clearOwned = () => {
    setOwnedSet(new Set());
  };

  const saveOwnedVolumes = async () => {
    if (!entry) return;
    setVolumeLoading(true);
    setVolumeError(null);

    const toAdd = [...ownedSet].filter((volume) => !savedOwnedSet.has(volume));
    const toRemove = [...savedOwnedSet].filter((volume) => !ownedSet.has(volume));

    if (toAdd.length) {
      const { error } = await supabase.from("user_manga_volumes").upsert(
        toAdd.map((volume) => ({ user_manga_id: entry.id, volume })),
        { onConflict: "user_manga_id,volume" }
      );
      if (error) {
        setVolumeError(error.message);
        setVolumeLoading(false);
        return;
      }
    }

    if (toRemove.length) {
      const { error } = await supabase
        .from("user_manga_volumes")
        .delete()
        .eq("user_manga_id", entry.id)
        .in("volume", toRemove);
      if (error) {
        setVolumeError(error.message);
        setVolumeLoading(false);
        return;
      }
    }

    const saved = await updateOwned(entry.id, ownedSet.size);
    if (saved) {
      setSavedOwnedSet(new Set(ownedSet));
    } else {
      setVolumeError("Could not save your volume count. Please try again.");
    }
    setVolumeLoading(false);
  };

  return (
    <div className="space-y-8">
      <Link to="/collection" className="text-sm text-ink/60 hover:text-ink">
        ← Back to collection
      </Link>

      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="glass-card hover-lift reveal rounded-[32px] p-6 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center">
            <img
              src={entry.image ?? "/placeholder-cover.svg"}
              alt={entry.title}
              className="h-48 w-32 rounded-2xl object-cover shadow-[0_20px_40px_-25px_rgba(25,23,29,0.6)]"
            />
            <div className="flex-1 space-y-4">
              <div>
                <p className="label">Series</p>
                <h2 className="font-display text-3xl">{entry.title}</h2>
                <p className="text-sm text-ink/60">
                  {entry.totalVolumes ? `${entry.totalVolumes} volumes total` : "Volumes unknown"}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {entry.url && (
                  <a className="btn-ghost" href={entry.url} target="_blank" rel="noreferrer">
                    AniList page
                  </a>
                )}
                <a className="btn-primary" href={amazonUrl} target="_blank" rel="noreferrer">
                  Buy remaining
                </a>
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-[1fr_1fr]">
            <div className="neo-panel rounded-3xl p-5">
              <p className="label">Progress</p>
              <div className="mt-4 flex items-center gap-6">
                <div className="relative h-24 w-24">
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: `conic-gradient(rgb(var(--accent)) ${progress}%, rgb(var(--haze)) ${progress}% 100%)`,
                    }}
                  />
                  <div className="absolute inset-3 rounded-full bg-mist/80" />
                  <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold">
                    {entry.totalVolumes ? `${Math.round(progress)}%` : "--"}
                  </div>
                </div>
                <div>
                  <p className="text-sm text-ink/60">Owned</p>
                  <p className="text-2xl font-semibold text-ink">
                    {entry.ownedVolumes}/{entry.totalVolumes ?? "?"}
                  </p>
                </div>
              </div>
            </div>

            <div className="neo-panel rounded-3xl p-5">
              <p className="label">Update</p>
              <div className="mt-4 grid gap-3">
                <button
                  className="btn-primary"
                  onClick={saveOwnedVolumes}
                  disabled={volumeLoading || !hasOwnedChanges}
                >
                  {volumeLoading ? "Saving..." : "Save owned volumes"}
                </button>
                <select
                  className="neo-select rounded-2xl px-3 py-3 text-sm"
                  value={entry.status}
                  onChange={(event) =>
                    updateStatus(entry.id, event.target.value as MangaEntry["status"])
                  }
                >
                  <option value="reading">Reading</option>
                  <option value="completed">Completed</option>
                  <option value="paused">Paused</option>
                  <option value="planned">Planned</option>
                </select>
                <button
                  className="btn-ghost"
                  onClick={() => removeEntry(entry.id)}
                >
                  Remove from collection
                </button>
              </div>
            </div>

          </div>
        </div>

        <div className="glass-card hover-lift reveal reveal-delay-1 rounded-[32px] p-6 md:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="label">Volume checklist</p>
              <h3 className="font-display text-2xl">Mark owned volumes</h3>
              <p className="text-sm text-ink/60">
                Select your books, then save them in the Update panel.
              </p>
            </div>
            <div className="flex items-center gap-3 text-sm text-ink/60">
              <span>
                Owned: {ownedSet.size}/{volumeMax || "?"}
              </span>
              <button className="btn-ghost" onClick={clearOwned} disabled={volumeLoading}>
                Clear
              </button>
              <button className="btn-ghost" onClick={markAllOwned} disabled={volumeLoading}>
                Mark all
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {volumeError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {volumeError}
              </div>
            )}
            {volumeLoading && (
              <div className="text-sm text-ink/60">Loading saved volumes...</div>
            )}
            {!volumeLoading && volumeMax === 0 && (
              <div className="neo-panel rounded-2xl p-4 text-sm text-ink/70">
                Total volumes are not available for this manga yet.
              </div>
            )}
            {!volumeLoading && volumeMax > 0 && (
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: volumeMax }, (_, idx) => idx + 1).map((volume) => {
                  const owned = ownedSet.has(volume);
                  return (
                    <button
                      key={volume}
                      onClick={() => toggleVolume(volume)}
                      className={`min-w-[44px] rounded-full border px-3 py-2 text-sm font-semibold transition ${
                        owned
                          ? "border-accent bg-accent text-white shadow-[0_10px_20px_-16px_rgba(255,61,139,0.8)]"
                          : "neo-select text-ink/80 hover:border-accent/60"
                      }`}
                    >
                      {volume}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
