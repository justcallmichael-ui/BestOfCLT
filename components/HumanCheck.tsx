"use client";

import { useEffect, useRef, useState } from "react";

// Public site key for the cltbestof.com Turnstile widget. The secret lives only in Cloudflare.
const SITE_KEY = "0x4AAAAAAG7r3ybW1Bt7B7Qa";

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

function loadScript(): Promise<Turnstile> {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("no turnstile")));
    s.onerror = () => {
      s.remove();
      reject(new Error("blocked"));
    };
    document.head.appendChild(s);
  });
}

/** The "are you human" box. Calls onPass once the server has accepted the token. */
export function HumanCheck({ onPass }: { onPass: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState(false);

  useEffect(() => {
    let id: string | null = null;
    let cancelled = false;
    const fail = () => {
      if (!cancelled) setProblem(true);
    };
    loadScript()
      .then((t) => {
        if (cancelled || !box.current) return;
        id = t.render(box.current, {
          sitekey: SITE_KEY,
          action: "vote",
          callback: async (token: string) => {
            try {
              const res = await fetch("/api/human", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ token }),
              });
              if (cancelled) return;
              if (res.ok) return onPass();
            } catch {
              /* fall through */
            }
            fail();
            if (id && !cancelled) t.reset(id);
          },
          "error-callback": fail,
        });
      })
      .catch(fail);
    return () => {
      cancelled = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [onPass]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={box} />
      {problem ? (
        <p role="alert" className="text-center text-sm text-muted">
          The human check did not load. Refresh the page, or open cltbestof.com in Safari or Chrome.
        </p>
      ) : null}
    </div>
  );
}
