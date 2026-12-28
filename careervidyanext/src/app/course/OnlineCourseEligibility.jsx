"use client";

import { useAuthDialog } from "@/features/auth";
import { bulletsToHtml } from "@/components/ui/Points.jsx";
import { useIsGuest } from "@/features/auth/GuestOnly.jsx";

/* ═══════════════════════════════════════════════
   LOGIN CHECK
═══════════════════════════════════════════════ */

export default function OnlineCourseEligibility({
  onlineEligibility,
  courseTitle,
  whoShouldPursue,
}) {
  const { openAuth } = useAuthDialog();
  const loggedIn = !useIsGuest();

  /* LOGIN STATE — Live update */

  if (!onlineEligibility || onlineEligibility.length === 0) {
    return null;
  }

  /* DETECT WHO SHOULD PURSUE */
  const isWhoShouldPursue = (item) =>
    item?.heading?.toLowerCase().includes("who should");

  const eligibilityItems = onlineEligibility.filter(
    (item) => !isWhoShouldPursue(item)
  );

  const whoShouldPursueItem =
    onlineEligibility.find(isWhoShouldPursue) || whoShouldPursue;

  /* SEO SCHEMA */
  const schema = {
    "@context": "https://schema.org",
    "@type": "EducationalOccupationalProgram",
    name: courseTitle || "Course",
    programPrerequisites: eligibilityItems.map((item) => ({
      "@type": "EducationalOccupationalCredential",
      name: item.heading,
      ...(item.description && {
        description: item.description.replace(/<[^>]*>/g, "").trim(),
      }),
    })),
  };

  /* APPLY CLICK */
  const handleApplyClick = () => {
    if (!loggedIn) {
      openAuth();
      return;
    }
    const target =
      document.getElementById("apply") || document.getElementById("signup");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      window.location.hash = "#apply";
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />

      <section
        aria-labelledby="eligibility-heading"
        className="w-full py-8 md:py-10 font-sans"
        style={{ background: "#fff" }}
      >
        {/* ✅ CONTAINER — Same as Overview */}
        <div className="max-w-[1800px] lg:w-[90%] mx-auto px-4 sm:px-6">
          {/* HEADER */}
          <header className="text-center mb-6 md:mb-8">
            <h2
              id="eligibility-heading"
              className="text-xl sm:text-2xl md:text-3xl lg:text-3xl font-bold leading-tight mb-3 px-2"
              style={{ color: "var(--cv-primary)" }}
            >
              Eligibility for {courseTitle || "this Course"}
            </h2>

            <div
              aria-hidden="true"
              className="w-14 sm:w-16 h-1 mx-auto rounded-full"
              style={{ background: "var(--cv-primary)" }}
            />

            <p
              className="text-xs sm:text-sm md:text-base mt-3 max-w-2xl mx-auto px-4"
              style={{ color: "var(--cv-neutral-mid)" }}
            >
              Check if you meet the requirements before applying.
            </p>
          </header>

          {/* ELIGIBILITY CARDS */}
          {eligibilityItems.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 mb-6 md:mb-8">
              {eligibilityItems.map((item, i) => (
                <article
                  key={i}
                  className="rounded-lg p-4 sm:p-5 transition-shadow"
                  style={{
                    background: "#fff",
                    border: "1px solid var(--cv-neutral-border)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow =
                      "0 4px 14px rgba(30, 58, 138, 0.1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  {item.subHeading && (
                    <p
                      className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest mb-1.5"
                      style={{ color: "var(--cv-accent)" }}
                    >
                      {item.subHeading}
                    </p>
                  )}

                  {item.heading && (
                    <h3
                      className="text-sm sm:text-base md:text-lg font-bold leading-snug mb-2.5 sm:mb-3 break-words"
                      style={{ color: "var(--cv-primary)" }}
                    >
                      {item.heading}
                    </h3>
                  )}

                  {item.description && (
                    <div
                      className="text-[13px] sm:text-sm leading-relaxed break-words
                        [&_p]:my-0 [&_p+p]:mt-2
                        [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_li]:my-0.5
                        [&_ol]:my-2 [&_ol]:pl-5
                        [&_strong]:font-semibold"
                      style={{ color: "var(--cv-neutral-dark)" }}
                      dangerouslySetInnerHTML={{ __html: bulletsToHtml(item.description) }}
                    />
                  )}

                  {item.subDescription && (
                    <div
                      className="mt-3 pt-3 text-[13px] sm:text-sm leading-relaxed break-words
                        [&_p]:my-0 [&_p+p]:mt-2
                        [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_li]:my-0.5
                        [&_strong]:font-semibold"
                      style={{
                        color: "var(--cv-neutral-mid)",
                        borderTop: "1px solid var(--cv-neutral-border)",
                      }}
                      dangerouslySetInnerHTML={{
                        __html: bulletsToHtml(item.subDescription),
                      }}
                    />
                  )}
                </article>
              ))}
            </div>
          )}

          {/* WHO SHOULD PURSUE */}
          {whoShouldPursueItem && (
            <article
              aria-labelledby="who-pursue-heading"
              className="rounded-lg p-4 sm:p-6 md:p-8"
              style={{
                background: "var(--cv-neutral-light)",
                border: "1px solid var(--cv-neutral-border)",
              }}
            >
              {whoShouldPursueItem.heading && (
                <h3
                  id="who-pursue-heading"
                  className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold mb-2 leading-snug break-words"
                  style={{ color: "var(--cv-primary)" }}
                >
                  {whoShouldPursueItem.heading}
                </h3>
              )}

              {whoShouldPursueItem.subHeading && (
                <p
                  className="text-[13px] sm:text-sm mb-3 sm:mb-4"
                  style={{ color: "var(--cv-neutral-mid)" }}
                >
                  {whoShouldPursueItem.subHeading}
                </p>
              )}

              {whoShouldPursueItem.description && (
                <div
                  className="text-[13px] sm:text-sm leading-relaxed mb-3 sm:mb-4 break-words
                    [&_p]:my-0 [&_p+p]:mt-2
                    [&_strong]:font-semibold"
                  style={{ color: "var(--cv-neutral-dark)" }}
                  dangerouslySetInnerHTML={{
                    __html: bulletsToHtml(whoShouldPursueItem.description),
                  }}
                />
              )}

              {whoShouldPursueItem.subDescription && (
                <div
                  className="text-[13px] sm:text-sm leading-relaxed break-words
                    [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_li]:my-1
                    [&_ol]:my-2 [&_ol]:pl-5
                    [&_p]:my-0"
                  style={{ color: "var(--cv-neutral-dark)" }}
                  dangerouslySetInnerHTML={{
                    __html: bulletsToHtml(whoShouldPursueItem.subDescription),
                  }}
                />
              )}
            </article>
          )}

          {/* BOTTOM CTA — sirf logged out users ko */}
          {!loggedIn && (
            <div className="mt-6 md:mt-8 text-center">
              <button
                type="button"
                onClick={handleApplyClick}
                aria-label="Apply now"
                className="cv-btn-cta inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 sm:px-6 py-3 cursor-pointer"
              >
                Apply Now
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* SIGNUP MODAL */}
    </>
  );
}