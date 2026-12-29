"use client";
// Hash router: view = part before '?' in the hash, params = rest.
import { useEffect, useState } from "react";

export interface Route {
  path: string; // e.g. "screening/result"
  segments: string[]; // ["screening", "result", "abc"]
  query: URLSearchParams;
}

function parse(): Route {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [pathPart, queryPart] = raw.split("?");
  const segments = pathPart.split("/").filter(Boolean);
  return { path: segments.join("/"), segments, query: new URLSearchParams(queryPart ?? "") };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === "undefined" ? { path: "", segments: [], query: new URLSearchParams() } : parse(),
  );
  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function navigate(to: string, opts?: { replace?: boolean }) {
  const target = `#/${to.replace(/^\/+/, "")}`;
  if (opts?.replace) {
    window.history.replaceState(null, "", target);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = target;
  }
  window.scrollTo({ top: 0 });
}
