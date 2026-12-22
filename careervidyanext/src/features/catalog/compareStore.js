"use client";
// The universities a visitor picked to compare (max 4). Kept in localStorage so the
// choice survives page changes; every component using it updates together.
import { useSyncExternalStore } from "react";

const KEY = "cv_compare";
export const MAX_COMPARE = 4;
const listeners = new Set();
let cache = null;

const read = () => {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    cache = Array.isArray(v) ? v.filter((u) => u?._id).slice(0, MAX_COMPARE) : [];
  } catch {
    cache = [];
  }
  return cache;
};
const write = (list) => {
  cache = list;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* private mode */
  }
  listeners.forEach((l) => l());
};
const EMPTY = [];

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cache = null;
      listeners.forEach((l) => l());
    }
  });
}

export const compareStore = {
  /** u = { _id, name, slug, image } */
  toggle(u) {
    const list = read();
    if (list.some((x) => x._id === u._id)) return write(list.filter((x) => x._id !== u._id)), "removed";
    if (list.length >= MAX_COMPARE) return "full";
    write([...list, { _id: u._id, name: u.name, slug: u.slug, image: u.image || "" }]);
    return "added";
  },
  remove: (id) => write(read().filter((x) => x._id !== id)),
  set: (list) => write(list.slice(0, MAX_COMPARE)),
  clear: () => write([]),
};

export function useCompare() {
  const list = useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    read,
    () => EMPTY
  );
  return { list, has: (id) => list.some((x) => x._id === id), ...compareStore };
}
