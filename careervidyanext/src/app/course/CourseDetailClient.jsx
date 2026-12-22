"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useIsGuest } from "@/features/auth/GuestOnly.jsx";

import Header from "@/app/layout/Header.jsx";
import Footer from "@/app/layout/Footer.jsx";
import { startCourseView, endCourseView } from "@/lib/analytics.js";

import Detailsignup from "@/app/course/Detailsignup.jsx";
import Getintuch from "@/app/components/getintuch.jsx";
import Offerdcourse from "@/app/course/Offerdcourse.jsx";
import OnlineCourseEligibility from "@/app/course/OnlineCourseEligibility.jsx";
import FeeStructure from "@/app/course/FeeStructure.jsx";
import CourseWorthIt from "@/app/course/CourseWorthIt.jsx";
import JobOpportunities from "@/app/course/JobOpportunities.jsx";
import TopRecruiters from "@/app/course/TopRecruiters.jsx";
import CourseKeyHighlights from "@/app/course/CourseKeyHighlights.jsx";
import CourseOverview from "@/app/course/CourseOverview.jsx";
import DiscountPopup from "@/app/components/DiscountPopup";
import Studentimageslider from "@/app/components/Studentimageslider.jsx";
import Careervidyabenifit from "@/app/course/Careervidyabenifit.jsx";
import CourseFAQ from "@/app/course/CourseFAQ.jsx";
import AdmissionProcess from "@/app/course/AdmissionProcess.jsx";
import SpecializationDetails from "@/app/course/SpecializationDetails.jsx";
import CourseTestimonials from "@/app/course/CourseTestimonials.jsx";
import PlacementSupport from "@/app/course/PlacementSupport.jsx";
import CourseStickyNav from "@/app/course/CourseStickyNav.jsx";
import Breadcrumbs from "@/components/seo/Breadcrumbs.jsx";
import { absoluteUrl } from "@/lib/seo";
import Link from "next/link";
import UniversityFinder from "@/features/catalog/components/UniversityFinder.jsx";
import CouponStrip from "@/features/catalog/components/CouponStrip.jsx";
import RelatedBlogs from "@/features/catalog/components/RelatedBlogs.jsx";
import { CourseCard } from "@/features/catalog/components/Cards.jsx";
import { Section } from "@/features/catalog/components/sections/SectionRenderer.jsx";
import { hiddenBlocks, slotSections } from "@/features/catalog/blocks.js";

// ============================================================
// HELPERS
// ============================================================

function decodeHtmlEntities(value) {
  if (typeof value !== "string") return value;

  let result = value;

  for (let i = 0; i < 3; i++) {
    const decoded = result.replace(
      /&(#x?[0-9a-f]+|nbsp|amp|lt|gt|quot|apos|#39|#160);/gi,
      (match, entity) => {
        const lower = entity.toLowerCase();

        if (lower === "nbsp" || lower === "#160") return " ";
        if (lower === "amp") return "&";
        if (lower === "lt") return "<";
        if (lower === "gt") return ">";
        if (lower === "quot") return '"';
        if (lower === "apos" || lower === "#39") return "'";

        if (lower.startsWith("#x")) {
          const code = parseInt(lower.substring(2), 16);
          if (!Number.isNaN(code)) return String.fromCodePoint(code);
        }

        if (lower.startsWith("#")) {
          const code = parseInt(lower.substring(1), 10);
          if (!Number.isNaN(code)) return String.fromCodePoint(code);
        }

        return match;
      }
    );

    if (decoded === result) break;
    result = decoded;
  }

  return result;
}

function normalizeRichText(value) {
  if (value === null || value === undefined) return "";
  if (typeof value !== "string") return value;

  let text = value;

  text = decodeHtmlEntities(text);

  text = text
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<\/div>\s*<div[^>]*>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<\/li>/gi, "\n")
    .replace(/<\/td>\s*<td[^>]*>/gi, " | ")
    .replace(/<\/th>\s*<th[^>]*>/gi, " | ")
    .replace(/<\/tr>/gi, "\n");

  text = text.replace(/<[^>]*>/g, "");
  text = decodeHtmlEntities(text);
  text = text.replace(/\u00a0/g, " ");

  text = text
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return text;
}

function normalizeOverview(overview) {
  if (!Array.isArray(overview)) return overview;

  return overview.map((item) => {
    if (!item || typeof item !== "object") return item;

    return {
      ...item,
      heading:
        typeof item.heading === "string"
          ? normalizeRichText(item.heading)
          : item.heading,
      subHeading:
        typeof item.subHeading === "string"
          ? normalizeRichText(item.subHeading)
          : item.subHeading,
      description:
        typeof item.description === "string"
          ? normalizeRichText(item.description)
          : item.description,
      subDescription:
        typeof item.subDescription === "string"
          ? normalizeRichText(item.subDescription)
          : item.subDescription,
    };
  });
}

function normalizeWhyChooseUs(data) {
  if (!Array.isArray(data)) return data;

  return data.map((item) => {
    if (!item || typeof item !== "object") return item;

    return {
      ...item,
      description:
        typeof item.description === "string"
          ? normalizeRichText(item.description)
          : item.description,
      heading:
        typeof item.heading === "string"
          ? normalizeRichText(item.heading)
          : item.heading,
      subHeading:
        typeof item.subHeading === "string"
          ? normalizeRichText(item.subHeading)
          : item.subHeading,
    };
  });
}

// ============================================================
// JSON-LD BUILDER
// ============================================================

function buildCourseJsonLd(course, faqs) {
  const base = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course?.name,
    description:
      course?.metaDescription ||
      course?.overview?.[0]?.description?.replace(/<[^>]*>/g, "") ||
      course?.name,
    provider: {
      "@type": "Organization",
      name: "CareerVidya",
      url: absoluteUrl("/"),
    },
    url: absoluteUrl(`/course/${course?.slug}`),
  };

  if (course?.image) base.image = course.image;

  if (course?.feeStructureSidebar?.[0]?.amount) {
    base.offers = {
      "@type": "Offer",
      category: "Paid",
      priceCurrency: "INR",
      price: course.feeStructureSidebar[0].amount,
      availability: "https://schema.org/InStock",
    };
  }

  const graph = [base];

  // FAQPage schema
  if (Array.isArray(faqs) && faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs
        .filter((f) => f?.question && f?.answer)
        .map((f) => ({
          "@type": "Question",
          name: typeof f.question === "string" ? f.question.replace(/<[^>]*>/g, "") : f.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: typeof f.answer === "string" ? f.answer.replace(/<[^>]*>/g, "") : f.answer,
          },
        })),
    });
  }


  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

// ============================================================
// MAIN
// ============================================================

export default function CourseDetailClient({ course, graph }) {
  // Admin page builder: hidden built-in blocks + custom sections placed between them.
  const hidden = hiddenBlocks(course?.layout);
  const slots = slotSections(course?.sections || [], course?.layout || [], "faq");
  // Specialization name → its own page (from the connected catalog).
  const specUrl = new Map((graph?.specializations || []).map((s) => [String(s.name).trim().toLowerCase(), s.url]));
  // ==========================================================
  // STATE
  // ==========================================================

  const [activeTab, setActiveTab] = useState("all");
  const isLoggedIn = !useIsGuest();

  // ==========================================================
  // LOGIN CHECK
  // ==========================================================


  // ==========================================================
  // COURSE ANALYTICS
  // ==========================================================

  useEffect(() => {
    startCourseView({
      courseId: course?._id,
      courseSlug: course?.slug,
    });

    return () => endCourseView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?._id]);

  // ==========================================================
  // TAB SCROLL
  // ==========================================================

  useEffect(() => {
    if (activeTab !== "all") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [activeTab]);

  // ==========================================================
  // SIGNUP SKIP COURSES
  // ==========================================================

  const skipDetailSignupSlugs = [
    "mtech-master-of-technology",
    "btech-bachelors-of-technology",
    "1-year-online-mba",
  ];

  // ==========================================================
  // NORMALIZED DATA
  // ==========================================================

  const normalizedOverview = normalizeOverview(course?.overview);
  const normalizedWhyChooseUs = normalizeWhyChooseUs(course?.whyChooseUs);

  const safeCourse = {
    ...course,
    overview: normalizedOverview,
    whyChooseUs: normalizedWhyChooseUs,
  };

  // ==========================================================
  // FAQ
  // ==========================================================

  const safeFaqs = Array.isArray(course?.faqs)
    ? course.faqs
    : Array.isArray(course?.FAQ)
    ? course.FAQ
    : Array.isArray(course?.faq)
    ? course.faq
    : [];

  // ==========================================================
  // JSON-LD
  // ==========================================================

  const jsonLd = buildCourseJsonLd(course, safeFaqs);

  // ==========================================================
  // NAV SECTIONS
  // ==========================================================

  const navSections = [
    { id: "overview", label: "Overview", show: normalizedOverview?.length > 0 },
    { id: "why-choose", label: "Why Choose", show: normalizedWhyChooseUs?.length > 0 },
    { id: "universities", label: "Universities", show: (graph?.universities?.length || course?.universities?.length) > 0 },
    { id: "admission", label: "Admission", show: course?.admissionProcess?.length > 0 },
    { id: "syllabus", label: "Syllabus", show: course?.syllabus?.length > 0 },
    {
      id: "specializations",
      label: "Specializations",
      show:
        course?.specializations?.length > 0 ||
        course?.specializationDetails?.length > 0,
    },
    { id: "offered-courses", label: "Programs", show: course?.offeredCourses?.length > 0 },
    { id: "eligibility", label: "Eligibility", show: course?.onlineEligibility?.length > 0 },
    {
      id: "fees",
      label: "Fees",
      show:
        course?.feeStructureSidebar?.length > 0 ||
        course?.detailedFees?.length > 0 ||
        course?.emiOptions?.enabled ||
        course?.scholarships?.length > 0,
    },
    { id: "jobs", label: "Careers", show: course?.jobOpportunities?.length > 0 },
    { id: "placement", label: "Placement", show: !!course?.placementSupport },
    { id: "testimonials", label: "Testimonials", show: course?.courseTestimonials?.length > 0 },
    { id: "faq", label: "FAQs", show: safeFaqs.length > 0 },
  ].filter((s) => s.show);

  // ==========================================================
  // SHOW SECTION
  // ==========================================================

  const showSection = (id) => !hidden.has(id) && (activeTab === "all" || activeTab === id);
  const slot = (key) => (activeTab === "all" && slots[key]?.length ? slots[key].map((sec) => <Section key={sec.id} section={sec} />) : null);

  // ==========================================================
  // SHOW DETAILS SIGNUP
  // ==========================================================

  const shouldShowDetailSignup =
    activeTab === "all" &&
    !isLoggedIn &&
    !skipDetailSignupSlugs.includes(course?.slug);

  // ==========================================================
  // RETURN
  // ==========================================================

  return (
    <>
      {/* ======================================================
          JSON-LD SCHEMA (Course + FAQ + Breadcrumb)
      ====================================================== */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ======================================================
          HEADER
      ====================================================== */}

      <Header />

      {/* ======================================================
          STICKY COURSE NAVIGATION
      ====================================================== */}

      <CourseStickyNav
        sections={navSections}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* ======================================================
          GLOBAL COURSE CONTENT STYLES
      ====================================================== */}

      <style jsx global>{`
        .course-content-safe {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          word-break: break-word;
          white-space: normal;
        }

        .course-content-safe img {
          max-width: 100%;
          height: auto;
        }
      `}</style>

      {/* ======================================================
          MAIN
      ====================================================== */}

      <main className="min-h-screen bg-white">
        {/* ====================================================
            BREADCRUMBS (SEO + UX)
        ==================================================== */}

        <div className="mx-auto w-full max-w-[1800px] px-4 pt-3 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { name: "Courses", path: "/course" },
              { name: course?.name, path: `/course/${course?.slug}` },
            ]}
          />
          <h1 className="mt-2 text-xl font-extrabold leading-tight text-[var(--cv-primary)] sm:text-2xl md:text-3xl">
            {course?.name}
          </h1>
        </div>

        {/* ====================================================
            COMMON COURSE CONTAINER
        ==================================================== */}

        <div className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* ==================================================
              DETAIL SIGNUP
              ================================================== */}

          {shouldShowDetailSignup && <Detailsignup />}

          {slot("start")}
          {/* ==================================================
              1. OVERVIEW
              ================================================== */}

          {showSection("overview") && normalizedOverview?.length > 0 && (
            <div id="overview" className="course-content-safe w-full">
              <CourseOverview course={safeCourse} />
            </div>
          )}

          {slot("overview")}
          {/* ==================================================
              2. WHY CHOOSE US
              ================================================== */}

{showSection("why-choose") && normalizedWhyChooseUs?.length > 0 && (
  <section
    id="why-choose"
    className="w-full overflow-hidden bg-white py-4 sm:py-6"
  >
    {/* SAME CONTAINER AS COURSE OVERVIEW */}
    <div className="w-full px-3 sm:px-5 lg:px-10">
      <div className="w-full rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7 md:p-9">

        {/* SECTION HEADING */}
        <header className="mb-6">
          <h2 className="text-xl font-bold leading-tight text-[var(--cv-primary)] sm:text-2xl md:text-[28px]">
            Why Choose {course?.name || "This Course"}?
          </h2>

          <div
            aria-hidden="true"
            className="mt-3 h-1 w-16 rounded-full bg-[var(--cv-accent)]"
          />
        </header>

        {/* WHY CHOOSE CONTENT */}
        <div className="space-y-7">
          {normalizedWhyChooseUs.map((item, i) => (
            <article key={i} className="w-full min-w-0">

              {/* ITEM HEADING */}
              {item?.heading && (
                <h3 className="mb-3 text-lg font-bold leading-snug text-[#111827] sm:text-xl">
                  {normalizeRichText(item.heading)}
                </h3>
              )}

              {/* TEXT + IMAGE */}
              <div
                className={`flex min-w-0 flex-col items-start gap-4 lg:flex-row lg:items-center lg:gap-6 ${
                  i % 2 !== 0 ? "lg:flex-row-reverse" : ""
                }`}
              >
                {/* DESCRIPTION - 65% */}
                <div className="w-full min-w-0 lg:w-[65%] lg:flex-none">
                  {item?.description && (
                    <p className="course-content-safe text-sm font-normal leading-7 text-[#111827] sm:text-base sm:leading-8 md:text-[16px]">
                      {item.description}
                    </p>
                  )}
                </div>

                {/* IMAGE - 35% */}
                <div className="w-full min-w-0 lg:w-[35%] lg:flex-none">
                  <div className="relative h-[180px] w-full overflow-hidden rounded-xl border border-gray-200 bg-[#F8FAFC] sm:h-[220px] md:h-[250px]">
                    {item?.image?.url ? (
                      <Image
                        src={item.image.url}
                        alt={
                          item?.heading
                            ? `${normalizeRichText(item.heading)} - ${
                                course?.name || "Course"
                              }`
                            : `Why choose ${
                                course?.name || "this course"
                              }`
                        }
                        fill
                        sizes="(min-width: 1024px) 35vw, 100vw"
                        className="object-contain p-2"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center p-4 text-center">
                        <p className="text-sm font-medium text-gray-500">
                          Image coming soon
                        </p>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </article>
          ))}
        </div>

      </div>
    </div>
  </section>
)}

          {slot("why-choose")}
          {/* ==================================================
              3. UNIVERSITIES
              ================================================== */}

          {showSection("universities") && (graph?.universities?.length || course?.universities?.length) > 0 && (
            <div className="-mx-4 sm:-mx-6 lg:-mx-8">
              <UniversityFinder
                id="universities"
                course={course?.slug}
                title={`Universities offering ${course?.name}`}
                subtitle="Compare fees, approvals and duration"
              />
            </div>
          )}

          {/* ==================================================
              SECOND DETAIL SIGNUP (REMOVED — was duplicate)
              ================================================== */}

          {slot("universities")}
          {/* ==================================================
              5. KEY HIGHLIGHTS
              ================================================== */}

          {showSection("key-highlights") && course?.keyHighlights?.length > 0 && (
            <div id="key-highlights">
              <CourseKeyHighlights course={safeCourse} />
            </div>
          )}

          {slot("key-highlights")}
          {/* ==================================================
              6. ADMISSION PROCESS
              ================================================== */}

          {showSection("admission") && course?.admissionProcess?.length > 0 && (
            <div id="admission">
              <AdmissionProcess
                steps={course.admissionProcess}
                courseTitle={course?.name}
              />
            </div>
          )}

          {slot("admission")}
          {/* ==================================================
              7. SYLLABUS
              ================================================== */}

        {showSection("syllabus") && course?.syllabus?.length > 0 && (
  <section
    id="syllabus"
    className="w-full bg-white py-8 md:py-10"
  >
    <div className="max-w-[1800px] lg:w-[90%] mx-auto px-4 sm:px-6">
      {/* ═══════════════════════════════════════════
          HEADER
      ═══════════════════════════════════════════ */}
      <header className="text-center mb-8 md:mb-10">
        <span
          className="inline-block text-[10px] sm:text-xs font-semibold tracking-[0.25em] uppercase mb-2"
          style={{ color: "var(--cv-accent)" }}
        >
          Curriculum
        </span>

        <h2
          className="text-2xl sm:text-3xl md:text-3xl font-bold leading-tight mb-3"
          style={{ color: "var(--cv-primary)" }}
        >
          Course Subjects / Syllabus
        </h2>

        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-2"
        >
          <span
            className="w-10 h-[2px] rounded-full"
            style={{ background: "var(--cv-neutral-border)" }}
          />
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: "var(--cv-accent)" }}
          />
          <span
            className="w-10 h-[2px] rounded-full"
            style={{ background: "var(--cv-neutral-border)" }}
          />
        </div>

        <p
          className="text-sm md:text-base max-w-2xl mx-auto mt-3 px-4"
          style={{ color: "var(--cv-neutral-dark)" }}
        >
          Complete semester-wise breakdown of the {course?.name} curriculum.
        </p>
      </header>

      {/* ═══════════════════════════════════════════
          SEMESTER CARDS GRID
      ═══════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
        {course.syllabus.map((sem, index) => {
          if (!sem) return null;

          const subjects = Array.isArray(sem.subjects) ? sem.subjects : [];

          return (
            <div
              key={index}
              className="group rounded-xl transition-all duration-300 overflow-hidden"
              style={{
                background: "#fff",
                border: "1px solid var(--cv-neutral-border)",
                boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--cv-primary)";
                e.currentTarget.style.boxShadow =
                  "0 10px 24px rgba(30, 58, 138, 0.1)";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--cv-neutral-border)";
                e.currentTarget.style.boxShadow =
                  "0 2px 8px rgba(15, 23, 42, 0.04)";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              {/* ═══════════════════════════════════════
                  SEMESTER HEADER
              ═══════════════════════════════════════ */}
              <div
                className="flex items-center gap-3 px-4 py-3"
                style={{
                  background: "var(--cv-primary-light)",
                  borderBottom: "1px solid var(--cv-neutral-border)",
                }}
              >
                {/* Number badge */}
                <span
                  className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{
                    background: "var(--cv-primary)",
                    color: "#fff",
                  }}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>

                {/* Semester name */}
                <h3
                  className="text-sm sm:text-base font-bold leading-tight"
                  style={{ color: "var(--cv-primary)" }}
                >
                  {sem.semester || `Semester ${index + 1}`}
                </h3>

                {/* Subject count */}
                {subjects.length > 0 && (
                  <span
                    className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: "#fff",
                      color: "var(--cv-neutral-mid)",
                      border: "1px solid var(--cv-neutral-border)",
                    }}
                  >
                    {subjects.length}{" "}
                    {subjects.length === 1 ? "Subject" : "Subjects"}
                  </span>
                )}
              </div>

              {/* ═══════════════════════════════════════
                  SUBJECTS LIST
              ═══════════════════════════════════════ */}
              <div className="p-4">
                {subjects.length > 0 ? (
                  <ul className="space-y-2 list-none p-0 m-0">
                    {subjects.map((sub, j) => {
                      const text =
                        typeof sub === "string"
                          ? normalizeRichText(sub)
                          : sub?.name || sub?.title || String(sub);

                      if (!text) return null;

                      return (
                        <li
                          key={j}
                          className="flex items-start gap-2.5 text-[13px] md:text-sm leading-relaxed"
                          style={{ color: "var(--cv-neutral-dark)" }}
                        >
                          {/* Bullet */}
                          <span
                            aria-hidden="true"
                            className="flex-shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full"
                            style={{ background: "var(--cv-accent)" }}
                          />

                          <span className="break-words flex-1">{text}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p
                    className="text-xs italic text-center py-3"
                    style={{ color: "var(--cv-neutral-mid)" }}
                  >
                    Subjects will be updated soon
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ═══════════════════════════════════════════
          FOOTER NOTE
      ═══════════════════════════════════════════ */}
      <div className="mt-6 text-center">
        <p
          className="text-[11px] italic"
          style={{ color: "var(--cv-neutral-mid)" }}
        >
          * Syllabus is indicative and subject to change as per university
          guidelines.
        </p>
      </div>
    </div>
  </section>
)}
          {slot("syllabus")}
          {/* ==================================================
              8. SPECIALIZATIONS
              ================================================== */}

         {showSection("specializations") && (
  <div id="specializations">
    {Array.isArray(course?.specializations) &&
      course.specializations.length > 0 && (
        <section className="w-full py-8 md:py-10 bg-white">
          {/* ✅ CONTAINER */}
          <div className="max-w-[1800px] lg:w-[90%] mx-auto px-4 sm:px-6">
            <h2 className="text-2xl font-bold mb-6 md:mb-8 text-[#002147]">
              Top Specializations for {course?.name}
            </h2>

            {/* ✅ Max 4 columns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {course.specializations.map((sp, i) => {
                const url = typeof sp === "string" ? specUrl.get(sp.trim().toLowerCase()) : null;
                const Box = url ? Link : "div";
                return (
                <Box
                  key={i}
                  {...(url && { href: url })}
                  className="flex items-center justify-between gap-3 bg-white p-4 rounded-xl shadow-sm border border-gray-200 hover:shadow-lg hover:border-[#1E90FF] transition-all"
                >
                  {/* Name — 2 lines tak */}
                  <p className="text-gray-900 font-bold text-sm md:text-base leading-snug break-words line-clamp-2 flex-1 min-w-0">
                    {typeof sp === "string" ? normalizeRichText(sp) : sp}
                  </p>

                  {/* Arrow — same row, right side */}
                  <span className="flex-shrink-0 w-9 h-9 min-w-[36px] bg-[#1E90FF] text-white rounded-full flex justify-center items-center shadow-md" aria-hidden="true">
                    →
                  </span>
                </Box>
                );
              })}
            </div>
          </div>
        </section>
      )}

    {course?.specializationDetails?.length > 0 && (
      <SpecializationDetails
        specializations={course.specializationDetails}
        courseTitle={course?.name}
      />
    )}
  </div>
)}

          {slot("specializations")}
          {/* ==================================================
              9. OFFERED COURSES
              ================================================== */}

          {showSection("offered-courses") && (
            <div id="offered-courses">
              <Offerdcourse
                offeredCourses={course?.offeredCourses}
                courseName={course?.name}
              />
            </div>
          )}

          {slot("offered-courses")}
          {/* ==================================================
              10. CAREER VIDYA BENEFITS
              ================================================== */}

          {activeTab === "all" && !hidden.has("benefits") && course?.Careervidyabenifit?.length > 0 && (
            <Careervidyabenifit
              courseBenifit={course.Careervidyabenifit}
              courseTitle={course?.name}
            />
          )}

          {slot("benefits")}
          {/* ==================================================
              11. ONLINE ELIGIBILITY
              ================================================== */}

          {showSection("eligibility") && course?.onlineEligibility?.length > 0 && (
            <div id="eligibility">
              <OnlineCourseEligibility
                onlineEligibility={course.onlineEligibility}
                courseTitle={course?.name}
              />
            </div>
          )}

          {slot("eligibility")}
          {/* ==================================================
              12. FEE STRUCTURE
              ================================================== */}

          {showSection("fees") &&
            (course?.feeStructureSidebar?.length > 0 ||
              course?.detailedFees?.length > 0 ||
              course?.emiOptions?.enabled ||
              course?.scholarships?.length > 0) && (
              <div id="fees">
                <FeeStructure
                  courseTitle={course?.name}
                  feeStructureSidebar={course.feeStructureSidebar}
                  detailedFees={course.detailedFees}
                  emiOptions={course.emiOptions}
                  scholarships={course.scholarships}
                />
              </div>
            )}

          {slot("fees")}
          {/* ==================================================
              13. WORTH IT
              ================================================== */}

          {showSection("worth-it") && course?.onlineCourseWorthIt && (
            <CourseWorthIt
              onlineCourseWorthIt={course.onlineCourseWorthIt}
              courseTitle={course?.name}
            />
          )}

          {slot("worth-it")}
          {/* ==================================================
              14. JOBS
              ================================================== */}

          {showSection("jobs") && course?.jobOpportunities?.length > 0 && (
            <div id="jobs">
              <JobOpportunities
                jobOpportunities={course.jobOpportunities}
                courseTitle={course?.name}
              />
            </div>
          )}

          {slot("jobs")}
          {/* ==================================================
              15. RECRUITERS
              ================================================== */}

          {showSection("recruiters") && course?.topRecruiters?.length > 0 && (
            <TopRecruiters
              topRecruiters={course.topRecruiters}
              courseTitle={course?.name}
            />
          )}

          {slot("recruiters")}
          {/* ==================================================
              16. PLACEMENT
              ================================================== */}

          {showSection("placement") && course?.placementSupport && (
            <div id="placement">
              <PlacementSupport
                placementSupport={course.placementSupport}
                courseTitle={course?.name}
              />
            </div>
          )}

          {slot("placement")}
          {/* ==================================================
              17. TESTIMONIALS
              ================================================== */}

          {showSection("testimonials") && course?.courseTestimonials?.length > 0 && (
            <div id="testimonials">
              <CourseTestimonials
                testimonials={course.courseTestimonials}
                courseTitle={course?.name}
              />
            </div>
          )}

          {slot("testimonials")}
          {/* ==================================================
              18. FAQ
              ================================================== */}

          {showSection("faq") && safeFaqs.length > 0 && (
            <div id="faq">
              <CourseFAQ faqs={safeFaqs} courseTitle={course?.name} />
            </div>
          )}
          {slot("faq")}
        </div>

        {/* Connected catalog: coupons, articles and similar courses for this course. */}
        {activeTab === "all" && (
          <>
            {!hidden.has("coupons") && <CouponStrip coupons={graph?.coupons} title={`Coupons for ${course?.name}`} />}
            {slot("coupons")}
            {!hidden.has("blogs") && <RelatedBlogs blogs={graph?.blogs} title={`Articles about ${course?.name}`} />}
            {slot("blogs")}
            {!hidden.has("similar") && graph?.similarCourses?.length > 0 && (
              <section aria-labelledby="similar-courses" className="mx-auto my-8 w-full max-w-[1400px] px-5 lg:w-[90%]">
                <h2 id="similar-courses" className="mb-3 text-xl font-bold text-slate-900">
                  {graph.domain ? <>More <Link href={`/explore/${graph.domain.slug}`} className="text-[var(--cv-primary)] hover:underline">{graph.domain.name}</Link> courses</> : "Similar courses"}
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {graph.similarCourses.map((c) => <li key={c.slug}><CourseCard c={c} /></li>)}
                </ul>
              </section>
            )}
            {slot("similar")}
            {slot("end")}
          </>
        )}
      </main>

      {/* ======================================================
          OUTSIDE COURSE CONTAINER
      ====================================================== */}

      <Studentimageslider />
      <Getintuch />
      <Footer />
      <DiscountPopup />
    </>
  );
}