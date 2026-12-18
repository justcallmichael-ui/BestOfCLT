import { z } from "zod";
import { adminPost } from "@/lib/admin-auth";
import { fixNameCapitalization } from "@/lib/services/admin";

export const POST = adminPost(z.object({ tournamentId: z.uuid() }), ({ tournamentId }) =>
  fixNameCapitalization(tournamentId),
);
