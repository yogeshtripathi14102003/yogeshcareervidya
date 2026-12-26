"use client";
// A person's photo; when there is none (or it fails to load) their initials are shown instead.
// No fallback image file, so a missing photo can never cause a request loop.
import { useState } from "react";
import Image from "next/image";

const initials = (name = "") =>
  String(name)
    .replace(/^(dr|mr|mrs|ms)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";

export default function PersonAvatar({ src, name, sizes = "128px", className = "object-cover", priority = false }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span
        role="img"
        aria-label={name || "Photo"}
        className="flex h-full w-full items-center justify-center text-2xl font-bold text-white sm:text-3xl"
        style={{ background: "linear-gradient(135deg, var(--cv-primary), var(--cv-accent, #c2410c))" }}
      >
        {initials(name)}
      </span>
    );
  }
  return <Image src={src} alt={name ? `Photo of ${name}` : ""} fill sizes={sizes} className={className} priority={priority} loading={priority ? undefined : "lazy"} onError={() => setFailed(true)} />;
}
