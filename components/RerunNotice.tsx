"use client";

import { useEffect, useState } from "react";
import { RERUNS } from "@/lib/rerun";

const ENDS = Date.parse(RERUNS[0].at);

/** Top of every page until the Elite 8 starts over, then it removes itself. */
export function RerunNotice() {
  // Starts visible so the server and browser render the same thing, then the clock decides.
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    const check = () => setEnded(Date.now() >= ENDS);
    const first = setTimeout(check, 0);
    const id = setInterval(check, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  if (ended) return null;
  return (
    <div className="bg-ink border-b-4 border-accent px-4 py-3 text-center" role="status">
      <p className="mx-auto max-w-2xl text-sm font-bold sm:text-base">
        We caught automated voting, so the Elite 8 starts over today at 5 PM. Same eight places, all scores back to zero.
        Votes cast before 5 PM will not count. Come back at 5 PM and vote again, even if you already voted.
      </p>
    </div>
  );
}
