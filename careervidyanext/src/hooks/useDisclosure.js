"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** open/close/toggle state for modals, dropdowns, drawers. */
export function useDisclosure(initial = false) {
  const [isOpen, setIsOpen] = useState(initial);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);
  return { isOpen, open, close, toggle, setIsOpen };
}

/** Calls handler on click/touch outside `ref` and on Escape. */
export function useDismiss(handler, enabled = true) {
  const ref = useRef(null);
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) return undefined;
    const onPointer = (e) => ref.current && !ref.current.contains(e.target) && handlerRef.current(e);
    const onKey = (e) => e.key === "Escape" && handlerRef.current(e);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [enabled]);
  return ref;
}

/** Locks body scroll while `locked` is true (drawers / modals). */
export function useLockBodyScroll(locked) {
  useEffect(() => {
    if (!locked) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}
