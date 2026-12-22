"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuthDialog } from "@/features/auth";
import { useIsGuest } from "@/features/auth/GuestOnly.jsx";


const INITIAL_COUNT = 6;

const getLocation = (uni) =>
  uni.location ||
  [uni.city, uni.state].filter(Boolean).join(", ") ||
  uni.address ||
  "";

export default function UniversityCardsCompact({ universities, courseTitle }) {
  const router = useRouter();
  const { openAuth } = useAuthDialog();
  const [selectedUnis, setSelectedUnis] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const loggedIn = !useIsGuest();


  if (!universities || universities.length === 0) return null;

  const sorted = [...universities].sort(
    (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)
  );
  const visible = showAll ? sorted : sorted.slice(0, INITIAL_COUNT);
  const hasMore = sorted.length > INITIAL_COUNT;

  const toggleCompare = (uniId) => {
    setSelectedUnis((prev) => {
      if (prev.includes(uniId)) return prev.filter((id) => id !== uniId);
      if (prev.length >= 3) {
        alert("You can compare up to 3 universities at a time.");
        return prev;
      }
      return [...prev, uniId];
    });
  };

  const selectedItems = sorted
    .map((uni, i) => ({ uni, id: uni.universityId || uni.slug || i }))
    .filter(({ id }) => selectedUnis.includes(id));

  const handleCompareAll = () => {
    if (selectedUnis.length < 2) {
      alert("Please select at least 2 universities to compare.");
      return;
    }
    if (!loggedIn) {
      openAuth();
      return;
    }
    router.push(`/compare?ids=${selectedUnis}`);
  };

  return (
    <>
      <section
        aria-labelledby="university-heading"
        className="w-full py-10 md:py-14 font-sans bg-[#f4f7fe]"
      >
        <div className="max-w-[1400px] lg:w-[90%] mx-auto px-5">
          {/* HEADER */}
          <header className="mb-6 md:mb-8">
            <h2
              id="university-heading"
              className="text-xl md:text-2xl font-bold leading-tight "
               style={{ color: "var(--cv-primary)" }}
            >
              Top Universities for {courseTitle || "this Course"}
            </h2>
            <p className="text-xs md:text-sm mt-1 text-[#6b7c93]">
              Compare fees and approvals in one glance.
            </p>
          </header>

          {/* GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {visible.map((uni, index) => {
              const uniId = uni.universityId || uni.slug || index;
              const isCompared = selectedUnis.includes(uniId);
              const recommended = uni.isRecommended || uni.isTopRated || true;
              const location = getLocation(uni);
              const approval = uni.approvals?.[0];
              const emi = uni.courseFees?.emiStartsFrom || uni.emi || null;
              const extraApprovals = (uni.approvals?.length || 1) - 1;

              return (
                <article
                  key={uniId}
                  className="relative flex flex-col justify-between rounded-xl bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md border border-[#e6ecf5]"
                  style={{
                    borderLeft: recommended ? "4px solid #f59e0b" : undefined,
                  }}
                >
                  <div>
                    {/* TOP HEADER: Logo + Name + Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-md bg-white">
                          {uni.universityImage ? (
                            <Image
                              src={uni.universityImage}
                              alt={`${uni.name || "University"} logo`}
                              width={40}
                              height={40}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span className="text-base font-bold text-[#6b7c93]">
                              {uni.name?.charAt(0) || "U"}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <h3 className="line-clamp-1 text-[13px] font-extrabold text-[#0a2540]">
                            {uni.name}
                          </h3>
                          {location && (
                            <p className="truncate text-[11px] text-[#6b7c93]">
                              {location}
                            </p>
                          )}
                        </div>
                      </div>

                      {recommended && (
                        <span className="flex-shrink-0 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[10px] font-semibold text-[#b45309]">
                          Recommended
                        </span>
                      )}
                    </div>

                    {/* META INFO: Duration + Approvals */}
                    <div className="mt-4 flex items-center gap-4 text-[11px] text-[#6b7c93]">
                      <div className="flex items-center gap-1.5">
                        <svg
                          className="h-3.5 w-3.5 text-[#6b7c93]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        <span>{uni.duration || "2 Year"}</span>
                      </div>

                      <div className="flex items-center gap-1.5 border-l border-gray-200 pl-4">
                        <svg
                          className="h-3.5 w-3.5 text-[#1e40af]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        <span className="font-semibold text-[#1e40af]">
                          {approval?.name || approval?.label || "UGC & DEB"}
                          {extraApprovals > 0 ? ` +${extraApprovals}` : " +2"}
                        </span>
                      </div>
                    </div>

                    {/* FINANCIALS: Fee + EMI */}
                    <div className="mt-4 flex items-end justify-between">
                      <div>
                        <p className="text-[11px] text-[#6b7c93]">Total fee</p>
                        <p className="text-lg font-black text-[#0a2540] leading-tight">
                          {uni.courseFees?.total || "₹1,26,400"}
                        </p>
                      </div>

                      <div className="rounded-lg bg-[#ecfdf5] px-2.5 py-1 text-right">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-[#047857]">
                          EMI FROM
                        </p>
                        <p className="text-xs font-black text-[#047857] leading-tight">
                          {emi || "₹4,999"}
                          <span className="text-[10px] font-normal">/mo</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="mt-4 grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => toggleCompare(uniId)}
                      aria-pressed={isCompared}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-bold transition-all ${
                        isCompared
                          ? "border-[#00388c] bg-[#eef4ff] text-[#00388c]"
                          : "border-[#00388c] bg-white text-[#00388c] hover:bg-gray-50"
                      }`}
                    >
                      <svg
                        className="h-3.5 w-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.5}
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                      {isCompared ? "Added" : "Compare"}
                    </button>

                    {!loggedIn ? (
                      <a
                        href={uni.applyLink || "#"}
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-[#00388c] py-2 text-xs font-bold text-white transition-colors hover:bg-[#002a69]"
                      >
                        Apply Now
                      </a>
                    ) : (
                      <a
                        href={uni.brochureLink || "#"}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-[#00388c] py-2 text-xs font-bold text-white transition-colors hover:bg-[#002a69]"
                      >
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Brochure
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* VIEW MORE / LESS */}
          {hasMore && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => {
                  if (showAll) {
                    setShowAll(false);
                    document
                      .getElementById("university-heading")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  } else {
                    setShowAll(true);
                  }
                }}
                className="cursor-pointer rounded-lg bg-white border border-[#00388c] px-6 py-2.5 text-xs font-bold text-[#00388c] transition-colors hover:bg-blue-50"
              >
                {showAll ? "Show less" : `View all ${sorted.length} universities`}
              </button>
            </div>
          )}

          <p className="mt-5 text-[11px] italic text-[#6b7c93]">
            * Fees and approvals are indicative. Verify with the university
            before applying.
          </p>
        </div>
      </section>

      {/* FLOATING COMPARE BAR */}
      {selectedUnis.length > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3 sm:pb-5 pointer-events-none"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div
            role="region"
            aria-label="Compare universities"
            className="pointer-events-auto relative flex w-full max-w-3xl flex-col gap-3 rounded-2xl bg-white p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4 shadow-2xl border border-[#00388c]"
          >
            <button
              type="button"
              onClick={() => setSelectedUnis([])}
              aria-label="Close compare bar"
              className="absolute -right-2 -top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#00388c] text-white border-2 border-white shadow transition-transform hover:scale-110"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>

            <div className="min-w-0 flex-1">
              <p className="mb-2 text-xs font-bold text-[#00388c]">
                {selectedUnis.length} of 3 selected
                {selectedUnis.length < 2 && (
                  <span className="ml-2 font-medium text-[#6b7c93]">
                    Add 1 more to compare
                  </span>
                )}
              </p>

              <div className="flex flex-wrap gap-2">
                {selectedItems.map(({ uni, id }) => (
                  <span
                    key={id}
                    className="inline-flex max-w-full items-center gap-2 rounded-full bg-[#eef4ff] py-1 pl-1 pr-2 text-xs font-semibold text-[#00388c]"
                  >
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-white">
                      {uni.universityImage ? (
                        <Image
                          src={uni.universityImage}
                          alt=""
                          width={24}
                          height={24}
                          className="h-full w-full object-contain p-0.5"
                        />
                      ) : (
                        <span className="text-[10px] font-bold">
                          {uni.name?.charAt(0) || "U"}
                        </span>
                      )}
                    </span>
                    <span className="max-w-[110px] truncate sm:max-w-[150px]">
                      {uni.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleCompare(id)}
                      aria-label={`Remove ${uni.name}`}
                      className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white"
                    >
                      <svg
                        className="h-3 w-3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={3}
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-3 sm:w-[300px] sm:flex-shrink-0">
              <button
                type="button"
                onClick={() => setSelectedUnis([])}
                className="cursor-pointer rounded-xl bg-white border border-[#00388c] px-4 py-2.5 text-xs font-extrabold text-[#00388c] transition-colors hover:bg-blue-50"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={handleCompareAll}
                disabled={selectedUnis.length < 2}
                className="cursor-pointer rounded-xl bg-[#00388c] px-4 py-2.5 text-xs font-extrabold text-white transition-all hover:bg-[#002a69] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Compare now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

