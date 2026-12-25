import { z } from "zod";
import { hasHumanPass, humanRequired } from "@/lib/human";
import { maskedConnection, outsideUs } from "@/lib/masked";
import { NEXT_OPTIONS, nextTally, pickNext } from "@/lib/services/next-contest";
import { jsonWithVoter, resolveVoter } from "@/lib/voter";

const body = z.object({ choice: z.enum(NEXT_OPTIONS) });

export async function GET(req: Request) {
  const voter = await resolveVoter(req);
  return jsonWithVoter(await nextTally(voter.voterId), { headers: { "cache-control": "private, no-store" } }, voter);
}

export async function POST(req: Request) {
  // Same rules as voting in a contest: US only, no hidden locations, and a human check.
  if (maskedConnection() || outsideUs()) return Response.json({ error: "masked" }, { status: 403 });
  if (humanRequired() && !hasHumanPass(req)) return Response.json({ error: "human_check" }, { status: 403 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const voter = await resolveVoter(req);
  const r = await pickNext({ choice: parsed.data.choice, voterId: voter.voterId, ipHash: voter.ipHash });
  if (r.kind === "limited") return jsonWithVoter({ error: "rate_limited" }, { status: 429 }, voter);
  return jsonWithVoter({ tally: r.tally, mine: parsed.data.choice }, undefined, voter);
}
