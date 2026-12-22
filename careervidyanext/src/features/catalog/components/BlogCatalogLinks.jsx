// Under a blog post: the courses, universities and specializations it is about
// (set in the admin, or matched by title), so readers can go straight to them.
import Link from "next/link";
import { BookOpen, Building2, GraduationCap } from "lucide-react";

export default function BlogCatalogLinks({ links }) {
  const groups = [
    { key: "courses", title: "Courses in this article", icon: GraduationCap },
    { key: "specializations", title: "Specializations", icon: BookOpen },
    { key: "universities", title: "Universities in this article", icon: Building2 },
  ].filter((g) => links?.[g.key]?.length);
  if (!groups.length) return null;
  return (
    <aside aria-label="Related courses and universities" className="mx-auto my-8 w-full max-w-[1100px] px-5">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
        {groups.map(({ key, title, icon: Icon }) => (
          <div key={key} className="mb-4 last:mb-0">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">{title}</h2>
            <ul className="flex flex-wrap gap-2">
              {links[key].map((x) => (
                <li key={x.url}>
                  <Link href={x.url} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)]">
                    <Icon size={14} aria-hidden="true" /> {x.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}
