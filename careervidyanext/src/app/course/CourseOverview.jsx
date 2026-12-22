"use client";

import { useState } from "react";
import { useAuthDialog } from "@/features/auth";
import { useAuth } from "@/context/AuthContext.jsx";

/* LOGIN CHECK */

/* PDF DOWNLOAD */
const downloadPdfWithName = async (url, fileName) => {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Unable to download syllabus");
    }

    const blob = await response.blob();
    const link = document.createElement("a");
    const objectUrl = window.URL.createObjectURL(blob);

    link.href = objectUrl;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.URL.revokeObjectURL(objectUrl);
  } catch (error) {
    alert("Unable to download syllabus");
    console.error(error);
  }
};

/* VIDEO MODAL */
function VideoModal({ videoUrl, onClose }) {
  const getEmbedUrl = (url) => {
    if (!url) return null;

    if (url.includes("youtube.com/embed/")) {
      return url;
    }

    let id = "";

    if (url.includes("watch?v=")) {
      id = url.split("v=")[1].split("&")[0];
    } else if (url.includes("youtu.be/")) {
      id = url.split("youtu.be/")[1].split("?")[0];
    } else if (url.includes("shorts/")) {
      id = url.split("shorts/")[1].split("?")[0];
    }

    return id
      ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`
      : url;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Course preview video"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-3 sm:p-4"
      style={{ background: "rgba(15, 23, 42, 0.92)" }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl aspect-video bg-black rounded-xl sm:rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close video"
          className="absolute top-2 right-2 sm:top-4 sm:right-4 z-50 w-9 h-9 rounded-full flex items-center justify-center text-white cursor-pointer"
          style={{ background: "var(--cv-accent)" }}
        >
          ✕
        </button>

        <iframe
          src={getEmbedUrl(videoUrl)}
          className="w-full h-full"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          title="Course Preview Video"
        />
      </div>
    </div>
  );
}

/* MAIN COMPONENT */
export default function CourseOverview({ course }) {
  const { openAuth } = useAuthDialog();
  const { isAuthenticated } = useAuth();
  const [selectedVideo, setSelectedVideo] = useState(null);

  if (!course?.overview?.length) return null;

  const courseName =
    course.courseName || course.name || "Online Course";

  /* SYLLABUS BUTTON */
  const handleSyllabusClick = async () => {
    if (!isAuthenticated) {
      openAuth();
      return;
    }

    if (!course?.syllabusPdf?.url) {
      alert("Syllabus not available");
      return;
    }

    await downloadPdfWithName(
      course.syllabusPdf.url,
      `${courseName}-Full-Syllabus.pdf`
    );
  };

  /* VIDEO BUTTON */
  const handleVideoClick = (videoLink) => {
    if (!videoLink) {
      alert("Video will be available soon");
      return;
    }

    setSelectedVideo(videoLink);
  };

  /* SEO SCHEMA */
  const schemaData = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: courseName,
    description:
      course.overview[0]?.description
        ?.replace(/<[^>]*>/g, "")
        .trim() || "Professional course overview",
    provider: {
      "@type": "Organization",
      name: "Career Vidya",
      url: "https://careervidya.in",
    },
    ...(course?.duration && {
      timeRequired: course.duration,
    }),
    ...(course?.category && {
      educationalLevel: course.category,
    }),
  };

  return (
    <>
      {/* SEO STRUCTURED DATA */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schemaData),
        }}
      />

      {/* COURSE OVERVIEW SECTION */}
      <section
        aria-labelledby="course-overview-heading"
        className="w-full bg-white py-4 sm:py-6"
      >
        <div className="w-full px-3 sm:px-5 lg:px-10">
          <div className="w-full rounded-2xl border border-gray-200 bg-white p-5 sm:p-7 md:p-9 shadow-sm">

            {/* MAIN HEADING */}
            <h2
              id="course-overview-heading"
              className="mb-6 text-xl sm:text-2xl md:text-[28px] font-extrabold leading-tight text-[var(--cv-primary)]"
            >
              Overview of {courseName}
            </h2>

            {/* COURSE OVERVIEW CONTENT */}
            {course.overview.map((item, i) => (
              <article
                key={i}
                className="w-full mb-7 last:mb-0"
              >
                {/* COURSE HEADING */}
                {item.heading && (
                  <h3 className="mb-3 text-lg sm:text-xl font-bold leading-snug text-[#111827]">
                    {item.heading}
                  </h3>
                )}

                {/* COURSE DESCRIPTION */}
                {item.description && (
                  <p className="mb-5 text-sm sm:text-base md:text-[17px] font-normal leading-7 sm:leading-8 text-[#111827]">
                    {item.description}
                  </p>
                )}

                {/* ACTION BUTTONS */}
                <div className="flex flex-col min-[420px]:flex-row items-stretch min-[420px]:items-center gap-3">

                  {/* GET FULL SYLLABUS */}
                  <button
                    type="button"
                    onClick={handleSyllabusClick}
                    aria-label={`Get full syllabus for ${courseName}`}
                    className="cv-btn-cta w-full min-[420px]:w-auto cursor-pointer px-5 py-3 text-sm sm:text-base text-center active:scale-95 transition-transform"
                  >
                    Get Full Syllabus
                  </button>

                  {/* WATCH VIDEO */}
                  <button
                    type="button"
                    onClick={() =>
                      handleVideoClick(item.videoLink)
                    }
                    aria-label={`Watch ${courseName} course video`}
                    className="w-full min-[420px]:w-auto cursor-pointer flex items-center justify-center gap-2 px-5 py-3 rounded-lg font-bold text-white text-sm sm:text-base transition-all active:scale-95"
                    style={{
                      background: "var(--cv-primary)",
                      boxShadow:
                        "0 4px 12px rgba(30, 58, 138, 0.18)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background =
                        "var(--cv-primary-dark)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background =
                        "var(--cv-primary)";
                    }}
                  >
                    <span aria-hidden="true">▶</span>
                    Watch Video
                  </button>

                </div>
              </article>
            ))}

          </div>
        </div>
      </section>

      {/* VIDEO MODAL */}
      {selectedVideo && (
        <VideoModal
          videoUrl={selectedVideo}
          onClose={() => setSelectedVideo(null)}
        />
      )}

      {/* SIGNUP MODAL */}
    </>
  );
}
