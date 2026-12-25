"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getNextContest, pickNextContest, type NextContestState } from "@/lib/client/api";
import { HumanCheck } from "./HumanCheck";

/** "What should we vote on next?" One pick per person; tapping another moves it. */
export function NextContest({ options }: { options: readonly string[] }) {
  const [state, setState] = useState<NextContestState | null>(null);
  const [busy, setBusy] = useState(false);
  const [check, setCheck] = useState(false);
  const [note, setNote] = useState("");
  const wanted = useRef<string | null>(null);

  useEffect(() => {
    let off = false;
    getNextContest().then((s) => !off && setState(s)).catch(() => {});
    return () => {
      off = true;
    };
  }, []);

  const pick = useCallback(async (choice: string) => {
    wanted.current = choice;
    setBusy(true);
    setNote("");
    try {
      setState(await pickNextContest(choice));
      setCheck(false);
      setNote(`Your pick is ${choice}. You can change it by tapping another one.`);
    } catch (e) {
      const code = e instanceof ApiError ? e.message : "";
      if (code === "human_check") setCheck(true);
      else if (code === "rate_limited") setNote("This phone or connection already picked.");
      else if (code === "masked") setNote("Turn off your VPN or Private Relay to pick. Picks are open to people in the US.");
      else setNote("That did not go through. Please try again.");
    } finally {
      setBusy(false);
    }
  }, []);
  const passed = useCallback(() => {
    setCheck(false);
    if (wanted.current) void pick(wanted.current);
  }, [pick]);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {options.map((o) => {
          const mine = state?.mine === o;
          const votes = state?.tally.find((t) => t.choice === o)?.votes;
          return (
            <button
              key={o}
              type="button"
              disabled={busy}
              aria-pressed={mine}
              onClick={() => pick(o)}
              className={`display flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 text-xl ${
                mine ? "border-accent bg-accent text-white" : "border-line bg-panel hover:bg-panel-2"
              }`}
            >
              {o}
              <span className={`text-sm font-semibold ${mine ? "text-white" : "text-muted"}`}>
                {votes === undefined ? "\u00a0" : `${votes.toLocaleString("en-US")} ${votes === 1 ? "vote" : "votes"}`}
              </span>
            </button>
          );
        })}
      </div>
      {check ? <HumanCheck onPass={passed} /> : null}
      <p role="status" className="min-h-6 text-center text-muted">{note}</p>
    </div>
  );
}
