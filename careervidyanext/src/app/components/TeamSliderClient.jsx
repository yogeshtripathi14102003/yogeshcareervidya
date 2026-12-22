"use client";

import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Award,
  Star,
} from "lucide-react";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

export default function TeamSliderClient({ team = [] }) {
  const SHOW_LIMIT = 8;

  const displayedTeam = team.slice(0, SHOW_LIMIT);
  const hasMoreMembers = team.length > 4;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "CareerVidya Expert Career Counselling Team",
    description: "Meet our expert career counsellors at CareerVidya.",
    numberOfItems: team.length,
    itemListElement: team.map((member, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Person",
        name: member.name,
        jobTitle: member.designation || "CAREER COUNSELLOR",
        description: `${
          member.experience || 0
        }+ years of experience in career counselling`,
        worksFor: {
          "@type": "Organization",
          name: "CareerVidya",
        },
      },
    })),
  };

  if (team.length === 0) return null;

  // Team Member Card Component
  const renderCard = (member, idx) => {
    const displayName = member.name || "Career Counselor";

    return (
      <Link
        key={idx}
        href="/our-team"
        className="group relative bg-[#031b4e]/80 backdrop-blur-md rounded-2xl p-3 md:p-3.5 border border-[#1b3e82] hover:border-[var(--cv-accent)] transition-all duration-300 flex flex-col items-center w-full h-full overflow-hidden text-center shadow-lg hover:shadow-2xl hover:-translate-y-1.5"
        aria-label={`View ${displayName}'s profile`}
      >
        {/* Card Image Frame */}
        <div className="relative w-full aspect-[4/3.5] rounded-xl overflow-hidden mb-3 border border-white/10">
          <Image
            src={member.imageUrl}
            alt={`${displayName} - ${
              member.designation || "CAREER COUNSELLOR"
            } at CareerVidya`}
            fill
            className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
            loading={idx < 4 ? "eager" : "lazy"}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />

          {/* Star Rating Badge */}
          <div className="absolute top-2 right-2 bg-[#000a26]/80 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md z-10">
            <Star size={11} className="text-amber-400 fill-amber-400" />
            <span className="text-white">{member.rating || "4.8"}</span>
          </div>

          {/* Experience Badge */}
          <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 bg-[#001038] border border-[var(--cv-accent)]/70 text-[var(--cv-accent)] text-[11px] font-bold px-3 py-0.5 rounded-full shadow-md whitespace-nowrap flex items-center gap-1 z-10">
            <Award size={12} className="text-[var(--cv-accent)]" />
            <span>{member.experience || 0}+ Yrs Exp</span>
          </div>
        </div>

        {/* Counselor Details */}
        <div className="flex flex-col flex-grow items-center justify-between w-full mt-1">
          <div className="mb-3">
            {/* Counselor Name - Explicit White Inline Style */}
            <h3
              className="text-base font-bold mb-0.5 group-hover:!text-[var(--cv-accent)] transition-colors line-clamp-1"
              style={{ color: "#ffffff" }}
            >
              {displayName}
            </h3>

            {/* Designation */}
            <p className="text-[#a0c0e8] text-[10px] font-bold uppercase tracking-wider">
              {member.designation || "CAREER COUNSELLOR"}
            </p>
          </div>

          {/* Action Button */}
          <div className="w-full mt-auto py-2 px-3.5 rounded-full bg-[#001748] group-hover:bg-[var(--cv-accent)] text-white text-[11px] font-bold transition-all duration-300 flex items-center justify-center gap-1.5 border border-[#1d4694] group-hover:border-[var(--cv-accent)]">
            <span className="text-white">view profile</span>
            <ArrowRight
              size={13}
              className="text-white group-hover:translate-x-1 transition-transform"
            />
          </div>
        </div>
      </Link>
    );
  };

  return (
    <>
      {/* SEO JSON-LD */}
      <Script
        id="team-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd),
        }}
      />

      <section
        className="relative py-16 md:py-20 overflow-hidden bg-[#021845]"
        style={{
          background:
            "linear-gradient(135deg, #02143b 0%, #03215e 50%, #011236 100%)",
        }}
        aria-label="Expert Career Counselling Team at CareerVidya"
      >
        {/* Background Decorative Rings */}
        <div className="absolute -top-16 -left-16 w-80 h-80 rounded-full border border-white/10 pointer-events-none" />
        <div className="absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full border border-white/5 pointer-events-none" />

        {/* Top Right Orange Corner Glow Accent */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-[var(--cv-accent-dark)]/30 to-transparent rounded-full blur-3xl pointer-events-none" />

        {/* Bottom Left Orange Corner Glow Accent */}
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gradient-to-tr from-[var(--cv-accent-dark)]/30 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[95%] xl:max-w-[1280px] mx-auto px-4 md:px-8 relative z-10">
          {/* Section Heading */}
          <div className="text-center mb-10 md:mb-12">
            {/* MEET OUR (Explicit White Color Inline & Style Fix) */}
            <h2
              className="text-2xl md:text-4xl font-extrabold tracking-wider uppercase"
              style={{ color: "#ffffff" }}
            >
              <span style={{ color: "#ffffff" }}> Meet the Experts </span>
              <span className="text-[var(--cv-accent)]"> Behind Your Next Step</span>
            </h2>

            {/* Title Orange Bar */}
            <div className="w-12 h-1 bg-[var(--cv-accent)] mx-auto mt-2 rounded-full" />

            {/* Subtitle Text */}
            <p className="text-[#b4cbef] text-xs md:text-sm max-w-xl mx-auto mt-3 font-normal leading-relaxed">
             Explore our advisors’ experience and expertise, and discover how they can help you choose the right course for your goals.
            </p>
          </div>

          {/* Slider Layout (4 Cards on Desktop) */}
          {hasMoreMembers ? (
            <div className="relative flex items-center px-2 md:px-6">
              {/* Previous Nav Button */}
              <button
                type="button"
                className="swiper-button-prev-team hidden md:flex items-center justify-center w-10 h-10 flex-shrink-0 bg-[#02102e]/80 backdrop-blur-md rounded-full shadow-lg text-white hover:bg-[var(--cv-accent)] transition-all z-20 border border-white/20 absolute -left-2 top-1/2 -translate-y-1/2"
                aria-label="Previous team member"
              >
                <ChevronLeft size={20} className="text-white" />
              </button>

              <div className="w-full overflow-hidden">
                <Swiper
                  modules={[Navigation, Pagination, Autoplay]}
                  spaceBetween={18}
                  slidesPerView={1}
                  navigation={{
                    nextEl: ".swiper-button-next-team",
                    prevEl: ".swiper-button-prev-team",
                  }}
                  pagination={{
                    clickable: true,
                    el: ".custom-pagination",
                  }}
                  autoplay={{
                    delay: 4500,
                    disableOnInteraction: false,
                  }}
                  breakpoints={{
                    640: { slidesPerView: 2, spaceBetween: 16 },
                    1024: { slidesPerView: 4, spaceBetween: 18 },
                  }}
                  className="pb-12 !flex"
                >
                  {displayedTeam.map((member, idx) => (
                    <SwiperSlide key={idx} className="!h-auto flex">
                      {renderCard(member, idx)}
                    </SwiperSlide>
                  ))}
                </Swiper>
              </div>

              {/* Next Nav Button */}
              <button
                type="button"
                className="swiper-button-next-team hidden md:flex items-center justify-center w-10 h-10 flex-shrink-0 bg-[#02102e]/80 backdrop-blur-md rounded-full shadow-lg text-white hover:bg-[var(--cv-accent)] transition-all z-20 border border-white/20 absolute -right-2 top-1/2 -translate-y-1/2"
                aria-label="Next team member"
              >
                <ChevronRight size={20} className="text-white" />
              </button>
            </div>
          ) : (
            /* Grid Layout */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {displayedTeam.map((member, idx) => renderCard(member, idx))}
            </div>
          )}

          {/* Pagination Dots */}
          {hasMoreMembers && (
            <div
              className="custom-pagination flex justify-center items-center gap-1.5 mt-1"
              aria-hidden="true"
            />
          )}

          {/* View All Experts CTA Button */}
          <div className="text-center mt-8 md:mt-10">
            <Link
              href="/our-team"
              className="inline-flex items-center gap-2 text-white font-bold text-sm md:text-base px-8 py-3 rounded-full bg-gradient-to-r from-[#FF5E14] to-[var(--cv-accent)] hover:from-[#ea5007] hover:to-[#e06103] shadow-lg shadow-orange-600/30 hover:scale-105 transition-all duration-300"
            >
              <span className="text-white">View All Experts</span>
              <ArrowRight size={18} className="text-white" />
            </Link>
          </div>
        </div>

        {/* Swiper Custom Styling & Global Force Text Color */}
        <style jsx global>{`
          .swiper-wrapper { display: flex !important; }
          .swiper-slide { height: auto !important; display: flex !important; }

          .custom-pagination .swiper-pagination-bullet {
            background: rgba(255, 255, 255, 0.3) !important;
            opacity: 1;
            margin: 0 4px !important;
            width: 8px;
            height: 8px;
            transition: all 0.3s ease;
            border-radius: 50%;
          }

          .custom-pagination .swiper-pagination-bullet-active {
            background: var(--cv-accent) !important;
            width: 22px;
            border-radius: 10px;
          }
        `}</style>
      </section>
    </>
  );
}