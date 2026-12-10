


// "use client";

// import { useEffect, useState, useMemo, useRef, useCallback } from "react";
// import api from "@/utlis/api.js";
// import { X } from "lucide-react";
// import Link from "next/link";
// import Image from "next/image";
// import Script from "next/script";

// // ═══════════════════════════════════════════════════════════
// // THEME — change colors ONLY here
// // ═══════════════════════════════════════════════════════════
// const THEME = {
//   "--cv-primary": "#1E3A8A", // headings, buttons, active pill
//   "--cv-accent": "#F97316", // trending / featured / explore button
//   "--cv-soft": "#EFF6FF", // logo circle, popup background
//   "--cv-border": "#E5E7EB",
//   "--cv-text": "#0F172A",
//   "--cv-muted": "#64748B",
// };

// /* Other palettes (copy values above):
//    Teal + Amber   → primary #0F766E, accent #F59E0B, soft #F0FDFA
//    Purple + Pink  → primary #6D28D9, accent #EC4899, soft #F5F3FF
//    Green + Gold   → primary #14532D, accent #CA8A04, soft #F0FDF4
// */

// // ═══════════════════════════════════════════════════════════
// // CACHE SYSTEM — localStorage + memory + ref
// // ═══════════════════════════════════════════════════════════
// const CACHE_KEY = "careervidya_courses_cache_v4";
// const CACHE_TTL = 1000 * 60 * 30; // 30 minutes

// let memoryCache = {
//   all: null,
//   byCategory: {},
//   timestamp: 0,
// };

// if (typeof window !== "undefined") {
//   try {
//     const stored = localStorage.getItem(CACHE_KEY);
//     if (stored) {
//       const parsed = JSON.parse(stored);
//       if (Date.now() - parsed.timestamp < CACHE_TTL) {
//         memoryCache = { all: null, byCategory: {}, ...parsed };
//       } else {
//         localStorage.removeItem(CACHE_KEY);
//       }
//     }
//   } catch (e) {
//     console.warn("Cache load failed:", e);
//   }
// }

// const saveCache = () => {
//   if (typeof window === "undefined") return;
//   try {
//     localStorage.setItem(CACHE_KEY, JSON.stringify(memoryCache));
//   } catch (e) {
//     console.warn("Cache save failed:", e);
//   }
// };

// // ═══════════════════════════════════════════════════════════
// // CONSTANTS
// // ═══════════════════════════════════════════════════════════
// const WORKING_SLUGS = [
//   "btech-for-working-professional",
//   "mtech-for-working-professionals",
//   "diploma-for-working-professionals",
// ];

// const priorityAfterTrending = [
//   "1-year-online-mba",
//   "online-mba-1",
//   "bba-bachelor-of-business-administration",
//   "online-mca",
//   "online-bca-bachelor-of-computer-applications",
// ];

// const sidebarItems = [
//   { key: "All", title: "All Courses" },
//   { key: "PG", title: "PG Courses" },
//   { key: "UG", title: "UG Courses" },
//   { key: "Diploma", title: "Diploma" },
//   { key: "WorkingProfessional", title: "Working Professionals" },
//   { key: "ExecutiveEducation", title: "Executive" },
//   { key: "Doctorate", title: "Doctorate" },
// ];

// const ROWS = 3;

// const normalizeSlug = (s) => (s || "").toString().trim().toLowerCase();

// // ═══════════════════════════════════════════════════════════
// // CARDS
// // ═══════════════════════════════════════════════════════════

// // Shared card shell: used by CourseCard and the static featured card
// const CardShell = ({
//   href,
//   label,
//   badge,
//   highlighted,
//   disabled,
//   imageSrc,
//   imageAlt,
//   title,
//   eager,
// }) => (
//   <div className="relative h-full w-full">
//     {badge && (
//       <span
//         className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap
//         rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide
//         text-white shadow md:text-[10px]"
//         style={{ background: "var(--cv-accent)" }}
//       >
//         {badge}
//       </span>
//     )}

//     <Link
//       href={href}
//       aria-label={label}
//       className={`group flex h-full w-full flex-col items-center justify-between
//       rounded-xl border bg-white p-2 shadow-sm transition-all duration-200
//       hover:-translate-y-1 hover:shadow-lg md:p-3
//       focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2
//       ${disabled ? "pointer-events-none opacity-70" : ""}`}
//       style={{
//         borderColor: highlighted ? "var(--cv-accent)" : "var(--cv-border)",
//         borderWidth: highlighted ? 2 : 1,
//         outlineColor: "var(--cv-primary)",
//       }}
//     >
//       {/* Logo inside a soft circle */}
//       <div
//         className="mb-2 flex h-12 w-12 items-center justify-center rounded-full md:h-16 md:w-16"
//         style={{ background: "var(--cv-soft)" }}
//       >
//         <Image
//           src={imageSrc}
//           alt={imageAlt}
//           width={44}
//           height={44}
//           className="object-contain"
//           loading={eager ? "eager" : "lazy"}
//         />
//       </div>

//       {/* Title */}
//       <h3
//         className="mb-2 line-clamp-2 px-0.5 text-center text-[9px] font-semibold
//         uppercase leading-tight md:text-xs"
//         style={{ color: "var(--cv-primary)" }}
//       >
//         {title}
//       </h3>

//       {/* Button */}
//       <span
//         className="mt-auto w-full rounded-md bg-[var(--cv-primary)] py-1 text-center
//         text-[8px] font-semibold uppercase text-white transition-colors duration-200
//         group-hover:bg-[var(--cv-accent)] md:py-1.5 md:text-[11px]"
//       >
//         Know More →
//       </span>
//     </Link>
//   </div>
// );

// const CourseCard = ({ course, index, isGlobalTrending }) => (
//   <CardShell
//     href={`/course/${course.slug}`}
//     label={`Learn more about ${course.name}`}
//     badge={isGlobalTrending ? "🔥 Trending" : null}
//     highlighted={isGlobalTrending}
//     disabled={index >= 35}
//     imageSrc={course.courseLogo?.url || "/placeholder.png"}
//     imageAlt={`${course.name} Professional Online Course`}
//     title={course.name}
//     eager={index < 6}
//   />
// );

// const StaticContinuingEducationCard = () => (
//   <CardShell
//     href="/continuing-education-programs"
//     label="Continuing Education Programs for Working Professionals"
//     badge="Featured"
//     highlighted
//     imageSrc="/images/continuing-education-programs.png"
//     imageAlt="Continuing Education Programs"
//     title="Continuing Education Programs (Working Professionals)"
//     eager
//   />
// );

// // Placeholder card shown while a category is loading
// const SkeletonCard = () => (
//   <div
//     className="flex h-full min-h-[120px] w-full animate-pulse flex-col items-center rounded-xl border bg-white p-2 md:min-h-[150px] md:p-3"
//     style={{ borderColor: "var(--cv-border)" }}
//     aria-hidden="true"
//   >
//     <div
//       className="mb-2 h-12 w-12 rounded-full md:h-16 md:w-16"
//       style={{ background: "var(--cv-soft)" }}
//     />
//     <div className="mb-1 h-2 w-4/5 rounded" style={{ background: "var(--cv-border)" }} />
//     <div className="mb-3 h-2 w-3/5 rounded" style={{ background: "var(--cv-border)" }} />
//     <div className="mt-auto h-5 w-full rounded-md" style={{ background: "var(--cv-border)" }} />
//   </div>
// );

// // ═══════════════════════════════════════════════════════════
// // MAIN COMPONENT
// // ═══════════════════════════════════════════════════════════
// export default function CoursesClient({ initialCourses = [] }) {
//   const [courses, setCourses] = useState(initialCourses);
//   const [allCourses, setAllCourses] = useState([]);
//   const [loading, setLoading] = useState(false);

//   const [popupLoading, setPopupLoading] = useState(false);
//   const [popupError, setPopupError] = useState(false);

//   const [selectedCategory, setSelectedCategory] = useState("All");
//   const [isPopupOpen, setIsPopupOpen] = useState(false);
//   const [popupSearch, setPopupSearch] = useState("");

//   // Number of grid columns for the current screen (matches Tailwind classes below)
//   const [cols, setCols] = useState(6);

//   const fetchedCategoriesRef = useRef(new Set());
//   const isFirstRun = useRef(true);

//   // Detect columns: <768 → 3, <1024 → 4, else 6
//   useEffect(() => {
//     const handleResize = () => {
//       const w = window.innerWidth;
//       setCols(w < 768 ? 3 : w < 1024 ? 4 : 6);
//     };
//     handleResize();
//     window.addEventListener("resize", handleResize);
//     return () => window.removeEventListener("resize", handleResize);
//   }, []);

//   // Popup: close on Escape + lock background scroll
//   useEffect(() => {
//     if (!isPopupOpen) return;
//     const onKey = (e) => e.key === "Escape" && setIsPopupOpen(false);
//     document.addEventListener("keydown", onKey);
//     const prevOverflow = document.body.style.overflow;
//     document.body.style.overflow = "hidden";
//     return () => {
//       document.removeEventListener("keydown", onKey);
//       document.body.style.overflow = prevOverflow;
//     };
//   }, [isPopupOpen]);

//   // Fetch courses for the selected category (with cache)
//   useEffect(() => {
//     const now = Date.now();
//     const cacheValid = memoryCache.timestamp && now - memoryCache.timestamp < CACHE_TTL;

//     if (cacheValid) {
//       if (selectedCategory === "All" && memoryCache.all) {
//         setCourses(memoryCache.all);
//         return;
//       }
//       if (selectedCategory !== "All" && memoryCache.byCategory[selectedCategory]) {
//         setCourses(memoryCache.byCategory[selectedCategory]);
//         return;
//       }
//     }

//     if (fetchedCategoriesRef.current.has(selectedCategory)) {
//       return;
//     }
//     fetchedCategoriesRef.current.add(selectedCategory);

//     const isSilentInitialFetch =
//       isFirstRun.current && selectedCategory === "All" && initialCourses.length > 0;
//     isFirstRun.current = false;

//     const fetchCourses = async () => {
//       if (!isSilentInitialFetch) setLoading(true);

//       try {
//         const page = 1;
//         const fetchLimit = 200;

//         let url = `/api/v1/short?page=${page}&limit=${fetchLimit}`;
//         if (selectedCategory !== "All" && selectedCategory !== "WorkingProfessional") {
//           url = `/api/v1/short?category=${selectedCategory}&page=${page}&limit=${fetchLimit}`;
//         }

//         const res = await api.get(url);
//         let fetchedData = res.data.courses || [];

//         if (selectedCategory === "WorkingProfessional") {
//           fetchedData = fetchedData.filter((c) =>
//             WORKING_SLUGS.includes(normalizeSlug(c.slug))
//           );
//         }

//         memoryCache.timestamp = Date.now();
//         if (selectedCategory === "All") {
//           memoryCache.all = fetchedData;
//         } else {
//           memoryCache.byCategory[selectedCategory] = fetchedData;
//         }
//         saveCache();

//         setCourses(fetchedData);
//       } catch (err) {
//         console.error("Fetch error:", err);
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchCourses();
//   }, [selectedCategory, initialCourses]);

//   // Load full catalog for the popup
//   const fetchAllCourses = useCallback(async () => {
//     if (allCourses.length > 0) return;

//     setPopupLoading(true);
//     setPopupError(false);

//     try {
//       let url = `/api/v1/short?limit=1000`;
//       if (selectedCategory !== "All" && selectedCategory !== "WorkingProfessional") {
//         url = `/api/v1/short?category=${selectedCategory}&limit=1000`;
//       }

//       const res = await api.get(url);
//       let fetchedData = res.data.courses || [];

//       if (selectedCategory === "WorkingProfessional") {
//         fetchedData = fetchedData.filter((c) =>
//           WORKING_SLUGS.includes(normalizeSlug(c.slug))
//         );
//       }

//       setAllCourses(fetchedData);
//     } catch (err) {
//       console.error(err);
//       setPopupError(true);
//     } finally {
//       setPopupLoading(false);
//     }
//   }, [selectedCategory, allCourses.length]);

//   const handleCategoryChange = (key) => {
//     setSelectedCategory(key);
//     setAllCourses([]); // bug fix: popup must not show the previous category's courses
//     setPopupError(false);
//   };

//   const sortedCourses = useMemo(() => {
//     const all = [...courses];

//     if (selectedCategory === "WorkingProfessional") {
//       return all;
//     }

//     const workingProfCourses = [];
//     WORKING_SLUGS.forEach((slug) => {
//       const idx = all.findIndex((c) => normalizeSlug(c.slug) === normalizeSlug(slug));
//       if (idx !== -1) {
//         workingProfCourses.push(all[idx]);
//         all.splice(idx, 1);
//       }
//     });

//     const picked = [];
//     priorityAfterTrending.forEach((slug) => {
//       const idx = all.findIndex((c) => normalizeSlug(c.slug) === normalizeSlug(slug));
//       if (idx !== -1) {
//         picked.push(all[idx]);
//         all.splice(idx, 1);
//       }
//     });

//     const trending = all.slice(0, 3);

//     const rest = [...all.slice(3)].sort((a, b) => {
//       const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
//       const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
//       return aTime - bTime;
//     });

//     const fullList = [...trending, ...rest];
//     fullList.splice(3, 0, ...picked);
//     fullList.unshift(...workingProfCourses);

//     return fullList;
//   }, [courses, selectedCategory]);

//   const filteredPopupCourses = useMemo(() => {
//     const q = popupSearch.trim().toLowerCase();
//     if (!q) return allCourses;
//     return allCourses.filter((c) => (c.name || "").toLowerCase().includes(q));
//   }, [allCourses, popupSearch]);

//   // 3 full rows: (cols × 3) slots, minus 1 for the static featured card
//   const maxApiCoursesLimit = cols * ROWS - 1;
//   const visibleCourses = sortedCourses.slice(0, maxApiCoursesLimit);

//   const jsonLd = {
//     "@context": "https://schema.org",
//     "@type": "ItemList",
//     name: "Job-Oriented Professional Courses",
//     description: "Browse PG, UG, Executive, and Doctorate online courses at CareerVidya",
//     numberOfItems: visibleCourses.length,
//     itemListElement: visibleCourses.map((course, i) => ({
//       "@type": "ListItem",
//       position: i + 1,
//       item: {
//         "@type": "Course",
//         name: course.name,
//         url: `https://careervidya.in/course/${course.slug}`,
//         image: course.courseLogo?.url || "",
//         provider: {
//           "@type": "Organization",
//           name: "CareerVidya",
//         },
//       },
//     })),
//   };

//   return (
//     <>
//       <Script
//         id="courses-jsonld"
//         type="application/ld+json"
//         dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
//       />

//       <div className="w-full bg-white" style={THEME}>
//         <style>{`
//           @keyframes cv-fade { from { opacity: 0 } to { opacity: 1 } }
//           @keyframes cv-pop { from { opacity: 0; transform: translateY(12px) scale(.98) } to { opacity: 1; transform: none } }
//           .cv-fade { animation: cv-fade .35s ease-out }
//           .cv-pop { animation: cv-pop .25s ease-out }
//           @media (prefers-reduced-motion: reduce) { .cv-fade, .cv-pop { animation: none } }
//         `}</style>
//         <div className="mx-auto max-w-7xl px-2 py-6 md:px-6 md:py-10">
//           {/* HEADER */}
//           <header className="mb-6 text-center md:mb-10">
//             <h2
//               className="text-xl font-bold uppercase md:text-3xl"
//               style={{ color: "var(--cv-primary)" }}
//             >
//               Find the Right Course for Your Career
//             </h2>
//             <p
//               className="mt-1 text-[10px] italic md:text-sm"
//               style={{ color: "var(--cv-muted)" }}
//             >
//               Empowering your future with CareerVidya
//             </p>
//             <div
//               className="mx-auto mt-3 h-1 w-14 rounded-full"
//               style={{ background: "var(--cv-accent)" }}
//             />
//           </header>

//           {/* CATEGORY NAV */}
//           <nav aria-label="Course categories" className="mb-6">
//             <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-3 lg:justify-center">
//               {sidebarItems.map((item) => {
//                 const isActive = selectedCategory === item.key;
//                 return (
//                   <button
//                     key={item.key}
//                     onClick={() => handleCategoryChange(item.key)}
//                     aria-pressed={isActive}
//                     className="cursor-pointer whitespace-nowrap rounded-full border-2 px-4 py-1.5
//                     text-[10px] font-semibold transition-all hover:shadow-md md:text-xs"
//                     style={{
//                       background: isActive ? "var(--cv-primary)" : "#ffffff",
//                       color: isActive ? "#ffffff" : "var(--cv-text)",
//                       borderColor: isActive ? "var(--cv-primary)" : "var(--cv-border)",
//                     }}
//                   >
//                     {item.title}
//                   </button>
//                 );
//               })}
//             </div>
//           </nav>

//           <main className="flex flex-col items-center">
//             {/* Exactly 3 rows grid */}
//             <div
//               key={selectedCategory}
//               className="cv-fade grid w-full grid-cols-3 gap-x-2 gap-y-4 md:grid-cols-4 md:gap-x-6 md:gap-y-7 lg:grid-cols-6"
//             >
//               <StaticContinuingEducationCard />

//               {loading
//                 ? Array.from({ length: maxApiCoursesLimit }).map((_, i) => (
//                     <SkeletonCard key={i} />
//                   ))
//                 : visibleCourses.map((course, index) => {
//                 const isGlobalTrending = selectedCategory === "All" && index <= 2;

//                 return (
//                   <CourseCard
//                     key={course._id || index}
//                     course={course}
//                     index={index}
//                     isGlobalTrending={isGlobalTrending}
//                   />
//                 );
//               })}
//             </div>

//             {/* EXPLORE FULL CATALOG BUTTON */}
//             {!loading && selectedCategory !== "WorkingProfessional" && (
//               <button
//                 onClick={() => {
//                   setPopupSearch("");
//                   setIsPopupOpen(true);
//                   fetchAllCourses();
//                 }}
//                 className="mt-8 cursor-pointer rounded-lg px-8 py-2.5 text-[10px] font-semibold
//                 uppercase text-white shadow-md transition-all duration-200
//                 hover:-translate-y-0.5 hover:shadow-lg md:text-sm"
//                 style={{
//                   background:
//                     "linear-gradient(180deg, var(--cv-accent), color-mix(in srgb, var(--cv-accent) 70%, black))",
//                 }}
//               >
//                 Explore Full Catalog
//               </button>
//             )}
//           </main>

//           {/* POPUP */}
//           {isPopupOpen && (
//             <div
//               className="fixed inset-0 z-[100] flex items-center justify-center p-2"
//               role="dialog"
//               aria-modal="true"
//               aria-label="Full Course Catalog"
//             >
//               <div
//                 className="cv-fade absolute inset-0 bg-black/70"
//                 onClick={() => setIsPopupOpen(false)}
//               />

//               <div className="cv-pop relative flex max-h-[85vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-white">
//                 <div
//                   className="flex justify-between p-4"
//                   style={{ borderBottom: "1px solid var(--cv-border)" }}
//                 >
//                   <h2 className="font-bold uppercase" style={{ color: "var(--cv-primary)" }}>
//                     {selectedCategory} Programs
//                   </h2>

//                   <button onClick={() => setIsPopupOpen(false)} aria-label="Close catalog">
//                     <X className="h-6 w-6" />
//                   </button>
//                 </div>

//                 <div
//                   className="px-4 pb-2 pt-3"
//                   style={{ background: "var(--cv-soft)" }}
//                 >
//                   <input
//                     type="search"
//                     value={popupSearch}
//                     onChange={(e) => setPopupSearch(e.target.value)}
//                     placeholder="Search courses..."
//                     aria-label="Search courses"
//                     className="w-full rounded-lg border bg-white px-3 py-2 text-xs outline-none focus:ring-2 md:text-sm"
//                     style={{
//                       borderColor: "var(--cv-border)",
//                       "--tw-ring-color": "var(--cv-primary)",
//                     }}
//                   />
//                   {!popupLoading && !popupError && allCourses.length > 0 && (
//                     <p className="mt-2 text-[10px] md:text-xs" style={{ color: "var(--cv-muted)" }}>
//                       {filteredPopupCourses.length} courses
//                     </p>
//                   )}
//                 </div>

//                 <div
//                   className="flex-1 overflow-y-auto px-4 pb-4 pt-2"
//                   style={{ background: "var(--cv-soft)" }}
//                 >
//                   {popupLoading && (
//                     <div
//                       className="py-10 text-center font-semibold"
//                       style={{ color: "var(--cv-primary)" }}
//                     >
//                       Loading courses...
//                     </div>
//                   )}

//                   {!popupLoading && popupError && (
//                     <div className="py-10 text-center font-semibold text-red-600">
//                       Couldn't load courses. Please try again.
//                     </div>
//                   )}

//                   {!popupLoading && !popupError && filteredPopupCourses.length === 0 && (
//                     <div className="py-10 text-center text-sm" style={{ color: "var(--cv-muted)" }}>
//                       No course found. Try a different keyword.
//                     </div>
//                   )}

//                   {!popupLoading && !popupError && (
//                     <div className="grid grid-cols-3 gap-x-3 gap-y-5 md:grid-cols-4 lg:grid-cols-6">
//                       {filteredPopupCourses.map((course, index) => (
//                         <CourseCard
//                           key={course._id || index}
//                           course={course}
//                           index={index}
//                           isGlobalTrending={false}
//                         />
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               </div>
//             </div>
//           )}
//         </div>
//       </div>
//     </>
//   );
// }


"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import api from "@/utlis/api.js";
import { X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import Script from "next/script";

// ═══════════════════════════════════════════════════════════
// THEME — change colors ONLY here
// ═══════════════════════════════════════════════════════════
const THEME = {
  "--cv-primary": "#1E3A8A", // headings, buttons, active pill
  "--cv-accent": "#F97316", // trending / featured / explore button
  "--cv-soft": "#EFF6FF", // logo circle, popup background
  "--cv-border": "#E5E7EB",
  "--cv-text": "#0F172A",
  "--cv-muted": "#64748B",
};

/* Other palettes (copy values above):
   Teal + Amber   → primary #0F766E, accent #F59E0B, soft #F0FDFA
   Purple + Pink  → primary #6D28D9, accent #EC4899, soft #F5F3FF
   Green + Gold   → primary #14532D, accent #CA8A04, soft #F0FDF4
*/

// ═══════════════════════════════════════════════════════════
// CACHE SYSTEM — localStorage + memory + ref
// ═══════════════════════════════════════════════════════════
const CACHE_KEY = "careervidya_courses_cache_v4";
const CACHE_TTL = 1000 * 60 * 30; // 30 minutes

let memoryCache = {
  all: null,
  byCategory: {},
  timestamp: 0,
};

if (typeof window !== "undefined") {
  try {
    const stored = localStorage.getItem(CACHE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Date.now() - parsed.timestamp < CACHE_TTL) {
        memoryCache = { all: null, byCategory: {}, ...parsed };
      } else {
        localStorage.removeItem(CACHE_KEY);
      }
    }
  } catch (e) {
    console.warn("Cache load failed:", e);
  }
}

const saveCache = () => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(memoryCache));
  } catch (e) {
    console.warn("Cache save failed:", e);
  }
};

// ═══════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════
const WORKING_SLUGS = [
  "btech-for-working-professional",
  "mtech-for-working-professionals",
  "diploma-for-working-professionals",
];

const priorityAfterTrending = [
  "1-year-online-mba",
  "online-mba-1",
  "bba-bachelor-of-business-administration",
  "online-mca",
  "online-bca-bachelor-of-computer-applications",
];

// ── Trending group: In "All Courses", ALL these get the 🔥 badge ──
const TRENDING_SLUGS = [
  // Working Professionals
  "btech-for-working-professional",
  "mtech-for-working-professionals",
  "diploma-for-working-professionals",
  // Priority Courses
  "1-year-online-mba",
  "online-mba-1",
  "online-mca",
  "online-bca-bachelor-of-computer-applications",
  "bba-bachelor-of-business-administration",
];

const sidebarItems = [
  { key: "All", title: "All Courses" },
  { key: "PG", title: "PG Courses" },
  { key: "UG", title: "UG Courses" },
  { key: "Diploma", title: "Diploma" },
  { key: "WorkingProfessional", title: "Working Professionals" },
  { key: "ExecutiveEducation", title: "Executive" },
];

const ROWS = 3;

const normalizeSlug = (s) => (s || "").toString().trim().toLowerCase();

// Fast lookup sets
const PRIORITY_SLUG_SET = new Set(priorityAfterTrending.map(normalizeSlug));
const TRENDING_SLUG_SET = new Set(TRENDING_SLUGS.map(normalizeSlug));
const WORKING_SLUG_SET = new Set(WORKING_SLUGS.map(normalizeSlug));

// ═══════════════════════════════════════════════════════════
// CARDS
// ═══════════════════════════════════════════════════════════

// Shared card shell: used by CourseCard and the static featured card
const CardShell = ({
  href,
  label,
  badge,
  highlighted,
  disabled,
  imageSrc,
  imageAlt,
  title,
  eager,
}) => {
  const tiltRef = useRef(null);

  // Cursor-follow spotlight + slight 3D tilt (desktop with a mouse only)
  const handleMove = (e) => {
    const el = tiltRef.current;
    if (
      !el ||
      !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches
    )
      return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
    el.style.transform = `perspective(700px) rotateX(${(0.5 - py) * 8}deg) rotateY(${(px - 0.5) * 8}deg)`;
  };
  const handleLeave = () => {
    if (tiltRef.current) tiltRef.current.style.transform = "";
  };

  return (
    <div
      ref={tiltRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative h-full w-full transition-transform duration-150 ease-out will-change-transform"
    >
      {badge && (
        <span
          className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap
          rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide
          text-white shadow md:text-[10px]"
          style={{ background: "var(--cv-accent)" }}
        >
          {badge}
        </span>
      )}

      <Link
        href={href}
        aria-label={label}
        className={`group relative flex h-full w-full flex-col items-center justify-between
        overflow-hidden rounded-xl border bg-white p-2 shadow-sm transition-all duration-200
        hover:-translate-y-1 hover:shadow-lg md:p-3
        focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2
        ${disabled ? "pointer-events-none opacity-70" : ""}`}
        style={{
          borderColor: highlighted ? "var(--cv-accent)" : "var(--cv-border)",
          borderWidth: highlighted ? 2 : 1,
          outlineColor: "var(--cv-primary)",
        }}
      >
        {/* Spotlight that follows the cursor */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(160px circle at var(--mx, 50%) var(--my, 50%), color-mix(in srgb, var(--cv-accent) 22%, transparent), transparent 70%)",
          }}
        />

        {/* Logo inside a soft circle */}
        <div
          className="relative mb-2 flex h-12 w-12 items-center justify-center rounded-full md:h-16 md:w-16"
          style={{ background: "var(--cv-soft)" }}
        >
          <Image
            src={imageSrc}
            alt={imageAlt}
            width={44}
            height={44}
            className="object-contain"
            loading={eager ? "eager" : "lazy"}
          />
        </div>

        {/* Title */}
        <h3
          className="relative mb-2 line-clamp-2 px-0.5 text-center text-[9px] font-semibold
          uppercase leading-tight md:text-xs"
          style={{ color: "var(--cv-primary)" }}
        >
          {title}
        </h3>

        {/* Button */}
        <span
          className="relative mt-auto w-full rounded-md bg-[var(--cv-primary)] py-1 text-center
          text-[8px] font-semibold uppercase text-white transition-colors duration-200
          group-hover:bg-[var(--cv-accent)] md:py-1.5 md:text-[11px]"
        >
          Know More →
        </span>
      </Link>
    </div>
  );
};

const CourseCard = ({ course, index, isGlobalTrending }) => (
  <CardShell
    href={`/course/${course.slug}`}
    label={`Learn more about ${course.name}`}
    badge={isGlobalTrending ? "🔥 Trending" : null}
    highlighted={isGlobalTrending}
    disabled={index >= 35}
    imageSrc={course.courseLogo?.url || "/placeholder.png"}
    imageAlt={`${course.name} Professional Online Course`}
    title={course.name}
    eager={index < 6}
  />
);

const StaticContinuingEducationCard = () => (
  <CardShell
    href="/continuing-education-programs"
    label="Continuing Education Programs for Working Professionals"
    badge="Featured"
    highlighted
    imageSrc="/images/continuing-education-programs.png"
    imageAlt="Continuing Education Programs"
    title="Continuing Education Programs (Working Professionals)"
    eager
  />
);

// Placeholder card shown while a category is loading
const SkeletonCard = () => (
  <div
    className="flex h-full min-h-[120px] w-full animate-pulse flex-col items-center rounded-xl border bg-white p-2 md:min-h-[150px] md:p-3"
    style={{ borderColor: "var(--cv-border)" }}
    aria-hidden="true"
  >
    <div
      className="mb-2 h-12 w-12 rounded-full md:h-16 md:w-16"
      style={{ background: "var(--cv-soft)" }}
    />
    <div className="mb-1 h-2 w-4/5 rounded" style={{ background: "var(--cv-border)" }} />
    <div className="mb-3 h-2 w-3/5 rounded" style={{ background: "var(--cv-border)" }} />
    <div className="mt-auto h-5 w-full rounded-md" style={{ background: "var(--cv-border)" }} />
  </div>
);

// ═══════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════
export default function CoursesClient({ initialCourses = [] }) {
  const [courses, setCourses] = useState(initialCourses);
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(false);

  const [popupLoading, setPopupLoading] = useState(false);
  const [popupError, setPopupError] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [popupSearch, setPopupSearch] = useState("");

  // Sliding highlight behind the active category pill
  const pillRefs = useRef({});
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });

  // Number of grid columns for the current screen (matches Tailwind classes below)
  const [cols, setCols] = useState(6);

  const fetchedCategoriesRef = useRef(new Set());
  const isFirstRun = useRef(true);

  // Detect columns: <768 → 3, <1024 → 4, else 6
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      setCols(w < 768 ? 3 : w < 1024 ? 4 : 6);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Move the highlight to the active pill (and bring it into view on mobile)
  useEffect(() => {
    const update = () => {
      const el = pillRefs.current[selectedCategory];
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
    };
    update();
    pillRefs.current[selectedCategory]?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [selectedCategory, cols]);

  // Popup: close on Escape + lock background scroll
  useEffect(() => {
    if (!isPopupOpen) return;
    const onKey = (e) => e.key === "Escape" && setIsPopupOpen(false);
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isPopupOpen]);

  // Fetch courses for the selected category (with cache)
  useEffect(() => {
    const now = Date.now();
    const cacheValid = memoryCache.timestamp && now - memoryCache.timestamp < CACHE_TTL;

    if (cacheValid) {
      if (selectedCategory === "All" && memoryCache.all) {
        setCourses(memoryCache.all);
        return;
      }
      if (selectedCategory !== "All" && memoryCache.byCategory[selectedCategory]) {
        setCourses(memoryCache.byCategory[selectedCategory]);
        return;
      }
    }

    if (fetchedCategoriesRef.current.has(selectedCategory)) {
      return;
    }
    fetchedCategoriesRef.current.add(selectedCategory);

    const isSilentInitialFetch =
      isFirstRun.current && selectedCategory === "All" && initialCourses.length > 0;
    isFirstRun.current = false;

    const fetchCourses = async () => {
      if (!isSilentInitialFetch) setLoading(true);

      try {
        const page = 1;
        const fetchLimit = 200;

        let url = `/api/v1/short?page=${page}&limit=${fetchLimit}`;
        if (selectedCategory !== "All" && selectedCategory !== "WorkingProfessional") {
          url = `/api/v1/short?category=${selectedCategory}&page=${page}&limit=${fetchLimit}`;
        }

        const res = await api.get(url);
        let fetchedData = res.data.courses || [];

        if (selectedCategory === "WorkingProfessional") {
          fetchedData = fetchedData.filter((c) =>
            WORKING_SLUGS.includes(normalizeSlug(c.slug))
          );
        }

        memoryCache.timestamp = Date.now();
        if (selectedCategory === "All") {
          memoryCache.all = fetchedData;
        } else {
          memoryCache.byCategory[selectedCategory] = fetchedData;
        }
        saveCache();

        setCourses(fetchedData);
      } catch (err) {
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, [selectedCategory, initialCourses]);

  // Load full catalog for the popup
  const fetchAllCourses = useCallback(async () => {
    if (allCourses.length > 0) return;

    setPopupLoading(true);
    setPopupError(false);

    try {
      let url = `/api/v1/short?limit=1000`;
      if (selectedCategory !== "All" && selectedCategory !== "WorkingProfessional") {
        url = `/api/v1/short?category=${selectedCategory}&limit=1000`;
      }

      const res = await api.get(url);
      let fetchedData = res.data.courses || [];

      if (selectedCategory === "WorkingProfessional") {
        fetchedData = fetchedData.filter((c) =>
          WORKING_SLUGS.includes(normalizeSlug(c.slug))
        );
      }

      setAllCourses(fetchedData);
    } catch (err) {
      console.error(err);
      setPopupError(true);
    } finally {
      setPopupLoading(false);
    }
  }, [selectedCategory, allCourses.length]);

  const handleCategoryChange = (key) => {
    setSelectedCategory(key);
    setAllCourses([]); // bug fix: popup must not show the previous category's courses
    setPopupError(false);
  };

  const sortedCourses = useMemo(() => {
    const all = [...courses];

    if (selectedCategory === "WorkingProfessional") {
      return all;
    }

    const workingProfCourses = [];
    WORKING_SLUGS.forEach((slug) => {
      const idx = all.findIndex((c) => normalizeSlug(c.slug) === normalizeSlug(slug));
      if (idx !== -1) {
        workingProfCourses.push(all[idx]);
        all.splice(idx, 1);
      }
    });

    const picked = [];
    priorityAfterTrending.forEach((slug) => {
      const idx = all.findIndex((c) => normalizeSlug(c.slug) === normalizeSlug(slug));
      if (idx !== -1) {
        picked.push(all[idx]);
        all.splice(idx, 1);
      }
    });

    const trending = all.slice(0, 3);

    const rest = [...all.slice(3)].sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return aTime - bTime;
    });

    const fullList = [...trending, ...rest];
    fullList.splice(3, 0, ...picked);
    fullList.unshift(...workingProfCourses);

    return fullList;
  }, [courses, selectedCategory]);

  // ── Display order: only for "All" ──
  // Working Professionals (B.Tech, M.Tech, Diploma) + 4 Trending courses
  // are grouped together at the very top so they form a continuous line.
  const displayCourses = useMemo(() => {
    if (selectedCategory !== "All") return sortedCourses;

    const topTrendingGroup = [];
    const restGroup = [];

    sortedCourses.forEach((c) => {
      const slug = normalizeSlug(c.slug);
      if (TRENDING_SLUG_SET.has(slug)) {
        topTrendingGroup.push(c);
      } else {
        restGroup.push(c);
      }
    });

    return [...topTrendingGroup, ...restGroup];
  }, [sortedCourses, selectedCategory]);

  const filteredPopupCourses = useMemo(() => {
    const q = popupSearch.trim().toLowerCase();
    if (!q) return allCourses;
    return allCourses.filter((c) => (c.name || "").toLowerCase().includes(q));
  }, [allCourses, popupSearch]);

  // 3 full rows: (cols × 3) slots, minus 1 for the static featured card
  const maxApiCoursesLimit = cols * ROWS - 1;
  const visibleCourses = displayCourses.slice(0, maxApiCoursesLimit);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Job-Oriented Professional Courses",
    description: "Browse PG, UG, Executive,  online courses at CareerVidya",
    numberOfItems: visibleCourses.length,
    itemListElement: visibleCourses.map((course, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Course",
        name: course.name,
        url: `https://careervidya.in/course/${course.slug}`,
        image: course.courseLogo?.url || "",
        provider: {
          "@type": "Organization",
          name: "CareerVidya",
        },
      },
    })),
  };

  return (
    <>
      <Script
        id="courses-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="w-full bg-white" style={THEME}>
        <style>{`
          @keyframes cv-fade { from { opacity: 0 } to { opacity: 1 } }
          @keyframes cv-pop { from { opacity: 0; transform: translateY(12px) scale(.98) } to { opacity: 1; transform: none } }
          .cv-fade { animation: cv-fade .35s ease-out }
          .cv-pop { animation: cv-pop .25s ease-out }
          @media (prefers-reduced-motion: reduce) { .cv-fade, .cv-pop { animation: none } }
        `}</style>
        <div className="mx-auto max-w-7xl px-2 py-6 md:px-6 md:py-10">
          {/* HEADER */}
          <header className="mb-6 text-center md:mb-10">
            <h2
              className="text-xl font-bold uppercase md:text-3xl"
              style={{ color: "var(--cv-primary)" }}
            >
              Find the Right Course for Your Career
            </h2>
            <p
              className="mt-1 text-[10px] italic md:text-sm"
              style={{ color: "var(--cv-muted)" }}
            >
              Empowering your future with CareerVidya
            </p>
            <div
              className="mx-auto mt-3 h-1 w-14 rounded-full"
              style={{ background: "var(--cv-accent)" }}
            />
          </header>

          {/* CATEGORY NAV */}
          <nav aria-label="Course categories" className="mb-6">
            <div className="scrollbar-hide flex overflow-x-auto pb-3 lg:justify-center">
              <div className="relative flex w-max gap-2">
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-full rounded-full transition-[left,width] duration-300 ease-out motion-reduce:transition-none"
                  style={{
                    left: pill.left,
                    width: pill.width,
                    background: "var(--cv-primary)",
                    opacity: pill.ready ? 1 : 0,
                  }}
                />
                {sidebarItems.map((item) => {
                  const isActive = selectedCategory === item.key;
                  return (
                    <button
                      key={item.key}
                      ref={(el) => (pillRefs.current[item.key] = el)}
                      onClick={() => handleCategoryChange(item.key)}
                      aria-pressed={isActive}
                      className="relative z-10 cursor-pointer whitespace-nowrap rounded-full border-2 px-4 py-1.5
                      text-[10px] font-semibold transition-colors duration-300 md:text-xs"
                      style={{
                        background: isActive ? "transparent" : "#ffffff",
                        color: isActive ? "#ffffff" : "var(--cv-text)",
                        borderColor: isActive ? "var(--cv-primary)" : "var(--cv-border)",
                      }}
                    >
                      {item.title}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>

          <main className="flex flex-col items-center">
            {/* Exactly 3 rows grid */}
            <div
              key={selectedCategory}
              className="cv-fade grid w-full grid-cols-3 gap-x-2 gap-y-4 md:grid-cols-4 md:gap-x-6 md:gap-y-7 lg:grid-cols-6"
            >
              <StaticContinuingEducationCard />

              {loading
                ? Array.from({ length: maxApiCoursesLimit }).map((_, i) => (
                    <SkeletonCard key={i} />
                  ))
                : visibleCourses.map((course, index) => {
                // ── Trending badge: Working Prof + Priority Courses ──
                const isGlobalTrending =
                  selectedCategory === "All" &&
                  TRENDING_SLUG_SET.has(normalizeSlug(course.slug));

                return (
                  <CourseCard
                    key={course._id || index}
                    course={course}
                    index={index}
                    isGlobalTrending={isGlobalTrending}
                  />
                );
              })}
            </div>

            {/* EXPLORE FULL CATALOG BUTTON */}
            {!loading && selectedCategory !== "WorkingProfessional" && (
              <button
                onClick={() => {
                  setPopupSearch("");
                  setIsPopupOpen(true);
                  fetchAllCourses();
                }}
                className="mt-8 cursor-pointer rounded-lg px-8 py-2.5 text-[10px] font-semibold
                uppercase text-white shadow-md transition-all duration-200
                hover:-translate-y-0.5 hover:shadow-lg md:text-sm"
                style={{
                  background:
                    "linear-gradient(180deg, var(--cv-accent), color-mix(in srgb, var(--cv-accent) 70%, black))",
                }}
              >
                Explore Full Catalog
              </button>
            )}
          </main>

          {/* POPUP */}
          {isPopupOpen && (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center p-2"
              role="dialog"
              aria-modal="true"
              aria-label="Full Course Catalog"
            >
              <div
                className="cv-fade absolute inset-0 bg-black/70"
                onClick={() => setIsPopupOpen(false)}
              />

              <div className="cv-pop relative flex max-h-[85vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-white">
                <div
                  className="flex justify-between p-4"
                  style={{ borderBottom: "1px solid var(--cv-border)" }}
                >
                  <h2 className="font-bold uppercase" style={{ color: "var(--cv-primary)" }}>
                    {selectedCategory} Programs
                  </h2>

                  <button onClick={() => setIsPopupOpen(false)} aria-label="Close catalog">
                    <X className="h-6 w-6" />
                  </button>
                </div>

                <div
                  className="px-4 pb-2 pt-3"
                  style={{ background: "var(--cv-soft)" }}
                >
                  <input
                    type="search"
                    value={popupSearch}
                    onChange={(e) => setPopupSearch(e.target.value)}
                    placeholder="Search courses..."
                    aria-label="Search courses"
                    className="w-full rounded-lg border bg-white px-3 py-2 text-xs outline-none focus:ring-2 md:text-sm"
                    style={{
                      borderColor: "var(--cv-border)",
                      "--tw-ring-color": "var(--cv-primary)",
                    }}
                  />
                  {!popupLoading && !popupError && allCourses.length > 0 && (
                    <p className="mt-2 text-[10px] md:text-xs" style={{ color: "var(--cv-muted)" }}>
                      {filteredPopupCourses.length} courses
                    </p>
                  )}
                </div>

                <div
                  className="flex-1 overflow-y-auto px-4 pb-4 pt-2"
                  style={{ background: "var(--cv-soft)" }}
                >
                  {popupLoading && (
                    <div
                      className="py-10 text-center font-semibold"
                      style={{ color: "var(--cv-primary)" }}
                    >
                      Loading courses...
                    </div>
                  )}

                  {!popupLoading && popupError && (
                    <div className="py-10 text-center font-semibold text-red-600">
                      Couldn't load courses. Please try again.
                    </div>
                  )}

                  {!popupLoading && !popupError && filteredPopupCourses.length === 0 && (
                    <div className="py-10 text-center text-sm" style={{ color: "var(--cv-muted)" }}>
                      No course found. Try a different keyword.
                    </div>
                  )}

                  {!popupLoading && !popupError && (
                    <div className="grid grid-cols-3 gap-x-3 gap-y-5 md:grid-cols-4 lg:grid-cols-6">
                      {filteredPopupCourses.map((course, index) => (
                        <CourseCard
                          key={course._id || index}
                          course={course}
                          index={index}
                          isGlobalTrending={false}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}