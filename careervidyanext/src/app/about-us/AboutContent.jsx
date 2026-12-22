"use client";

import React from "react";
import Getintuch from "../components/getintuch";
import Header from "../layout/Header";
import {
  Target,
  Heart,
  Briefcase,
  ShieldCheck,
  Users2,
  TrendingUp,
  Clock3,
} from "lucide-react";
import ContactBanner from "../components/ContactBanner";
import Footer from "../layout/Footer";
import Counter from "../components/counter";

export default function AboutContent() {
  const infoCards = [
    {
      icon: <Target className="w-10 h-10" />,
      title: "Our Mission",
      description:
        "To make quality online and offline education accessible, comparable, and stress-free for every learner in India through clarity, credibility, and commitment.",
    },
    {
      icon: <Heart className="w-10 h-10" />,
      title: "Our Values",
      description:
        "We believe in honesty, transparency, and student-first guidance—ensuring clarity in every educational decision.",
    },
    {
      icon: <Briefcase className="w-10 h-10" />,
      title: "What We Do",
      description:
        "We guide students with verified course data, expert mentorship, and technology-driven comparison tools to simplify career choices.",
    },
  ];

  const trustPoints = [
    {
      icon: <ShieldCheck className="w-7 h-7" />,
      title: "Verified Information",
      description:
        "Every course and university listing is fact-checked, so you always make decisions on accurate data.",
    },
    {
      icon: <Users2 className="w-7 h-7" />,
      title: "Expert Mentorship",
      description:
        "Our counsellors have guided thousands of students to the right course and career path.",
    },
    {
      icon: <TrendingUp className="w-7 h-7" />,
      title: "Career-First Approach",
      description:
        "We focus on outcomes—placements, growth, and long-term career value, not just admissions.",
    },
    {
      icon: <Clock3 className="w-7 h-7" />,
      title: "Always Available",
      description:
        "From your first query to graduation, our support team is with you at every step.",
    },
  ];

  return (
    <>
      <Header />

      {/* SEO Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: "About Career Vidya",
            url: "https://careervidya.in/aboutus",
            mainEntity: {
              "@type": "EducationalOrganization",
              name: "Career Vidya",
              url: "https://careervidya.in",
              logo: "https://careervidya.in/images/logo.png",
              sameAs: [
                "https://www.facebook.com/Career-Vidya",
                "https://www.instagram.com/career_vidya/",
                "https://x.com/CareerVidya",
                "https://youtube.com/@careervidya02",
              ],
            },
          }),
        }}
      />

      {/* Hero Section */}
      <section className="relative isolate flex min-h-[200px] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFF6FF] via-white to-[#FFF7ED] sm:min-h-[230px] md:min-h-[260px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-40 w-40 rounded-full bg-blue-200/40 blur-3xl sm:h-56 sm:w-56"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -right-16 h-44 w-44 rounded-full bg-orange-200/40 blur-3xl sm:h-60 sm:w-60"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-7 text-center sm:px-6 sm:py-9 md:py-10">
          <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1.5 text-xs font-bold tracking-wider text-[#1E40AF] shadow-sm backdrop-blur-sm sm:px-4 sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-[var(--cv-accent)]" />
            ABOUT CAREER VIDYA
          </span>

          <h1 className="mb-3 text-2xl font-black leading-tight tracking-tight text-[var(--cv-primary)] sm:text-3xl md:text-4xl lg:text-5xl">
            About Career Vidya
          </h1>

          <p className="mx-auto max-w-3xl text-sm font-medium leading-relaxed text-slate-600 sm:text-base md:text-lg">
            Transforming ideas into impactful digital learning solutions with
            trust, innovation, and excellence.
          </p>

          <div
            aria-hidden="true"
            className="mx-auto mt-4 h-1 w-16 rounded-full bg-gradient-to-r from-[#1E40AF] to-[var(--cv-accent)] sm:w-20"
          />
        </div>
      </section>

      {/* Counter Section */}
      <section className="w-full py-2 sm:py-3">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <Counter />
        </div>
      </section>

      {/* Main Content */}
      <main className="w-full bg-gray-50 px-4 py-7 sm:px-6 sm:py-9">
        <div className="mx-auto w-full max-w-7xl">
          {/* Mission, Values and What We Do */}
          <section aria-label="About Career Vidya" className="w-full">
            <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
              {infoCards.map((card) => (
                <article
                  key={card.title}
                  className="group flex h-full w-full rounded-2xl border border-blue-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg sm:p-6"
                >
                  <div className="flex w-full flex-col items-center text-center">
                    <div className="mb-3 flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1E40AF] transition-colors duration-300 group-hover:bg-orange-50 group-hover:text-[var(--cv-accent)] sm:h-16 sm:w-16">
                      {React.cloneElement(card.icon, {
                        className: "h-8 w-8 sm:h-9 sm:w-9",
                      })}
                    </div>

                    <h2 className="mb-2 text-lg font-bold text-[var(--cv-primary)] sm:text-xl">
                      {card.title}
                    </h2>

                    <p className="text-sm leading-6 text-slate-600 sm:leading-7">
                      {card.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Why Students Trust Us */}
          <section className="mt-10 w-full sm:mt-12">
            <div className="mx-auto mb-6 w-full text-center sm:mb-8">
              <span className="mb-2 inline-block text-xs font-bold uppercase tracking-[0.2em] text-[var(--cv-accent)] sm:text-sm">
                Why Career Vidya
              </span>

              <h2 className="text-2xl font-extrabold leading-tight text-[var(--cv-primary)] sm:text-3xl md:text-4xl">
                Why Students Trust Us
              </h2>

              <p className="mx-auto mt-3 max-w-3xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                Thousands of students rely on us every year to make one of the
                most important decisions of their lives.
              </p>
            </div>

            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {trustPoints.map((point) => (
                <article
                  key={point.title}
                  className="group w-full rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-100 hover:shadow-lg sm:p-6"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--cv-primary)] to-[#2563EB] text-white shadow-sm transition-all duration-300 group-hover:from-[#1E40AF] group-hover:to-[var(--cv-accent)] sm:h-14 sm:w-14">
                    {point.icon}
                  </div>

                  <h3 className="mb-2 text-base font-bold text-[var(--cv-primary)] sm:text-lg">
                    {point.title}
                  </h3>

                  <p className="text-sm leading-6 text-slate-600">
                    {point.description}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Contact Sections */}
          <section className="mt-8 w-full space-y-6 sm:mt-10 sm:space-y-7">
            <ContactBanner />
            <Getintuch />
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
