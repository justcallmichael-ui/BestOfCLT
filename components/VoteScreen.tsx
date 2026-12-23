"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, errorMessage, type NextMatchup } from "@/lib/client/api";
import { useTournament } from "@/lib/client/hooks";
import { brand } from "@/lib/config";
import { formatWhen } from "@/lib/client/time";
import { Countdown } from "./Countdown";
import { PlaceLogo } from "./PlaceLogo";
import { HumanCheck } from "./HumanCheck";
import { ErrorBlock, LoadingBlock } from "./Status";
import { ShareBar } from "./share/ShareBar";
import { seedLine } from "@/lib/seed";

type Choice = "a" | "b";
type Phase = "loading" | "voting" | "sent" | "empty" | "error";
type Matchup = NonNullable<NextMatchup["matchup"]>;
type Entrant = Matchup["a"];

const THRESHOLD = 55;
const MAX_DRAG = 170;
const SPLIT_MS = 450;
const PAUSE_MS = 350;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function pct(n: number, total: number): number {
  return total > 0 ? Math.round((n / total) * 100) : 0;
}

export function VoteScreen({ slug, embedded = false }: { slug: string; embedded?: boolean }) {
  const Shell = embedded ? EmbeddedShell : PageShell;
  const { data: tState } = useTournament(slug);
  const base = `/t/${encodeURIComponent(slug)}`;

  const [matchup, setMatchup] = useState<Matchup | null>(null);
  const [lastMatchupId, setLastMatchupId] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [nextOpensAt, setNextOpensAt] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [picked, setPicked] = useState<Choice | null>(null);
  const [split, setSplit] = useState<{ a: number; b: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [firstTry, setFirstTry] = useState(0);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);

  // null while asking the server whether this browser already passed the human check.
  const [human, setHuman] = useState<boolean | null>(null);
  // True when the address is masked (iCloud Private Relay and the like): votes are refused.
  const [masked, setMasked] = useState(false);
  const passHuman = useCallback(() => {
    setHuman(true);
    setNotice(null);
  }, []);
  useEffect(() => {
    fetch("/api/human", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ passed?: boolean; masked?: boolean }>)
      .then((r) => {
        setMasked(Boolean(r.masked));
        setHuman(Boolean(r.passed));
      })
      .catch(() => setHuman(false));
  }, []);

  const alive = useRef(true);
  const gesture = useRef<{ x: number; y: number; id: number; captured: boolean } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const applyNext = useCallback((r: NextMatchup) => {
    setMatchup(r.matchup);
    if (r.matchup) setLastMatchupId(r.matchup.id);
    setRemaining(r.remaining);
    setNextOpensAt(r.nextOpensAt ?? null);
    setPicked(null);
    setSplit(null);
    setDrag(0);
    setLoadError(null);
    setPhase(r.matchup ? "voting" : "empty");
  }, []);

  // Fallback only: after a 409 or 429 the vote response carries no `next`.
  const loadNext = useCallback(async () => {
    try {
      const r = await api.nextMatchup(slug);
      if (!alive.current) return;
      applyNext(r);
    } catch (e) {
      if (!alive.current) return;
      setLoadError(errorMessage(e));
      setPhase("error");
    }
  }, [slug, applyNext]);

  useEffect(() => {
    let cancelled = false;
    // A link from a place page carries ?m=<matchup id> so that matchup comes up first.
    const first = new URLSearchParams(window.location.search).get("m") ?? undefined;
    api
      .nextMatchup(slug, [], first)
      .then((r) => {
        if (cancelled) return;
        setMatchup(r.matchup);
        setRemaining(r.remaining);
        setNextOpensAt(r.nextOpensAt ?? null);
        setPhase(r.matchup ? "voting" : "empty");
      })
      .catch((e) => {
        if (cancelled) return;
        setLoadError(errorMessage(e));
        setPhase("error");
      });
    return () => {
      cancelled = true;
    };
  }, [slug, firstTry]);

  // The next card is fetched while the current one is on screen, so a swipe never waits on the server.
  const seen = useRef<string[]>([]);
  const prefetched = useRef<{ forId: string; promise: Promise<NextMatchup> } | null>(null);

  const startPrefetch = useCallback(
    (currentId: string) => {
      if (prefetched.current?.forId === currentId) return prefetched.current.promise;
      if (!seen.current.includes(currentId)) seen.current.push(currentId);
      const promise = api.nextMatchup(slug, seen.current.slice(-60));
      promise.catch(() => {});
      prefetched.current = { forId: currentId, promise };
      return promise;
    },
    [slug],
  );

  useEffect(() => {
    if (phase === "voting" && matchup) startPrefetch(matchup.id);
  }, [phase, matchup, startPrefetch]);

  const castVote = useCallback(
    async (choice: Choice) => {
      if (phase !== "voting" || !matchup || !human || masked) return;
      const id = matchup.id;
      setPicked(choice);
      setPhase("sent");
      setNotice(null);
      setDrag(0);
      setDragging(false);
      const nextPromise = startPrefetch(id);
      const votePromise = api.vote(id, choice, true);
      // The pass ran out: stay on this card, show the check again.
      const isMasked = (e: unknown) => e instanceof ApiError && e.message === "masked";
      const needsCheck = (e: unknown) => e instanceof ApiError && e.status === 403;
      const failed = (e: unknown) => e instanceof ApiError && (e.status === 409 || e.status === 429);
      try {
        // Show the result only if it arrives within the short pause; the next card never waits for it.
        const r = await Promise.race([votePromise, sleep(PAUSE_MS).then(() => null)]);
        if (!alive.current) return;
        if (r) setSplit({ a: r.votesA, b: r.votesB });
        await sleep(r ? SPLIT_MS : 0);
      } catch (e) {
        if (!alive.current) return;
        if (isMasked(e)) {
          prefetched.current = null;
          setMasked(true);
          setPicked(null);
          setPhase("voting");
          return;
        }
        if (needsCheck(e)) {
          prefetched.current = null;
          setHuman(false);
          setPicked(null);
          setPhase("voting");
          return;
        }
        if (failed(e)) {
          setNotice(
            (e as ApiError).status === 409
              ? "That game just closed. Loading what is next."
              : "This phone or connection already voted in this matchup. Loading what is next.",
          );
          await sleep(1200);
        } else {
          prefetched.current = null;
          setNotice("Your vote did not go through. Check your connection and try again.");
          setPicked(null);
          setPhase("voting");
          return;
        }
      }
      if (!alive.current) return;
      // A vote that is still in flight can fail after the next card is up.
      void votePromise.catch((e) => {
        if (!alive.current || (e instanceof ApiError && e.status === 409)) return;
        if (isMasked(e)) {
          setMasked(true);
          return;
        }
        if (needsCheck(e)) {
          setHuman(false);
          setNotice("Your last vote did not count. Finish the human check below.");
          return;
        }
        setNotice(
          failed(e)
            ? "This phone or connection already voted in this matchup."
            : "Your last vote did not go through. Check your connection.",
        );
      });
      try {
        const n = await nextPromise;
        if (!alive.current) return;
        setNotice((cur) => (cur && cur.startsWith("Your last") ? cur : null));
        applyNext(n);
      } catch {
        await loadNext();
      }
    },
    [phase, matchup, human, masked, loadNext, applyNext, startPrefetch],
  );

  useEffect(() => {
    if (phase !== "voting") return;
    const onKey = (e: KeyboardEvent) => {
      const top = topSideOf(matchup);
      const bottom: Choice = top === "a" ? "b" : "a";
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") void castVote(top);
      else if (e.key === "ArrowRight" || e.key === "ArrowDown") void castVote(bottom);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, castVote, matchup]);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (phase !== "voting" || !human || masked) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    suppressClick.current = false;
    gesture.current = { x: e.clientX, y: e.clientY, id: e.pointerId, captured: false };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.captured) {
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 0.8) {
        g.captured = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        setDragging(true);
      } else {
        if (Math.abs(dy) > 32) gesture.current = null;
        return;
      }
    }
    setDrag(Math.max(-MAX_DRAG, Math.min(MAX_DRAG, dx)));
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    gesture.current = null;
    if (!g || !g.captured || e.pointerId !== g.id) return;
    suppressClick.current = true;
    setDragging(false);
    const dx = e.clientX - g.x;
    const top = topSideOf(matchup);
    if (dx <= -THRESHOLD) void castVote(top);
    else if (dx >= THRESHOLD) void castVote(top === "a" ? "b" : "a");
    else setDrag(0);
  }

  function onPointerCancel() {
    gesture.current = null;
    setDragging(false);
    setDrag(0);
  }

  function onClickCapture(e: React.MouseEvent<HTMLDivElement>) {
    if (suppressClick.current) {
      suppressClick.current = false;
      e.stopPropagation();
      e.preventDefault();
    }
  }

  if (phase === "loading") {
    return (
      <Shell>
        <LoadingBlock label="Loading matchup" />
      </Shell>
    );
  }

  if (phase === "error") {
    return (
      <Shell>
        <ErrorBlock
          message={loadError ?? "Could not load the next matchup."}
          onRetry={() => {
            setPhase("loading");
            setFirstTry((n) => n + 1);
          }}
        />
      </Shell>
    );
  }

  if (phase === "empty" || !matchup) {
    const status = tState?.tournament.status;
    return (
      <Shell>
        <div className="flex flex-col gap-5">
          {status !== "nominations" && status !== "complete" ? (
            <section className="panel flex flex-col gap-3 p-5">
              <h1 className="display text-4xl">Thanks for voting!</h1>
              <p className="text-lg text-muted">Want to share this? The more people vote, the better the bracket gets.</p>
              <ShareBar
                imageUrl="/api/og/brand"
                url="/"
                title="CLT Best Of"
                text="Help Charlotte decide the best pizza place. Vote in the CLT Best Of pizza bracket."
                heading="Share your picks"
                bare
              />
            </section>
          ) : null}
          {status === "nominations" ? (
            <section className="panel flex flex-col gap-4 p-5">
              <h1 className="display text-4xl">Voting has not started</h1>
              <p className="text-lg text-muted">Head to nominations while you wait.</p>
              <Link href={`${base}/nominate`} className="btn btn-primary">
                Nominate and upvote
              </Link>
            </section>
          ) : status === "complete" ? (
            <section className="panel flex flex-col gap-4 p-5">
              <h1 className="display text-4xl">Voting is over</h1>
              <p className="text-lg text-muted">See who took the title.</p>
              <Link href={`${base}/bracket`} className="btn btn-primary">
                See the bracket
              </Link>
            </section>
          ) : (
            <section className="panel flex flex-col gap-5 p-5">
              <h2 className="display text-3xl">You&apos;re all caught up</h2>
              {nextOpensAt ? (
                <>
                  <p className="text-lg text-muted">
                    You voted on every open matchup. Next games open {formatWhen(nextOpensAt)}.
                  </p>
                  <Countdown to={nextOpensAt} label="Next games open in" doneText="Next games are opening" />
                </>
              ) : (
                <p className="text-lg text-muted">
                  You voted on every open matchup. No more games are scheduled right now.
                </p>
              )}
              <Link href={`${base}/bracket`} className="btn btn-primary">
                See the bracket
              </Link>
            </section>
          )}
        </div>
      </Shell>
    );
  }

  const total = split ? split.a + split.b : 0;
  const progress = Math.min(1, Math.abs(drag) / THRESHOLD);
  const topSide = topSideOf(matchup);
  const bottomSide: Choice = topSide === "a" ? "b" : "a";
  const leaning: Choice | null = drag < -4 ? topSide : drag > 4 ? bottomSide : null;
  const state0: "idle" | "lean" | "picked" = picked ? "picked" : leaning ? "lean" : "idle";

  return (
    <Shell>
      <div className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-3">
          <h1 className="display text-3xl">{matchup.roundName}</h1>
          <p className="text-sm font-semibold uppercase tracking-widest text-muted">
            {remaining > 0 ? `${remaining} left` : "Last one"}
          </p>
        </div>

        <div
          className="relative"
          style={{ touchAction: "pan-y" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onClickCapture={onClickCapture}
        >
          <div
            className="swipe-card"
            data-dragging={dragging}
            style={{ transform: cardTransform(state0, drag, progress) }}
          >
            {([topSide, bottomSide] as Choice[]).map((side, i) => (
              <VoteCard
                key={side}
                hint={i === 0 ? "left" : "right"}
                side={side}
                entrant={matchup[side]}
                state={cardState(side, picked, leaning)}
                progress={leaning === side ? progress : 0}
                disabled={phase !== "voting" || !human || masked}
                pct={split ? pct(split[side], total) : null}
                votes={split ? split[side] : side === "a" ? matchup.votesA : matchup.votesB}
                waiting={phase === "sent" && !split}
                onPick={() => void castVote(side)}
              />
            ))}
            <span
              aria-hidden="true"
              className="display pointer-events-none absolute left-1/2 top-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink bg-accent text-xl text-accent-ink"
            >
              VS
            </span>
          </div>
        </div>

        {masked ? (
          <p role="alert" className="rounded-xl border-2 border-accent bg-panel px-4 py-3 text-base">
            <strong>Your vote will not count on this connection</strong> because it hides your location. Turn off your VPN
            and refresh this page. On an iPhone in Safari, you can also open cltbestof.com in Chrome or in Instagram, or go
            to Settings, Apps, Safari, Hide IP Address and turn it off.
          </p>
        ) : null}
        {human === false && !masked ? <HumanCheck onPass={passHuman} /> : null}

        <div aria-live="polite" className="min-h-12">
          {notice ? (
            <p role="alert" className="rounded-xl border-2 border-accent bg-panel px-4 py-3 text-base">
              {notice}
            </p>
          ) : phase === "sent" ? (
            <p className="py-3 text-center text-base text-muted">
              {split ? "Vote counted. Here is how the city split." : "Vote sent."}
            </p>
          ) : (
            <p className="flex items-center justify-center gap-3 py-3 text-base text-muted">
              {human ? (
                <>
                  <Arrow dir="left" /> Swipe the card to vote <Arrow dir="right" />
                </>
              ) : (
                "Quick check that you are a person, then swipe to vote."
              )}
            </p>
          )}
        </div>

        <Countdown to={matchup.closesAt} label="This round closes in" doneText="This round is closing" />

        {picked ? (
          <ShareBar
            imageUrl={`/api/og/entrant?id=${encodeURIComponent((picked === "a" ? matchup.a : matchup.b).id)}`}
            url={`${base}/vote`}
            title="CLT Best Of"
            text={`I'm voting for ${(picked === "a" ? matchup.a : matchup.b).displayName} in the CLT Best Of pizza bracket. Vote for your favorite too.`}
            heading="Promote your pick"
            storyLabel="Put my pick on my story"
          />
        ) : (
          <ShareBar
            matchupId={matchup.id}
            url={`${base}/vote`}
            title="CLT Best Of"
            text={`${matchup.a.displayName} or ${matchup.b.displayName}? Vote in the CLT Best Of pizza bracket.`}
          />
        )}

        <p className="text-center text-sm text-muted">
          <a
            href={brand.igUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Results post on @{brand.igHandle}
          </a>
        </p>
      </div>
    </Shell>
  );
}

function cardState(side: Choice, picked: Choice | null, leaning: Choice | null): "idle" | "lean" | "picked" | "lost" | "dim" {
  if (picked) return picked === side ? "picked" : "lost";
  if (leaning) return leaning === side ? "lean" : "dim";
  return "idle";
}

function PageShell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-2xl px-4 pb-0 pt-5">{children}</div>;
}

/** Used on the home page, which already supplies the page padding. */
function EmbeddedShell({ children }: { children: React.ReactNode }) {
  return <div className="w-full">{children}</div>;
}

function nameFontSize(name: string): string {
  const longest = Math.max(4, ...name.split(/\s+/).map((w) => w.length));
  return `min(clamp(1.05rem, 5vw, 1.8rem), calc((100vw - 5rem) / ${(longest * 0.66).toFixed(2)}))`;
}

function topSideOf(m: { a: Entrant; b: Entrant } | null): Choice {
  if (!m) return "a";
  return (m.a.seed ?? 999) <= (m.b.seed ?? 999) ? "a" : "b";
}

function Arrow({ dir }: { dir: "left" | "right" | "up" | "down" }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {dir === "left" ? <path d="M15 5l-7 7 7 7" /> : dir === "right" ? <path d="M9 5l7 7-7 7" /> : dir === "up" ? <path d="M5 15l7-7 7 7" /> : <path d="M5 9l7 7 7-7" />}
    </svg>
  );
}

function cardTransform(state: "idle" | "lean" | "picked", drag: number, progress: number): string {
  if (state === "lean") return `translateX(${drag * 0.9}px) rotate(${drag / 22}deg) scale(${1 + 0.03 * progress})`;
  if (state === "picked") return "scale(1.02)";
  return "none";
}

function VoteCard({
  side,
  entrant,
  state,
  progress,
  disabled,
  pct: percent,
  votes,
  waiting,
  hint,
  onPick,
}: {
  side: Choice;
  entrant: Entrant;
  state: "idle" | "lean" | "picked" | "lost" | "dim";
  progress: number;
  disabled: boolean;
  pct: number | null;
  votes: number;
  waiting: boolean;
  hint: "left" | "right";
  onPick: () => void;
}) {
  const highlighted = state === "lean" || state === "picked";
  const tint = state === "picked" ? 26 : Math.round(8 + 18 * progress);
  const label = `Vote for ${entrant.displayName}${entrant.seed ? `, ${seedLine(entrant.seed)} seed` : ""}, ${votes} ${votes === 1 ? "vote" : "votes"}`;

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      onClick={(e) => {
        // A tap or click never votes; only a swipe does. Keyboard Enter still works.
        if (e.detail === 0) onPick();
      }}
      className="vote-half"
      style={{
        background: highlighted ? `color-mix(in srgb, var(--color-pick) ${tint}%, transparent)` : undefined,
        boxShadow: highlighted ? "inset 0 0 0 4px var(--color-pick)" : undefined,
        opacity: state === "lost" ? 0.5 : state === "dim" ? 0.6 : 1,
      }}
    >
      <span
        aria-hidden="true"
        style={{ visibility: percent !== null || state === "picked" ? "hidden" : "visible" }}
        className={`absolute top-2 flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-white ${hint === "left" ? "left-2" : "right-2"}`}
      >
        {hint === "left" ? <><Arrow dir="left" /> Swipe left</> : <>Swipe right <Arrow dir="right" /></>}
      </span>
      <span className="flex w-full min-w-0 flex-col items-center gap-2 pt-6 text-center">
        <PlaceLogo handle={entrant.igHandle} name={entrant.displayName} size={72} />
        <span className="display block max-w-full leading-tight [overflow-wrap:normal] [word-break:normal]" style={{ fontSize: nameFontSize(entrant.displayName) }}>{entrant.displayName}</span>
        <span className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1">
          {entrant.seed ? (
            <span className="display whitespace-nowrap rounded-md bg-ink px-2 py-0.5 text-base text-accent">{seedLine(entrant.seed)} seed</span>
          ) : null}
          <span className="whitespace-nowrap text-sm font-semibold text-muted">
            {votes} {votes === 1 ? "vote" : "votes"}
          </span>
        </span>
      </span>
      {percent !== null || state === "picked" || progress > 0 ? (
        <span className="absolute right-3 top-3 flex flex-col items-end gap-1">
          {percent !== null ? (
            <span className={`display text-4xl ${state === "picked" ? "text-pick" : "text-accent"}`} aria-label={`${percent} percent`}>
              {percent}%
            </span>
          ) : waiting && state === "picked" ? (
            <span className="display text-2xl text-muted" aria-hidden="true">...</span>
          ) : null}
          <span
            aria-hidden="true"
            className="display rounded-md bg-pick px-2 py-1 text-base text-white"
            style={{ opacity: state === "picked" ? 1 : progress }}
          >
            Pick
          </span>
        </span>
      ) : null}
      <span className="sr-only">{side === "a" ? "First option" : "Second option"}</span>
    </button>
  );
}
