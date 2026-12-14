"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  api,
  ApiError,
  errorMessage,
  type EntrantRow,
  type NominateResult,
} from "@/lib/client/api";
import { instagramUrl, useTournament } from "@/lib/client/hooks";
import { isNoIg, normalizeHandle } from "@/lib/handles";
import { VOTES_PER_VOTER } from "@/lib/config";
import Link from "next/link";
import { StoryButton } from "./share/StoryButton";
import { PlaceLogo } from "./PlaceLogo";
import { ErrorBlock, LoadingBlock } from "./Status";

const RESULT_TEXT: Record<NominateResult, { text: string; good: boolean }> = {
  created_pending: { text: "Added. It is on the list now.", good: true },
  upvoted: { text: "That place is already on the list. We added your upvote.", good: true },
  already_upvoted: { text: "You already upvoted that place.", good: true },
  no_votes_left: { text: "You are out of votes. You get " + VOTES_PER_VOTER + " during nominations.", good: false },
  rejected: { text: "That place cannot be added to this tournament.", good: false },
  closed: { text: "Nominations are closed.", good: false },
  invalid_handle: {
    text: "That does not look like an Instagram handle. Type @name or paste the profile link.",
    good: false,
  },
};

export function NominatePanel({
  slug,
  embedded = false,
  pinned,
}: {
  slug: string;
  embedded?: boolean;
  /** The place a shared link points at. It is listed first. */
  pinned?: string;
}) {
  const { data: tState } = useTournament(slug);
  const [entrants, setEntrants] = useState<EntrantRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [rowNotice, setRowNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<Set<string>>(new Set());

  const [handle, setHandle] = useState("");
  const [handle2, setHandle2] = useState("");
  // A place already on the list that looks like the one being added. Shown before adding a near duplicate.
  const [lookalike, setLookalike] = useState<EntrantRow | null>(null);
  const [confirmedNew, setConfirmedNew] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formResult, setFormResult] = useState<{ text: string; good: boolean } | null>(null);

  const closed = !!tState && tState.tournament.status !== "nominations";
  const category = tState?.tournament.category?.toLowerCase() ?? "pizza";

  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    api
      .getEntrants(slug)
      .then((r) => {
        if (cancelled) return;
        setEntrants(r.entrants);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(errorMessage(e));
      });
    return () => {
      cancelled = true;
    };
  }, [slug, tick]);

  // Numbered by position, 1 is the most upvoted, so the last number is the total.
  const rankOf = (row: EntrantRow) =>
    1 + ([...(entrants ?? [])].sort((x, y) => y.upvoteCount - x.upvoteCount).findIndex((e) => e.id === row.id));

  const filtered = useMemo(() => {
    if (!entrants) return [];
    const sorted = [...entrants].sort(
      (a, b) => Number(b.igHandle === pinned) - Number(a.igHandle === pinned) || b.upvoteCount - a.upvoteCount,
    );
    const q = query.trim().toLowerCase().replace(/^@/, "");
    if (!q) return sorted;
    return sorted.filter(
      (e) => e.displayName.toLowerCase().includes(q) || e.igHandle.toLowerCase().includes(q),
    );
  }, [entrants, query, pinned]);

  // The place named in the link, shown only after the list has loaded on the client.
  const hashFocus =
    entrants && typeof window !== "undefined"
      ? (/^#place-(.+)$/.exec(decodeURIComponent(window.location.hash))?.[1] ?? null)
      : null;
  const focus = pinned ?? hashFocus;
  useEffect(() => {
    if (hashFocus) document.getElementById(`place-${hashFocus}`)?.scrollIntoView({ block: "center" });
  }, [hashFocus]);

  const [shareRow, setShareRow] = useState<EntrantRow | null>(null);
  const votesLeft = Math.max(0, VOTES_PER_VOTER - (entrants?.filter((e) => e.upvotedByMe).length ?? 0));

  async function unvote(row: EntrantRow) {
    if (!row.upvotedByMe || pending.has(row.id) || closed) return;
    setRowNotice(null);
    setPending((p) => new Set(p).add(row.id));
    setShareRow((s) => (s?.id === row.id ? null : s));
    setEntrants((list) =>
      list?.map((e) => (e.id === row.id ? { ...e, upvotedByMe: false, upvoteCount: Math.max(0, e.upvoteCount - 1) } : e)) ??
      list,
    );
    try {
      const r = await api.removeUpvote(row.id);
      setEntrants((list) =>
        list?.map((e) => (e.id === row.id ? { ...e, upvotedByMe: false, upvoteCount: r.upvoteCount } : e)) ?? list,
      );
    } catch (e) {
      setEntrants((list) => list?.map((x) => (x.id === row.id ? row : x)) ?? list);
      setRowNotice(
        e instanceof ApiError && e.status === 409 ? "Nominations are closed." : "Could not take back your vote. Try again.",
      );
    } finally {
      setPending((p) => {
        const next = new Set(p);
        next.delete(row.id);
        return next;
      });
    }
  }

  async function upvote(row: EntrantRow) {
    if (row.upvotedByMe || pending.has(row.id) || closed) return;
    setRowNotice(null);
    setPending((p) => new Set(p).add(row.id));
    setEntrants((list) =>
      list?.map((e) => (e.id === row.id ? { ...e, upvotedByMe: true, upvoteCount: e.upvoteCount + 1 } : e)) ?? list,
    );
    try {
      const r = await api.upvote(row.id);
      setEntrants((list) =>
        list?.map((e) => (e.id === row.id ? { ...e, upvotedByMe: true, upvoteCount: r.upvoteCount } : e)) ?? list,
      );
      setShareRow(row);
    } catch (e) {
      setEntrants((list) => list?.map((x) => (x.id === row.id ? row : x)) ?? list);
      setRowNotice(
        e instanceof ApiError && e.status === 429
          ? "Too many upvotes from your connection. Try again a little later."
          : e instanceof ApiError && e.status === 409
            ? "Nominations are closed."
            : e instanceof ApiError && e.status === 422
              ? "You are out of votes. You get " + VOTES_PER_VOTER + " during nominations."
              : "Your upvote did not go through. Try again.",
      );
    } finally {
      setPending((p) => {
        const next = new Set(p);
        next.delete(row.id);
        return next;
      });
    }
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (submitting || !handle.trim() || !handle2.trim()) return;
    if (!/instagram\.com\//i.test(handle)) {
      setFormResult({ text: "Paste the full Instagram link, like instagram.com/placename. Open the place on Instagram, tap the three dots, then Copy profile URL.", good: false });
      return;
    }
    const a = normalizeHandle(handle);
    const b = normalizeHandle(handle2);
    if (!a) {
      setFormResult(RESULT_TEXT.invalid_handle);
      return;
    }
    if (a !== b) {
      setFormResult({ text: "The two handles don't match. Check the spelling and try again.", good: false });
      return;
    }
    const twin = confirmedNew === a ? null : findLookalike(a, entrants ?? []);
    if (twin) {
      setLookalike(twin);
      setFormResult(null);
      return;
    }
    setLookalike(null);
    setSubmitting(true);
    setFormResult(null);
    try {
      const r = await api.nominate(slug, a);
      const msg = RESULT_TEXT[r.result] ?? { text: "Done.", good: true };
      setFormResult(msg);
      if (r.result === "created_pending" || r.result === "upvoted" || r.result === "already_upvoted") {
        setHandle("");
        setHandle2("");
        setConfirmedNew(null);
      }
      if (r.result === "upvoted" || r.result === "created_pending") load();
    } catch (e) {
      setFormResult({
        text:
          e instanceof ApiError && e.status === 429
            ? "You have added a lot of places today. Try again tomorrow."
            : e instanceof ApiError && e.status === 409
              ? RESULT_TEXT.closed.text
              : errorMessage(e),
        good: false,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={embedded ? "w-full" : "mx-auto w-full max-w-2xl px-4 py-6"}>
      {embedded ? null : (
        <>
          <h1 className="display text-4xl">Nominate</h1>
          <p className="mt-3 text-lg text-muted">
            Greater Charlotte area {category} places only. No national chains.
          </p>
        </>
      )}
      {closed ? (
        <p role="status" className="mt-4 rounded-xl border-2 border-accent bg-panel px-4 py-3">
          Nominations are closed. You can still browse the list.
        </p>
      ) : null}

      <section aria-labelledby="list-h" className={embedded ? "" : "mt-8"}>
        <h2 id="list-h" className="display text-3xl">
          The list{entrants ? ` · ${entrants.length} places` : ""}
        </h2>
        <p className="mt-2 font-bold" aria-live="polite">
          You have {votesLeft} of {VOTES_PER_VOTER} votes left. Pick your favorites.
        </p>
        {closed ? null : (
          <a
            href="#add-place"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById("add-place")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="mt-2 inline-block font-bold text-accent underline underline-offset-4"
          >
            Don&apos;t see your spot? Add a place &darr;
          </a>
        )}
        {shareRow ? (
          <div className="panel mt-3 flex flex-col gap-2 p-4">
            <p className="font-bold">You upvoted {shareRow.displayName}. Tell your followers.</p>
            <StoryButton
              entrantId={shareRow.id}
              handle={shareRow.igHandle}
              url={`/p/${encodeURIComponent(shareRow.igHandle)}`}
              title={`Vote for ${shareRow.displayName}`}
              label="Share on your story"
            />
          </div>
        ) : null}
        <label htmlFor="search" className="sr-only">
          Search places
        </label>
        <input
          id="search"
          type="search"
          inputMode="search"
          autoComplete="off"
          autoCapitalize="none"
          placeholder="Search by name or @handle"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field mt-3"
        />
        <div aria-live="polite" className="mt-3">
          {rowNotice ? (
            <p role="alert" className="rounded-xl border-2 border-accent bg-panel px-4 py-3">
              {rowNotice}
            </p>
          ) : null}
        </div>
        <div className="mt-3">
          {error ? (
            <ErrorBlock message={error} onRetry={() => load()} />
          ) : !entrants ? (
            <LoadingBlock label="Loading the list" />
          ) : filtered.length === 0 ? (
            <p className="panel p-5 text-muted">
              {entrants.length === 0
                ? "No places yet. Be the first to add one below."
                : "No match. Add it below if it is missing."}
            </p>
          ) : (
            <ol className="flex flex-col gap-3">
              {filtered.map((row) => (
                <li
                  key={row.id}
                  id={`place-${row.igHandle}`}
                  style={{ border: "2px solid #f82d26" }}
                  className={`panel relative flex min-h-14 scroll-mt-24 flex-wrap items-center gap-3 border-2 border-accent p-2.5 ${focus === row.igHandle ? "outline outline-4 outline-offset-2 outline-accent" : ""}`}
                >
                  <span
                    aria-label={`Rank ${rankOf(row)}`}
                    className="absolute -left-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-black px-1 text-xs font-bold text-white"
                  >
                    {rankOf(row)}
                  </span>
                  <PlaceLogo handle={row.igHandle} name={row.displayName} size={44} />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/p/${encodeURIComponent(row.igHandle)}`}
                      aria-label={`${row.displayName}: open the place page`}
                      className="block truncate text-base font-bold hover:underline"
                    >
                      {row.displayName}
                    </Link>
                    {isNoIg(row.igHandle) ? null : (
                      <a
                        href={instagramUrl(row.igHandle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`@${row.igHandle} on Instagram (opens in a new tab)`}
                        className="block truncate text-sm text-muted underline decoration-line underline-offset-2 hover:text-chalk"
                      >
                        @{row.igHandle}
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void (row.upvotedByMe ? unvote(row) : upvote(row))}
                    disabled={closed || pending.has(row.id) || (!row.upvotedByMe && votesLeft === 0)}
                    style={row.upvotedByMe ? { background: "#16a34a", color: "#fff", borderColor: "#16a34a", opacity: 1 } : undefined}
                    aria-label={
                      row.upvotedByMe
                        ? `You upvoted ${row.displayName}. ${row.upvoteCount} upvotes. Tap to take it back`
                        : `Upvote ${row.displayName}. ${row.upvoteCount} upvotes so far`
                    }
                    className="btn btn-ghost min-w-20 flex-col gap-1"
                  >
                    <span className="flex items-center gap-1.5">
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 3l9 16H3z" />
                      </svg>
                      <span className="text-xl tabular-nums">{row.upvoteCount}</span>
                    </span>
                    <span className="text-xs tracking-widest">{row.upvotedByMe ? "\u2713 Voted" : "Upvote"}</span>
                  </button>
                  <div className="flex basis-full justify-center">
                    <StoryButton
                      compact
                      entrantId={row.id}
                      handle={row.igHandle}
                      url={`/p/${encodeURIComponent(row.igHandle)}`}
                      title={`Vote for ${row.displayName}`}
                      label="Share to story"
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <section id="add-place" aria-labelledby="add-h" className="panel mt-8 scroll-mt-24 p-4">
        <h2 id="add-h" className="display text-3xl">
          Add a place
        </h2>
        <div className="mt-2 text-muted">
          <p className="font-semibold text-chalk">Before you add a place:</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5">
            <li>
              <b>Search the list first.</b> Use the search box above. If it&apos;s already there, upvote it instead.
            </li>
            <li>
              <b>Instagram link required.</b> Open the place on Instagram, tap the three dots, then Copy profile URL.
            </li>
            <li>
              <b>Type their handle to confirm</b>, so we know it&apos;s right.
            </li>
            <li>
              <b>Greater Charlotte area {category} spots only.</b> No national chains.
            </li>
          </ol>
        </div>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
          <div>
            <label htmlFor="handle" className="mb-1 block font-semibold">
              Instagram profile link
            </label>
            <input
              id="handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="https://www.instagram.com/placename"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              inputMode="url"
              required
              className="field"
            />
          </div>
          <div>
            <label htmlFor="handle2" className="mb-1 block font-semibold">
              Type their Instagram handle to confirm
            </label>
            <input
              id="handle2"
              value={handle2}
              onChange={(e) => setHandle2(e.target.value)}
              onPaste={(e) => e.preventDefault()}
              placeholder="placename (the part after instagram.com/)"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              inputMode="url"
              required
              className="field"
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting || closed || !handle.trim() || !handle2.trim()}>
            {submitting ? "Adding..." : "Add this place"}
          </button>
          {lookalike ? (
            <div role="alert" className="rounded-xl border-2 border-accent bg-panel px-4 py-3">
              <p className="font-bold">
                Is this {lookalike.displayName} (@{lookalike.igHandle})? It&apos;s already on the list.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={lookalike.upvotedByMe || votesLeft === 0}
                  onClick={() => {
                    const row = lookalike;
                    setLookalike(null);
                    setHandle("");
                    setHandle2("");
                    void upvote(row);
                    setFormResult({ text: `You upvoted ${row.displayName}.`, good: true });
                  }}
                >
                  {lookalike.upvotedByMe ? "You already upvoted it" : `Yes, upvote ${lookalike.displayName}`}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setConfirmedNew(normalizeHandle(handle));
                    setLookalike(null);
                    setFormResult({ text: "Got it. Tap Add this place again to add it.", good: true });
                  }}
                >
                  No, it&apos;s a different place
                </button>
              </div>
            </div>
          ) : null}
          <div aria-live="polite">
            {formResult ? (
              <p
                role="status"
                className={`rounded-xl border-2 px-4 py-3 ${formResult.good ? "border-accent" : "border-line"} bg-ink`}
              >
                {formResult.text}
              </p>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  );
}

/** Words at the start or end of a handle that don't tell two places apart. */
const LEAD = /^(the|eat|its)/;
const TAIL = /(pizzeria|pizzas|pizza|pies|pie|clt|nc|charlotte|official|co|kitchen|grill|restaurant|bar|matthews|huntersville)$/;

function core(s: string): string {
  let c = s.toLowerCase().replace(/[^a-z0-9]/g, "").replace(LEAD, "");
  for (let i = 0; i < 4; i++) c = c.replace(TAIL, "");
  return c;
}

/** An entry already on the list that is probably the same place as `handle`, or null. */
function findLookalike(handle: string, entrants: EntrantRow[]): EntrantRow | null {
  const h = handle.toLowerCase();
  const hc = core(h);
  for (const e of entrants) {
    if (isNoIg(e.igHandle)) continue;
    const eh = e.igHandle.toLowerCase();
    if (eh === h) return null; // Exact match: the server already treats it as an upvote.
    const ec = core(eh);
    const nc = core(e.displayName);
    const close =
      (hc.length >= 3 && (hc === ec || hc === nc)) ||
      (Math.min(h.length, eh.length) >= 5 && (h.startsWith(eh) || eh.startsWith(h))) ||
      (hc.length >= 5 && ec.length >= 5 && (hc.includes(ec) || ec.includes(hc)));
    if (close) return e;
  }
  return null;
}
