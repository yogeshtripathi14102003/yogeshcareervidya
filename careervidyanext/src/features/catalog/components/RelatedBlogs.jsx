"use client";
// "Related articles" — blogs linked to this course / university / specialization.
import Link from "next/link";
import Image from "next/image";
import { FileText } from "lucide-react";
import { assetUrl } from "@/lib/api/assets.js";
import { useT } from "@/context/PreferencesContext.jsx";

export default function RelatedBlogs({ blogs = [], title }) {
  const t = useT();
  if (!blogs.length) return null;
  return (
    <section aria-labelledby="related-blogs" className="mx-auto my-8 w-full max-w-[1400px] px-5 lg:w-[90%]">
      <div className="mb-3 flex items-end justify-between">
        <h2 id="related-blogs" className="text-xl font-bold text-slate-900">{title || t("Related articles")}</h2>
        <Link href="/blog" className="text-sm font-semibold text-[var(--cv-primary)] hover:underline">{t("All articles")} →</Link>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {blogs.map((b) => {
          const img = assetUrl(b.image);
          return (
            <li key={b.slug}>
              <Link href={`/blog/${b.slug}`} className="group flex h-full gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:shadow-md">
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {img ? <Image src={img} alt="" fill sizes="112px" className="object-cover" /> : <FileText className="m-auto mt-6 text-slate-300" />}
                </div>
                <div className="min-w-0">
                  {b.category && <p className="truncate text-[11px] font-semibold uppercase text-[var(--cv-primary)]">{b.category}</p>}
                  <h3 className="line-clamp-3 text-sm font-semibold text-slate-900 group-hover:text-[var(--cv-primary)]">{b.title}</h3>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
