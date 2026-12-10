import { z } from "zod";
import { adminPost } from "@/lib/admin-auth";
import { setEntrantHandle } from "@/lib/services/admin";

export const POST = adminPost(
  z.object({ id: z.uuid(), handle: z.string().min(1).max(200) }),
  ({ id, handle }) => setEntrantHandle(id, handle),
);
