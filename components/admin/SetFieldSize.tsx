"use client";

import { Btn, ErrorText, useAdminPost } from "./ui";

/** Sets how many places make the bracket. Shown on the public home page. */
export function SetFieldSize({ tournamentId, current }: { tournamentId: string; current: number }) {
  const { run, busy, error } = useAdminPost();
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-neutral-700">
        Places that make the bracket: <b>{current}</b>
      </p>
      <div className="flex gap-2">
        {[16, 32, 64].map((n) => (
          <Btn
            key={n}
            tone={n === current ? "dark" : "light"}
            disabled={busy || n === current}
            onClick={() => void run("/api/admin/tournaments/update", { id: tournamentId, fieldSize: n })}
          >
            Top {n}
          </Btn>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
