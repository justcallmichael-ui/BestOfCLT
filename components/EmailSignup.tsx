"use client";

import { useState } from "react";
import { brand } from "@/lib/config";

/** Newsletter signup. Saves the address; the list is exported from the admin area. */
export function EmailSignup({ source, heading = `Get ${brand.presentedBy} in your inbox` }: { source: string; heading?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "busy") return;
    setState("busy");
    setMsg(null);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, source }),
      });
      if (res.ok) {
        setState("done");
        return;
      }
      setState("error");
      setMsg(res.status === 429 ? "Too many tries. Try again later." : "Check the email address and try again.");
    } catch {
      setState("error");
      setMsg("Could not save that. Try again.");
    }
  }

  if (state === "done") {
    return (
      <section className="panel p-4 text-center">
        <p className="display text-xl">You are on the list.</p>
        <p className="text-sm text-muted">Thanks. Watch your inbox for {brand.presentedBy}.</p>
      </section>
    );
  }

  return (
    <section className="panel flex flex-col gap-3 p-4 text-center">
      <h2 className="display text-xl">{heading}</h2>
      <form onSubmit={onSubmit} className="flex flex-wrap gap-2">
        <input
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="you@email.com"
          aria-label="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-line bg-white px-4 text-base"
        />
        <button type="submit" disabled={state === "busy"} className="btn btn-primary">
          {state === "busy" ? "Joining..." : "Join"}
        </button>
      </form>
      {msg ? (
        <p role="alert" className="text-sm text-accent">
          {msg}
        </p>
      ) : (
        <p className="text-xs text-muted">By joining you agree to get the {brand.presentedBy} newsletter. Unsubscribe anytime.</p>
      )}
    </section>
  );
}
