"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import api from "@/lib/api";
import { flagCourseView, trackEvent } from "@/lib/analytics.js";
import { Check, ShieldCheck, BadgePercent } from "lucide-react";
import { assetUrl } from "@/lib/api/assets.js";
import { SignupCard } from "@/features/auth";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

/* ═══════════════════════════════════════════════
   INPUT STYLE — Global CSS
═══════════════════════════════════════════════ */

// On a course page: courseName + universities (only those offering the course) are passed in.
export default function Signup({ courseName = "", universities: courseUnis = null } = {}) {
  const [allUnis, setUniversities] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const universities = courseUnis || allUnis;
  const scrolling = universities.length >= 6; // a few logos sit still in a row instead of looping

  useEffect(() => {
    if (courseUnis) return;
    const fetchUniversities = async () => {
      try {
        const res = await api.get(ENDPOINTS.university.root);
        setUniversities(res.data?.data || []);
      } catch (err) {
        console.error("University fetch error", err);
      }
    };
    fetchUniversities();
  }, [courseUnis]);

  return (
    <div
      className="rounded-2xl shadow-2xl w-full max-w-[1100px] mx-auto my-6 flex flex-col md:flex-row overflow-hidden"
      style={{
        background: "#fff",
        border: "2px solid var(--cv-primary)",
        boxShadow: "0 25px 60px -15px rgba(30, 58, 138, 0.3)",
      }}
    >
      {/* ═══════════════════════════════════════════
          LEFT SIDE
      ═══════════════════════════════════════════ */}
      <div
        className="hidden md:flex md:w-1/2 p-4 lg:p-8 flex-col items-center"
        style={{
          background: "var(--cv-primary-light)",
          borderRight: "1px solid var(--cv-neutral-border)",
        }}
      >
        {/* University logos marquee */}
        <div className="w-full overflow-hidden mb-6">
          <div className={scrolling ? "flex gap-4 animate-scroll-x" : "flex flex-wrap justify-center gap-3"}>
            {(scrolling ? [...universities, ...universities] : universities).map((uni, i) => {
              const imageUrl = assetUrl(uni.universityImage || uni.image, "/fallback-logo.png");

              return (
                <div
                  key={i}
                  className="min-w-[80px] lg:min-w-[100px] h-[40px] lg:h-[50px] rounded-xl flex items-center justify-center"
                  style={{
                    background: "#fff",
                    border: "1px solid var(--cv-neutral-border)",
                    boxShadow: "0 2px 8px rgba(30, 58, 138, 0.08)",
                  }}
                >
                  <div className="relative w-full h-full p-1 overflow-hidden">
                    <Image
                      src={imageUrl}
                      alt={uni.name || "University"}
                      fill
                      className="object-contain"
                      unoptimized
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main heading — Navy pill style */}
        <div className="text-center">
          <h2
            className="inline-block text-left text-xl font-bold mb-6 leading-snug rounded-lg px-6 py-3"
            style={{
              color: "var(--cv-primary)",
              background: "#fff",
              boxShadow: "0 4px 12px rgba(30, 58, 138, 0.08)",
            }}
          >
            Your Path to a Successful Career Starts with Career Vidya
          </h2>
        </div>

        {/* Benefits list */}
        <ul className="space-y-3 lg:space-y-4 text-left font-sans w-full max-w-[360px]">
          {[
            "Globally recognized Degree • WES Approved",
            "100% Placement Assistance",
            "Free Expert Consultation",
            "Quick Loan Facility",
            "Post Admission Support",
            "Counselling – Personal guidance. Real results.",
            "Job + Internship Portal",
          ].map((t, i) => (
            <li key={i} className="flex items-start gap-3 group">
              {/* Navy check circle */}
              <div
                className="mt-0.5 flex-shrink-0 w-5 h-5 flex items-center justify-center rounded-md"
                style={{
                  background: "var(--cv-primary)",
                  color: "#fff",
                }}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </div>
              <span
                className="text-sm lg:text-[15px] font-medium leading-tight"
                style={{ color: "var(--cv-neutral-dark)" }}
              >
                {t}
              </span>
            </li>
          ))}
        </ul>

        {expanded && (
          <div
            className="relative w-full max-w-[280px] h-[180px] mt-8 rounded-xl overflow-hidden"
            style={{
              background: "#fff",
              border: "1px solid var(--cv-neutral-border)",
            }}
          >
            <Image
              src="/images/sir.jpg"
              alt="CareerVidya - trusted by students across India"
              fill
              className="object-contain"
              unoptimized
            />
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════
          RIGHT FORM
      ═══════════════════════════════════════════ */}
      <div className="w-full min-w-0 md:w-1/2 p-4 sm:p-6 lg:p-8" style={{ background: "#fff" }}>
        {/* Header */}
        <div className="text-center mb-6">
          <h2
            className="text-xl lg:text-2xl font-bold"
            style={{ color: "var(--cv-primary)" }}
          >
            <span style={{ color: "var(--cv-accent)" }}>Apply</span> for Online
            Courses
          </h2>

          <div className="flex items-center justify-center gap-5 mt-3 text-xs flex-wrap">
            <span
              className="flex items-center gap-1.5 font-semibold"
              style={{ color: "var(--cv-primary)" }}
            >
              <BadgePercent className="w-4 h-4" />
              Online Discount of 15%
            </span>
            <span
              className="flex items-center gap-1.5 font-semibold"
              style={{ color: "var(--cv-accent)" }}
            >
              <ShieldCheck className="w-4 h-4" />
              Lowest Price Guarantee
            </span>
          </div>
        </div>

        <SignupCard
          title=""
          defaults={courseName ? { course: courseName } : undefined}
          className="border-0 p-0 shadow-none sm:p-0"
          onStart={() => {
            flagCourseView("applyClicked");
            trackEvent("apply_click");
          }}
          onDone={() => flagCourseView("registered")}
        />
      </div>

      <style jsx>{`
        .animate-scroll-x {
          animation: scrollX 20s linear infinite;
        }
        @keyframes scrollX {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </div>
  );
}
