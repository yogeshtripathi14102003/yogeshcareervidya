"use client";

import { CheckCircle } from "lucide-react";
import { cleanHtml } from "@/lib/cleanHtml.js";

export default function FactsSection({ data }) {
  const facts = data?.facts;

  if (!facts || (!facts.factsHeading && !facts.factsPoints?.length))
    return null;

  return (
    <section
      className="rounded-2xl p-8 shadow-sm"
      style={{
        background: "#fff",
        border: "1px solid var(--cv-neutral-border)",
      }}
    >
      {/* Heading — Navy */}
      {facts.factsHeading && (
        <h2
          className="text-2xl md:text-3xl font-bold mb-3"
          style={{ color: "var(--cv-primary)" }}
        >
          {facts.factsHeading}
        </h2>
      )}

      {/* Subheading — Grey */}
      {facts.factsSubHeading && (
        <p
          className="text-base md:text-lg mb-5"
          style={{ color: "var(--cv-neutral-mid)" }}
        >
          {facts.factsSubHeading}
        </p>
      )}

      {/* Facts points */}
      <div className="flex flex-col gap-4">
        {facts.factsPoints?.map((point, index) => (
          <div key={index} className="flex items-start gap-3">
            {/* Navy check icon */}
            <CheckCircle
              className="min-w-[22px] mt-1"
              style={{ color: "var(--cv-primary)" }}
              size={22}
            />
            {/* Dark text */}
            <p
              className="text-base md:text-lg leading-relaxed"
              style={{ color: "var(--cv-neutral-dark)" }}
              dangerouslySetInnerHTML={{
                __html: cleanHtml(point),
              }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}