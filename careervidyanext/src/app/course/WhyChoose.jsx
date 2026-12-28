"use client";
// "Why choose <course>?" — the layout follows what the admin entered:
//   • several short points without pictures  → a grid of numbered cards
//   • a point with a picture                  → text + picture side by side (alternating)
//   • a long point without a picture          → full-width text (no empty picture box)
// Descriptions are plain text (normalized in CourseDetailClient): blank lines start a
// new paragraph and lines starting with "•" become a list.
import Image from "next/image";
import { CheckCircle2 } from "lucide-react";
import { splitPoints } from "@/components/ui/Points.jsx";

const SHORT = 320; // characters: up to this a point fits in a card

function Text({ text, className = "" }) {
  if (!text) return null;
  const blocks = String(text).split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className={`space-y-3 text-sm leading-7 text-slate-700 sm:text-[15px] ${className}`}>
      {blocks.map((block, i) => {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const bullets = lines.filter((l) => /^[•●▪-]\s*/.test(l));
        if (bullets.length >= 2 || splitPoints(block).items.length >= 2) {
          const items = bullets.length >= 2 ? lines.map((l) => l.replace(/^[•●▪-]\s*/, "")) : [splitPoints(block).intro, ...splitPoints(block).items].filter(Boolean);
          return (
            <ul key={i} className="space-y-2">
              {items.map((item, j) => (
                <li key={j} className="flex gap-2">
                  <CheckCircle2 size={17} className="mt-1 shrink-0 text-[var(--cv-accent)]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          );
        }
        return <p key={i} className="whitespace-pre-line">{block}</p>;
      })}
    </div>
  );
}

export default function WhyChoose({ items = [], courseName = "" }) {
  const list = items.filter((it) => it && (it.heading || it.description || it.image?.url));
  if (!list.length) return null;

  const hasImages = list.some((it) => it.image?.url);
  const allShort = list.every((it) => String(it.description || "").length <= SHORT);
  const asCards = list.length >= 2 && !hasImages && allShort;
  const title = `Why Choose ${courseName || "This Course"}?`;

  return (
    <section id="why-choose" aria-labelledby="why-choose-title" className="w-full overflow-hidden bg-white py-4 sm:py-6">
      <div className="w-full px-3 sm:px-5 lg:px-10">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 md:p-9">
          <header className="mb-6">
            <h2 id="why-choose-title" className="text-xl font-bold leading-tight text-[var(--cv-primary)] sm:text-2xl md:text-[28px]">{title}</h2>
            <div aria-hidden="true" className="mt-3 h-1 w-16 rounded-full bg-[var(--cv-accent)]" />
          </header>

          {asCards ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((it, i) => (
                <li key={i} className="flex flex-col rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-5 transition hover:border-[var(--cv-primary)]/40 hover:shadow-md">
                  <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--cv-primary)] text-sm font-bold text-white" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {it.heading && <h3 className="mb-2 text-base font-bold leading-snug text-slate-900">{it.heading}</h3>}
                  <Text text={it.description} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-8">
              {list.map((it, i) => {
                const img = it.image?.url;
                return (
                  <article key={i} className="min-w-0">
                    {it.heading && <h3 className="mb-3 text-lg font-bold leading-snug text-slate-900 sm:text-xl">{it.heading}</h3>}
                    {img ? (
                      <div className={`flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-8 ${i % 2 ? "lg:flex-row-reverse" : ""}`}>
                        <Text text={it.description} className="min-w-0 lg:flex-1" />
                        <div className="relative h-[200px] w-full shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 sm:h-[240px] lg:h-[260px] lg:w-[38%]">
                          <Image
                            src={img}
                            alt={it.heading ? `${it.heading} - ${courseName || "Course"}` : `Why choose ${courseName || "this course"}`}
                            fill
                            sizes="(min-width: 1024px) 38vw, 100vw"
                            className="object-contain p-2"
                          />
                        </div>
                      </div>
                    ) : (
                      <Text text={it.description} className="border-l-4 border-[var(--cv-accent)]/70 pl-4" />
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
