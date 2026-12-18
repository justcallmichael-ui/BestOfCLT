"use client";

import { useState } from "react";
import { Btn, ErrorText, useAdminPost } from "./ui";

export function FixNames({ tournamentId }: { tournamentId: string }) {
  const { run, busy, error } = useAdminPost();
  const [result, setResult] = useState<{ fixed: number; oneWord: string[] } | null>(null);
  return (
    <div className="rounded-xl border border-neutral-300 bg-white p-4">
      <Btn
        disabled={busy}
        onClick={async () => {
          const r = await run<{ fixed: number; oneWord: string[] }>("/api/admin/entrants/fix-names", { tournamentId });
          if (r) setResult(r);
        }}
      >
        {busy ? "Fixing..." : "Fix capitalization on all display names"}
      </Btn>
      <p className="mt-2 text-sm text-neutral-600">
        Capitalizes every display name typed in all lowercase, like "house of pizza clt" to "House of Pizza CLT". Names that already have a capital are not touched.
      </p>
      {result && (
        <p className="mt-2 text-sm font-medium">
          Fixed {result.fixed} names.
          {result.oneWord.length > 0 && ` One word names to fix by hand: ${result.oneWord.join(", ")}`}
        </p>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
