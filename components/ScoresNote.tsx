"use client";

/** "Scores update every 10 minutes. Last update 12:40 PM." in the visitor's local time. */
export function ScoresNote({ asOf }: { asOf: string | null | undefined }) {
  const d = asOf ? new Date(asOf) : null;
  const valid = d !== null && !Number.isNaN(d.getTime());
  const time = valid
    ? new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(d)
    : null;
  return (
    <div className="flex flex-col gap-1 text-sm text-muted">
      <p>
        The red number on the left is the seed (1 to 16). The number on the right is the votes that place has in this
        round. Votes start over at 0 in each new round.
      </p>
      <p>
        Own a place? Tap your name to get a story graphic for Instagram. Tag us in your story so we can share it.
      </p>
      <p>Votes update every 10 minutes.{time ? ` Last update ${time}.` : ""}</p>
    </div>
  );
}
