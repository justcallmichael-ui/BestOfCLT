import { z } from "zod";
import { adminPost } from "@/lib/admin-auth";
import { restoreHeld } from "@/lib/services/admin";

export const POST = adminPost(z.object({ matchupId: z.uuid(), choice: z.enum(["a", "b"]) }), (b) => restoreHeld(b));
