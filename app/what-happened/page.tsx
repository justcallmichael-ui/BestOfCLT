import { permanentRedirect } from "next/navigation";

/** Old address of the 2026 pizza contest voting page. */
export default function OldPage() {
  permanentRedirect("/pizza-2026-voting");
}
