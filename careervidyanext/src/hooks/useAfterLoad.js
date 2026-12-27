"use client";
import { useEffect, useState } from "react";

// true once the page has loaded and the browser is idle. Used to start
// extras (popups, chat, floating buttons) after the content the visitor came
// for, so they don't slow down the first paint.
export function useAfterLoad(maxWait = 4000) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let idleId;
    let timerId;
    const go = () => {
      if (window.requestIdleCallback) idleId = window.requestIdleCallback(() => setReady(true), { timeout: maxWait });
      else timerId = window.setTimeout(() => setReady(true), 1500);
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener("load", go);
      if (idleId && window.cancelIdleCallback) window.cancelIdleCallback(idleId);
      if (timerId) window.clearTimeout(timerId);
    };
  }, [maxWait]);

  return ready;
}
