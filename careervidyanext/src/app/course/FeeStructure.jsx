"use client";

import { useIsGuest } from "@/features/auth/GuestOnly.jsx";
import Points from "@/components/ui/Points.jsx";

/* LOGIN CHECK */

const TEXT_WRAP_STYLE = {
  overflowWrap: "anywhere",
  wordBreak: "break-word",
  minWidth: 0,
};

export default function FeeStructure({
  courseTitle,
  feeStructureSidebar,
  detailedFees,
  emiOptions,
  scholarships,
}) {
  const loggedIn = !useIsGuest();


  const hasSidebar = feeStructureSidebar?.length > 0;
  const hasDetailed = detailedFees?.length > 0;
  const hasEmi = emiOptions?.enabled;
  const hasScholarships = scholarships?.length > 0;

  if (!hasSidebar && !hasDetailed && !hasEmi && !hasScholarships) {
    return null;
  }

  /* SEO SCHEMA */
  const schema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: courseTitle || "Course",
    ...(hasDetailed && {
      offers: detailedFees.flatMap((section) =>
        (section.table || []).map((row) => ({
          "@type": "Offer",
          name: `${courseTitle} at ${row.universityName}`,
          category: "Tuition Fee",
          ...(row.courseFees && {
            priceSpecification: {
              "@type": "PriceSpecification",
              price: row.courseFees,
              priceCurrency: "INR",
            },
          }),
        }))
      ),
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />

      {/* ✅ Section — WHITE bg */}
      <section
        aria-labelledby="fee-heading"
        className="w-full py-8 md:py-12 bg-white font-sans overflow-hidden"
      >
        {/* ✅ Container — LIGHT bg + rounded */}
        <div
          className="max-w-[1800px] lg:w-[90%] mx-auto px-4 sm:px-6 py-8 md:py-10 rounded-2xl shadow-sm"
          style={{ background: "var(--cv-neutral-light)" }}
        >
          {/* HEADER */}
          <header className="text-center mb-8 sm:mb-10">
            <span
              className="inline-block text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase mb-2"
              style={{ color: "var(--cv-accent)" }}
            >
              Transparent Pricing
            </span>

            <h2
              id="fee-heading"
              className="text-xl sm:text-2xl md:text-3xl lg:text-3xl font-extrabold leading-tight mb-3"
              style={{ color: "var(--cv-primary)", ...TEXT_WRAP_STYLE }}
            >
              Fee Structure for {courseTitle || "this Course"}
            </h2>

            <div
              aria-hidden="true"
              className="w-12 sm:w-16 h-1 mx-auto rounded-full"
              style={{ background: "var(--cv-primary)" }}
            />
          </header>

          {/* SIDEBAR + DETAILED */}
          {(hasSidebar || hasDetailed) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 mb-8 sm:mb-10">
              {/* SIDEBAR */}
              {hasSidebar && (
                <aside className="lg:col-span-4 xl:col-span-3 min-w-0">
                  <div className="lg:sticky lg:top-24 space-y-3">
                    {feeStructureSidebar.map((item, i) => (
                      <div
                        key={i}
                        className="rounded-xl p-4 sm:p-5 shadow-sm transition-all"
                        style={{
                          background: "#fff",
                          border: "1px solid var(--cv-neutral-border)",
                          borderLeft: "4px solid var(--cv-primary)",
                        }}
                      >
                        <h3
                          className="text-[11px] font-bold uppercase tracking-wider mb-3"
                          style={{
                            color: "var(--cv-accent)",
                            ...TEXT_WRAP_STYLE,
                          }}
                        >
                          {item.heading}
                        </h3>

                        {item.points?.length > 0 && (
                          <ul className="space-y-2 list-none p-0 m-0">
                            {item.points.map((point, j) => (
                              <li
                                key={j}
                                className="flex items-start gap-2.5 text-xs sm:text-sm leading-snug font-medium"
                                style={{
                                  color: "var(--cv-primary)",
                                  ...TEXT_WRAP_STYLE,
                                }}
                              >
                                <span
                                  aria-hidden="true"
                                  className="flex-shrink-0 w-2 h-2 rounded-full mt-1.5"
                                  style={{ background: "var(--cv-accent)" }}
                                />
                                <span
                                  className="flex-1 min-w-0"
                                  style={TEXT_WRAP_STYLE}
                                >
                                  {point}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </aside>
              )}

              {/* DETAILED FEES TABLE & CARDS */}
              {hasDetailed && (
                <div
                  className={
                    hasSidebar
                      ? "lg:col-span-8 xl:col-span-9 space-y-5 min-w-0"
                      : "lg:col-span-12 space-y-5 min-w-0"
                  }
                >
                  {detailedFees.map((section, i) => (
                    <article
                      key={i}
                      className="rounded-xl shadow-sm overflow-hidden"
                      style={{
                        background: "#fff",
                        border: "1px solid var(--cv-neutral-border)",
                      }}
                    >
                      <div
                        className="px-5 sm:px-6 py-4"
                        style={{
                          background: "var(--cv-primary)",
                          borderBottom: "1px solid var(--cv-primary-dark)",
                        }}
                      >
                        <h3
                          className="text-base sm:text-lg font-bold tracking-wide"
                          style={{ color: "#fff", ...TEXT_WRAP_STYLE }}
                        >
                          {section.heading}
                        </h3>

                        {section.description && (
                          <div
                            className="text-xs sm:text-sm mt-1 prose prose-sm max-w-none [&_p]:my-0"
                            style={{
                              color: "rgba(255,255,255,0.85)",
                              ...TEXT_WRAP_STYLE,
                            }}
                            dangerouslySetInnerHTML={{
                              __html: section.description,
                            }}
                          />
                        )}
                      </div>

                      {section.table?.length > 0 && (
                        <>
                          {/* Desktop Table View */}
                          <div className="hidden md:block overflow-x-auto">
                            <table className="w-full border-collapse text-left">
                              <thead>
                                <tr
                                  style={{
                                    background: "#f8fafc",
                                    borderBottom:
                                      "2px solid var(--cv-neutral-border)",
                                  }}
                                >
                                  <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-700 w-1/3">
                                    University
                                  </th>
                                  <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-700 w-1/4">
                                    Course Fees
                                  </th>
                                  <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                                    Details & Breakdown
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {section.table.map((row, j) => (
                                  <tr
                                    key={j}
                                    className="transition-colors hover:bg-slate-50/80"
                                  >
                                    <td
                                      className="px-5 py-4 font-semibold text-sm align-top"
                                      style={{
                                        color: "var(--cv-primary)",
                                        ...TEXT_WRAP_STYLE,
                                      }}
                                    >
                                      {row.universityName}
                                    </td>
                                    <td className="px-5 py-4 align-top">
                                      <div
                                        className="inline-flex items-center px-3 py-1.5 rounded-lg font-bold text-sm"
                                        style={{
                                          background: "rgba(30, 58, 138, 0.08)",
                                          color: "var(--cv-primary)",
                                          border: "1px solid rgba(30, 58, 138, 0.2)",
                                        }}
                                      >
                                        {row.courseFees}
                                      </div>
                                    </td>
                                    <td
                                      className="px-5 py-4 text-xs sm:text-sm leading-relaxed text-slate-600 align-top"
                                      style={TEXT_WRAP_STYLE}
                                    >
                                      {row.detailedFeeStructure ? <Points text={row.detailedFeeStructure} /> : "—"}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Mobile Cards View */}
                          <div className="md:hidden divide-y divide-slate-100">
                            {section.table.map((row, j) => (
                              <div key={j} className="p-4 space-y-2">
                                <p
                                  className="font-bold text-base"
                                  style={{
                                    color: "var(--cv-primary)",
                                    ...TEXT_WRAP_STYLE,
                                  }}
                                >
                                  {row.universityName}
                                </p>
                                <div className="flex items-center justify-between gap-2 pt-1">
                                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                                    Course Fees
                                  </span>
                                  <span
                                    className="px-3 py-1 rounded-md font-bold text-xs"
                                    style={{
                                      background: "var(--cv-primary)",
                                      color: "#fff",
                                    }}
                                  >
                                    {row.courseFees}
                                  </span>
                                </div>
                                {row.detailedFeeStructure && (
                                  <div style={TEXT_WRAP_STYLE}>
                                    <Points
                                      text={row.detailedFeeStructure}
                                      className="text-xs text-slate-600 pt-1 leading-relaxed"
                                    />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* EMI OPTIONS */}
          {hasEmi && (
            <article
              className="mb-8 sm:mb-10 rounded-2xl overflow-hidden shadow-sm"
              style={{
                background: "#fff",
                border: "1px solid var(--cv-neutral-border)",
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-7 p-5 sm:p-6 md:p-8 min-w-0">
                  <span
                    className="inline-block text-[10px] font-bold uppercase tracking-widest mb-2"
                    style={{ color: "var(--cv-accent)" }}
                  >
                    Flexible Payment
                  </span>

                  <h3
                    className="text-lg sm:text-xl lg:text-2xl font-bold mb-2 sm:mb-3"
                    style={{ color: "var(--cv-primary)", ...TEXT_WRAP_STYLE }}
                  >
                    Easy EMI Options Available
                  </h3>

                  <p
                    className="text-xs sm:text-sm md:text-base leading-relaxed mb-4"
                    style={{
                      color: "var(--cv-neutral-mid)",
                      ...TEXT_WRAP_STYLE,
                    }}
                  >
                    Pay in easy monthly installments with{" "}
                    <strong style={{ color: "var(--cv-primary)" }}>
                      {emiOptions.interestRate || "0%"} interest
                    </strong>
                    . Don&apos;t let fees stop your career.
                  </p>

                  {emiOptions.tenureMonths?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {emiOptions.tenureMonths.map((months, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-md text-slate-700 text-xs font-semibold"
                          style={{
                            background: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                          }}
                        >
                          {months} Months
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className="md:col-span-5 flex items-center justify-center p-6 sm:p-8"
                  style={{ background: "var(--cv-primary)" }}
                >
                  <div className="text-center text-white min-w-0">
                    <p
                      className="text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-1"
                      style={{ color: "rgba(255,255,255,0.75)" }}
                    >
                      Starting from
                    </p>

                    <p
                      className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-none mb-2"
                      style={{ color: "#fff", ...TEXT_WRAP_STYLE }}
                    >
                      {emiOptions.minMonthly || "₹3,000"}
                    </p>

                    <p
                      className="text-xs sm:text-sm"
                      style={{
                        color: "rgba(255,255,255,0.85)",
                        ...TEXT_WRAP_STYLE,
                      }}
                    >
                      per month
                      {emiOptions.maxMonthly && (
                        <> — up to {emiOptions.maxMonthly}</>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* SCHOLARSHIPS */}
          {hasScholarships && (
            <article
              className="rounded-2xl p-5 sm:p-6 md:p-8 shadow-sm"
              style={{
                border: "1px solid var(--cv-neutral-border)",
                background: "#fff",
              }}
            >
              <header className="text-center mb-6 sm:mb-8">
                <span
                  className="inline-block text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-2"
                  style={{ color: "var(--cv-accent)" }}
                >
                  Save More
                </span>

                <h3
                  className="text-lg sm:text-xl lg:text-2xl font-bold mb-2 leading-tight"
                  style={{ color: "var(--cv-primary)", ...TEXT_WRAP_STYLE }}
                >
                  Scholarships &amp; Financial Aid
                </h3>

                <div
                  aria-hidden="true"
                  className="w-12 h-1 mx-auto rounded-full"
                  style={{ background: "var(--cv-primary)" }}
                />

                <p
                  className="text-xs sm:text-sm md:text-base max-w-2xl mx-auto mt-3"
                  style={{
                    color: "var(--cv-neutral-mid)",
                    ...TEXT_WRAP_STYLE,
                  }}
                >
                  Avail exclusive discounts and scholarships to reduce your fees.
                </p>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {scholarships.map((s, i) => (
                  <div
                    key={i}
                    className="relative rounded-xl p-5 transition-all min-w-0"
                    style={{
                      background: "var(--cv-neutral-light)",
                      border: "1px solid var(--cv-neutral-border)",
                      borderTop: "4px solid var(--cv-primary)",
                    }}
                  >
                    {s.discount && (
                      <span
                        className="inline-block text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded mb-3"
                        style={{
                          background: "var(--cv-primary)",
                          whiteSpace: "normal",
                          wordBreak: "break-word",
                        }}
                      >
                        {s.discount}
                      </span>
                    )}

                    {s.title && (
                      <h4
                        className="text-base font-bold mb-2 leading-snug"
                        style={{
                          color: "var(--cv-primary)",
                          ...TEXT_WRAP_STYLE,
                        }}
                      >
                        {s.title}
                      </h4>
                    )}

                    {s.description && (
                      <div
                        className="text-xs sm:text-sm leading-relaxed text-slate-600 prose prose-sm max-w-none [&_p]:my-0"
                        style={{ ...TEXT_WRAP_STYLE }}
                        dangerouslySetInnerHTML={{ __html: s.description }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </article>
          )}
        </div>
      </section>
    </>
  );
}