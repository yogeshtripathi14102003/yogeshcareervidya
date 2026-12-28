"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Star, MessageSquare, ChevronRight, ChevronLeft } from "lucide-react";
import Image from "next/image";
import { cldUrl } from "@/lib/cloudinary.js";
import GuestOnly from "@/features/auth/GuestOnly.jsx";

// Layout
import Header from "@/app/layout/Header";
import Footer from "@/app/layout/Footer.jsx";

// Auth
import { useAuth } from "@/context/AuthContext.jsx";

// Popups
import TalkToUniversity from "@/app/university/TalkToUniversity.jsx";
import DiscountPopup from "@/app/components/DiscountPopup.jsx";
import UniversityReviewSection from "@/app/components/UniversityReviewSection.jsx";

// Sections
import UniversityCertificate from "@/app/university/UniversityCertificate.jsx";
import UniversityHighlights from "@/app/university/UniversityHighlights.jsx";
import Approvel from "@/app/university/Approvel.jsx";
import FeesStructureSection from "@/app/university/Feesstracture.jsx";
import Eligibility from "@/app/university/Eligibility.jsx";
import FactsSection from "@/app/university/FactsSection.jsx";
import AdmissionProcess from "@/app/university/AdmissionProcess.jsx";
import FaqSection from "@/app/university/FaqSection.jsx";
import Requesttocallbackhome from "@/app/components/Requesttocallbackhome.jsx";

import CareerVidyaBenefits from "@/app/university/CareerBenefitsSection.jsx";
import EmiOptions from "@/app/university/EmiOptionsSection.jsx";
import LmsSection from "@/app/university/LmsSection.jsx";
import ExamPatternSection from "@/app/university/ExamPatternSection.jsx";

import { cleanHtml } from "@/lib/cleanHtml.js";
import { assetUrl } from "@/lib/api/assets.js";
import { useApplyAction, useAuthDialog } from "@/features/auth";
import UniversityCoupons from "./UniversityCoupons.jsx";
import Link from "next/link";
import RelatedBlogs from "@/features/catalog/components/RelatedBlogs.jsx";
import { CompareButton } from "@/features/catalog/components/Cards.jsx";
import CompareTray from "@/features/catalog/components/CompareTray.jsx";
import { Section } from "@/features/catalog/components/sections/SectionRenderer.jsx";
import { hiddenBlocks, slotSections } from "@/features/catalog/blocks.js";
import { feeLabel } from "@/features/catalog/format.js";

const SITE_URL = "https://careervidya.in";

const getImagePath = (path) => {
  return assetUrl(path, "/fallback-logo.png");
};

const stripHtml = (html) => {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
};

const extractNumericPrice = (feesString) => {
  if (!feesString) return null;
  const cleaned = String(feesString).replace(/[^0-9]/g, "");
  if (!cleaned) return null;
  return cleaned.substring(0, 7) || null;
};

const TABS_HEIGHT = 60;
const SCROLL_OFFSET = TABS_HEIGHT + 20;

// preview: admin "how will it look" frame — no popups.
export default function UniversityDetail({ initialData, graph, preview = false }) {
  const [data] = useState(initialData);
  // Admin page builder: hidden blocks + custom sections placed after a block.
  const hidden = hiddenBlocks(data?.layout);
  const slots = slotSections(data?.sections || [], data?.layout || [], "faq");
  const slot = (key) => (slots[key]?.length ? slots[key].map((sec) => <Section key={sec.id} section={sec} />) : null);
  // Course name → its catalog entry (course page link, fees, specialization pages).
  const linked = new Map((graph?.courses || []).map((c) => [String(c._id), c]));
  const linkedOf = (course) => (course?.courseId && linked.get(String(course.courseId))) || null;
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupType, setPopupType] = useState("apply");
  const [activeTab, setActiveTab] = useState("Overview");

  const { isAuthenticated, isLoading: authLoading } = useAuth();

  // Sign-up from this page starts with this university selected.
  const signupDefaults = data?._id ? { university: String(data._id) } : undefined;
  const apply = useApplyAction({ defaults: signupDefaults });
  const { openAuth } = useAuthDialog();


  const [hideHeader, setHideHeader] = useState(false);
  const lastScrollYRef = useRef(0);
  const headerBoxRef = useRef(null);

  const tabsScrollRef = useRef(null);
  const overviewRef = useRef(null);
  const certificateRef = useRef(null);
  const coursesRef = useRef(null);
  const highlightRef = useRef(null);
  const careerBenefitsRef = useRef(null);
  const approvalRef = useRef(null);
  const feesRef = useRef(null);
  const emiRef = useRef(null);
  const eligibilityRef = useRef(null);
  const lmsRef = useRef(null);
  const examPatternRef = useRef(null);
  const factsRef = useRef(null);
  const admissionRef = useRef(null);
  const faqRef = useRef(null);

  const tabs = [
    { id: "Overview", slug: "overview", ref: overviewRef },
    { id: "Certificate", slug: "certificate", ref: certificateRef },
    { id: "Courses", slug: "courses", ref: coursesRef },
    { id: "Key Highlight", slug: "key-highlight", ref: highlightRef },
    { id: "Career Benefits", slug: "career-benefits", ref: careerBenefitsRef },
    { id: "Approval", slug: "approval", ref: approvalRef },
    { id: "Fee Structure", slug: "fee-structure", ref: feesRef },
    { id: "EMI Options", slug: "emi-options", ref: emiRef },
    { id: "Eligibility", slug: "eligibility", ref: eligibilityRef },
    { id: "LMS", slug: "lms", ref: lmsRef },
    { id: "Exam Pattern", slug: "exam-pattern", ref: examPatternRef },
    { id: "Admission Process", slug: "admission-process", ref: admissionRef },
    { id: "Placement", slug: "placement", ref: factsRef },
    { id: "FAQ", slug: "faq", ref: faqRef },
  ];

  // "apply" → dashboard (sign-up first if needed). "talk" → contact popup,
  // shown after sign-up when the visitor isn't logged in yet.
  const openActionPopup = useCallback(
    (type) => {
      if (authLoading) return;
      if (type !== "talk") return apply();
      const showTalk = () => {
        setPopupType("talk");
        setPopupOpen(true);
      };
      if (isAuthenticated) showTalk();
      else openAuth({ onSuccess: showTalk, defaults: signupDefaults });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isAuthenticated, authLoading, apply, openAuth]
  );

  const scrollToSlug = useCallback((slug, updateHash = true) => {
    const tab = tabs.find((t) => t.slug === slug);
    if (!tab || !tab.ref.current) return;
    const y =
      tab.ref.current.getBoundingClientRect().top +
      window.pageYOffset -
      SCROLL_OFFSET;
    window.scrollTo({ top: y, behavior: "smooth" });
    setActiveTab(tab.id);
    if (updateHash) {
      window.history.replaceState(null, "", `#${slug}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTabClick = (tab) => scrollToSlug(tab.slug, true);

  const scrollTabsRow = (direction) => {
    if (!tabsScrollRef.current) return;
    const amount = 220;
    tabsScrollRef.current.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      setTimeout(() => scrollToSlug(hash, false), 100);
    }
  }, [scrollToSlug]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + SCROLL_OFFSET;
      for (let i = tabs.length - 1; i >= 0; i--) {
        const ref = tabs[i].ref;
        if (ref?.current) {
          const elementTop = ref.current.offsetTop;
          if (scrollPosition >= elementTop) {
            setActiveTab(tabs[i].id);
            break;
          }
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✅ Header hide/show on scroll
  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    let ticking = false;
    const handleHeaderScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        const lastScrollY = lastScrollYRef.current;
        const scrollDiff = currentScrollY - lastScrollY;
        if (currentScrollY < 80) {
          setHideHeader(false);
        } else if (Math.abs(scrollDiff) > 5) {
          setHideHeader(scrollDiff > 0);
        }
        lastScrollYRef.current = currentScrollY;
        ticking = false;
      });
    };
    window.addEventListener("scroll", handleHeaderScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleHeaderScroll);
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace("#", "");
      if (hash) scrollToSlug(hash, false);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [scrollToSlug]);

  useEffect(() => {
    const isLocked = popupOpen;
    if (isLocked) {
      const scrollY = window.scrollY;
      document.body.dataset.scrollY = String(scrollY);
      document.body.style.position = "fixed";
      document.body.style.top = `-${scrollY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
      document.body.style.overflow = "hidden";
    } else {
      const scrollY = parseInt(document.body.dataset.scrollY || "0", 10);
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
      delete document.body.dataset.scrollY;
      window.scrollTo(0, scrollY);
    }
    return () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
    };
  }, [popupOpen]);

  if (!data) {
    return (
      <div
        className="p-10 text-center font-semibold"
        style={{ background: "#fff", color: "var(--cv-neutral-dark)" }}
      >
        University not found.
      </div>
    );
  }

  const reviewsCount =
    data.reviewsCount ||
    (data._id ? 500 + (parseInt(data._id.slice(-3), 16) % 300) : 650);

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Universities",
        item: `${SITE_URL}/university`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: data.name,
        item: `${SITE_URL}/university/${data.slug}`,
      },
    ],
  };

  const cleanDesc =
    stripHtml(data.description).substring(0, 160) ||
    `Explore ${data.name} online programs, courses, fees, eligibility, and admission process.`;

  const universitySchema = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: data.name,
    alternateName: `${data.name} Online`,
    url: `${SITE_URL}/university/${data.slug}`,
    logo: data.universityImage
      ? getImagePath(data.universityImage)
      : `${SITE_URL}/images/fallback-logo.png`,
    description: cleanDesc,
    address: { "@type": "PostalAddress", addressCountry: "IN" },
    ...(data.rating && reviewsCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: String(data.rating),
            reviewCount: String(reviewsCount),
            bestRating: "5",
            worstRating: "1",
          },
        }
      : {}),
  };

  const courseSchema =
    data.courses?.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `Online Programs at ${data.name}`,
          itemListElement: data.courses.map((course, index) => {
            const numericPrice = extractNumericPrice(course.fees);
            return {
              "@type": "ListItem",
              position: index + 1,
              item: {
                "@type": "Course",
                name: course.name,
                description:
                  course.details ||
                  `${course.name} online program at ${data.name}`,
                provider: {
                  "@type": "EducationalOrganization",
                  name: data.name,
                  sameAs: `${SITE_URL}/university/${data.slug}`,
                },
                hasCourseInstance: {
                  "@type": "CourseInstance",
                  courseMode: "online",
                  courseWorkload: course.duration || "N/A",
                },
                ...(numericPrice
                  ? {
                      offers: {
                        "@type": "Offer",
                        price: numericPrice,
                        priceCurrency: "INR",
                        availability: "https://schema.org/InStock",
                        description: course.fees,
                      },
                    }
                  : {}),
              },
            };
          }),
        }
      : null;

  return (
    <>
      {/* ✅ OUTER DIV — overflow-x-hidden safety */}
      <div
        className="min-h-screen w-full overflow-x-hidden"
        style={{ background: "#fff", color: "var(--cv-neutral-dark)" }}
      >
        {/* SEO Schemas */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(universitySchema) }}
        />
        {courseSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(courseSchema) }}
          />
        )}

        {/* ═══════════════════════════════════════════════
            ✅ HEADER — Sticky + Hide/Show (Safe version)
        ═══════════════════════════════════════════════ */}
        {/* Hidden by moving `top`, not with transform: a transform here would pin the
            phone's bottom menu (position: fixed, inside Header) to this box, at the top. */}
        <div
          ref={headerBoxRef}
          className="sticky z-[60] w-full max-w-full overflow-x-clip"
          style={{
            top: hideHeader ? -(headerBoxRef.current?.offsetHeight || 120) : 0,
            transition: "top 0.3s ease-in-out",
          }}
        >
          <Header />
        </div>

        {/* ═══════════════════════════════════════════════
            HERO
        ═══════════════════════════════════════════════ */}
        <section
          className="relative w-full overflow-hidden bg-no-repeat bg-center shadow-lg"
          style={{
            backgroundImage: `url(${getImagePath(
              cldUrl(data.background?.backgroundImage, 1920)
            )})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
          aria-labelledby="university-name"
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(135deg, rgba(168, 168, 182, 0.75) 0%, rgba(190, 196, 210, 0.65) 100%)",
            }}
          ></div>

          <div className="relative z-10 w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12 xl:px-20 py-8 sm:py-10 lg:py-14">
            <div className="max-w-4xl">
              <h1
                id="university-name"
                className="!text-white text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold mb-2 leading-tight"
              >
                {data.name}
              </h1>

              <p className="sr-only">{cleanDesc}</p>

              <div className="flex items-center mb-3 sm:mb-4 text-xs sm:text-sm">
                <Star
                  fill="var(--cv-accent)"
                  color="var(--cv-accent)"
                  size={16}
                  className="mr-1"
                  aria-hidden="true"
                />
                {Number.isFinite(reviewsCount) && (
                  <span className="!text-white font-bold text-base sm:text-lg">
                    ({reviewsCount} Reviews)
                  </span>
                )}
              </div>

              <div className="mb-4 sm:mb-5">
                <div className="relative h-[60px] w-[120px] sm:h-[75px] sm:w-[150px] bg-white rounded-xl shadow-2xl overflow-hidden p-2">
                  <Image
                    src={getImagePath(data.universityImage)}
                    alt={`${data.name} official logo`}
                    fill
                    className="object-contain p-2"
                    priority
                    sizes="150px"
                  />
                </div>
              </div>

              {data.approvals?.length > 0 && (
                <div
                  className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 sm:gap-4 mb-5 sm:mb-6 max-w-2xl"
                  aria-label="University approvals"
                >
                  {data.approvals.slice(0, 6).map((approval, index) => (
                    <div key={index} className="flex flex-col items-center">
                      <div className="relative w-full h-10 sm:h-12 bg-white rounded-lg p-1 shadow-md flex items-center justify-center overflow-hidden">
                        <Image
                          src={getImagePath(approval.logo)}
                          alt={`${approval.name || "Approval"} logo`}
                          fill
                          className="object-contain"
                          sizes="80px"
                        />
                      </div>
                      <p className="!text-white text-[9px] sm:text-[10px] md:text-[11px] font-semibold text-center leading-tight mt-1.5 break-words w-full">
                        {approval.name}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                <GuestOnly>
                <button
                  className="cursor-pointer w-full sm:flex-1 text-white font-bold py-3 rounded-xl transition-all shadow-lg text-xs sm:text-sm uppercase disabled:opacity-60"
                  onClick={() => openActionPopup("apply")}
                  disabled={authLoading}
                  aria-label={`Apply now for ${data.name}`}
                  style={{
                    background: "var(--cv-grad-cta)",
                    boxShadow: "0 8px 20px rgba(193, 83, 4, 0.35)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "var(--cv-grad-cta-hover)";
                    e.currentTarget.style.transform = "translateY(-2px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "var(--cv-grad-cta)";
                    e.currentTarget.style.transform = "translateY(0)";
                  }}
                >
                  {authLoading ? "Loading..." : "Apply Now →"}
                </button>
                </GuestOnly>

                <button
                  className="w-full sm:flex-1 bg-white font-bold py-3 rounded-xl transition-all shadow-lg text-xs sm:text-sm uppercase flex items-center justify-center disabled:opacity-60"
                  onClick={() => openActionPopup("talk")}
                  disabled={authLoading}
                  aria-label={`Talk to ${data.name}`}
                  style={{ color: "var(--cv-primary)" }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "var(--cv-primary-light)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "#fff";
                  }}
                >
                  <MessageSquare size={18} className="mr-2" aria-hidden="true" />
                  Talk to University
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════
            ✅ STICKY TABS NAV — Wapas laaya + Safe version
        ═══════════════════════════════════════════════ */}
        <nav
          className="sticky top-0 z-50 w-full max-w-full backdrop-blur-md overflow-x-clip"
          aria-label="University page sections"
          style={{
            background: "rgba(255,255,255,0.95)",
            borderBottom: "1px solid var(--cv-neutral-border)",
            boxShadow: "0 2px 10px -4px rgba(30,58,138,0.1)",
          }}
        >
          <div className="w-full max-w-[1800px] mx-auto relative flex items-center px-2 sm:px-4">
            <button
              type="button"
              onClick={() => scrollTabsRow("left")}
              aria-label="Scroll tabs left"
              className="shrink-0 flex items-center justify-center w-8 h-8 md:w-9 md:h-9 rounded-full bg-white transition-colors"
              style={{ color: "var(--cv-neutral-mid)" }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "var(--cv-primary)";
                e.currentTarget.style.background = "var(--cv-primary-light)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "var(--cv-neutral-mid)";
                e.currentTarget.style.background = "#fff";
              }}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>

            <div
              ref={tabsScrollRef}
              className="tabs-scroll-row flex items-center gap-4 sm:gap-5 md:gap-7 overflow-x-auto whitespace-nowrap px-2 py-2.5 scroll-smooth flex-1"
            >
              {tabs.map((tab, index) => {
                const isActive = activeTab === tab.id;
                return (
                  <a
                    key={index}
                    href={`#${tab.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleTabClick(tab);
                    }}
                    aria-current={isActive ? "true" : undefined}
                    className="inline-block pb-1.5 border-b-[2.5px] text-xs sm:text-sm md:text-[15px] whitespace-nowrap cursor-pointer transition-colors"
                    style={{
                      color: isActive
                        ? "var(--cv-primary)"
                        : "var(--cv-neutral-mid)",
                      fontWeight: isActive ? 700 : 500,
                      borderColor: isActive
                        ? "var(--cv-primary)"
                        : "transparent",
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.color = "var(--cv-neutral-dark)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.color = "var(--cv-neutral-mid)";
                      }
                    }}
                  >
                    {tab.id}
                  </a>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollTabsRow("right")}
              aria-label="Scroll tabs right"
              className="shrink-0 flex items-center justify-center w-8 h-8 md:w-9 md:h-9 rounded-full bg-white transition-colors"
              style={{ color: "var(--cv-neutral-mid)" }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "var(--cv-primary)";
                e.currentTarget.style.background = "var(--cv-primary-light)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "var(--cv-neutral-mid)";
                e.currentTarget.style.background = "#fff";
              }}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>

          <style jsx>{`
            .tabs-scroll-row::-webkit-scrollbar {
              display: none;
            }
            .tabs-scroll-row {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}</style>
        </nav>

        {/* ═══════════════════════════════════════════════
            MAIN CONTENT
        ═══════════════════════════════════════════════ */}
        <main className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-12 space-y-8 sm:space-y-10 lg:space-y-12 overflow-x-hidden">
          {/* 1. OVERVIEW */}
          <section
            hidden={hidden.has("overview") || undefined}
            id="overview"
            ref={overviewRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
            aria-labelledby="overview-heading"
          >
            <div
              className="bg-white rounded-2xl p-5 sm:p-6 lg:p-8 shadow-sm"
              style={{ border: "1px solid var(--cv-neutral-border)" }}
            >
              <h2
                id="overview-heading"
                className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-4 sm:mb-6"
                style={{ color: "var(--cv-primary)" }}
              >
                Overview of {data.name}
              </h2>
              <div
                className="rich-content"
                dangerouslySetInnerHTML={{
                  __html: cleanHtml(
                    data.description || "No description available."
                  ),
                }}
              />
            </div>
          </section>
          {slot("overview")}

          {/* 2. CERTIFICATE */}
          <section
            hidden={hidden.has("certificate") || undefined}
            id="certificate"
            ref={certificateRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <UniversityCertificate data={data} />
          </section>
          {slot("certificate")}

          {/* 3. COURSES */}
          <section
            hidden={hidden.has("courses") || undefined}
            id="courses"
            ref={coursesRef}
            className="shadow-lg rounded-2xl overflow-hidden"
            style={{
              scrollMarginTop: `${SCROLL_OFFSET}px`,
              border: "1px solid var(--cv-neutral-border)",
            }}
            aria-labelledby="courses-heading"
          >
            <h2
              id="courses-heading"
              className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold p-4 sm:p-5 text-center uppercase tracking-wide"
              style={{
                color: "var(--cv-primary)",
                background: "#fff",
                borderBottom: "3px solid var(--cv-primary)",
              }}
            >
              Explore Online Programs at {data.name}
            </h2>

            <div className="bg-white p-2">
              {data.courses?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2">
                  {data.courses.map((course, index) => (
                    <div
                      key={index}
                      className="transition border-b"
                      style={{
                        borderColor: "var(--cv-neutral-border)",
                        borderRight:
                          index % 2 === 0
                            ? "1px solid var(--cv-neutral-border)"
                            : "none",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background =
                          "var(--cv-neutral-light)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "#fff")
                      }
                    >
                      <div className="p-4 sm:p-5 flex items-center justify-between gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
                        <span className="flex-1 min-w-0">
                          {linkedOf(course) ? (
                            <Link href={`/course/${linkedOf(course).slug}`} className="font-bold text-sm sm:text-base break-words hover:underline" style={{ color: "var(--cv-primary)" }}>
                              {course.name}
                            </Link>
                          ) : (
                            <span className="font-bold text-sm sm:text-base break-words" style={{ color: "var(--cv-primary)" }}>{course.name}</span>
                          )}
                          {linkedOf(course) && (feeLabel(linkedOf(course).fees) || linkedOf(course).duration) && (
                            <span className="mt-0.5 block text-xs text-slate-500">
                              {[feeLabel(linkedOf(course).fees), linkedOf(course).duration].filter(Boolean).join(" · ")}
                            </span>
                          )}
                          {linkedOf(course)?.specializations?.length > 0 && (
                            <span className="mt-1.5 flex flex-wrap gap-1">
                              {linkedOf(course).specializations.slice(0, 6).map((sp) => (
                                <Link key={sp.slug} href={sp.url} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-[var(--cv-primary)]/10 hover:text-[var(--cv-primary)]">{sp.name}</Link>
                              ))}
                              {linkedOf(course).specializations.length > 6 && <Link href={`/course/${linkedOf(course).slug}#specializations`} className="px-1 text-[11px] font-semibold text-[var(--cv-primary)] hover:underline">+{linkedOf(course).specializations.length - 6} more</Link>}
                            </span>
                          )}
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                        {linkedOf(course) && (
                          <Link href={`/course/${linkedOf(course).slug}`} aria-label={`${course.name} course details`} className="whitespace-nowrap rounded-full border border-slate-300 px-3 py-1.5 text-[10px] font-bold text-slate-700 hover:border-[var(--cv-primary)] hover:text-[var(--cv-primary)] sm:text-xs">
                            Course details
                          </Link>
                        )}
                        <GuestOnly>
                        <button
                          onClick={() => openActionPopup("apply")}
                          disabled={authLoading}
                          aria-label={`Apply for ${course.name}`}
                          className="cursor-pointer text-white text-[10px] sm:text-xs font-bold py-1.5 px-3 rounded-full transition-all whitespace-nowrap flex items-center gap-1 disabled:opacity-60"
                          style={{
                            background: "var(--cv-grad-cta)",
                            boxShadow: "0 4px 12px rgba(193, 83, 4, 0.3)",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background =
                              "var(--cv-grad-cta-hover)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background =
                              "var(--cv-grad-cta)";
                          }}
                        >
                          Apply Now
                          <ChevronRight size={12} aria-hidden="true" />
                        </button>
                        </GuestOnly>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p
                  className="p-6 text-center text-sm"
                  style={{ color: "var(--cv-neutral-mid)" }}
                >
                  No courses listed yet.
                </p>
              )}
            </div>
          </section>
          {slot("courses")}

          {/* 4-14 Sections */}
          <section
            hidden={hidden.has("key-highlight") || undefined}
            id="key-highlight"
            ref={highlightRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <UniversityHighlights data={data} />
          </section>
          {slot("key-highlight")}

          <section
            hidden={hidden.has("career-benefits") || undefined}
            id="career-benefits"
            ref={careerBenefitsRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <CareerVidyaBenefits data={data} />
          </section>
          {slot("career-benefits")}

          <section
            hidden={hidden.has("approval") || undefined}
            id="approval"
            ref={approvalRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <Approvel data={data} />
          </section>
          {slot("approval")}

          <section
            hidden={hidden.has("fee-structure") || undefined}
            id="fee-structure"
            ref={feesRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <FeesStructureSection data={data} />
          </section>
          {slot("fee-structure")}

          {!hidden.has("coupons") && <UniversityCoupons universityId={data?._id} universityName={data?.name} slug={data?.slug} />}
          {slot("coupons")}

          <section
            hidden={hidden.has("emi-options") || undefined}
            id="emi-options"
            ref={emiRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <EmiOptions data={data} />
          </section>
          {slot("emi-options")}

          <section
            hidden={hidden.has("eligibility") || undefined}
            id="eligibility"
            ref={eligibilityRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <Eligibility slug={data.slug} data={data} />
          </section>
          {slot("eligibility")}

          <section
            hidden={hidden.has("lms") || undefined}
            id="lms"
            ref={lmsRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <LmsSection data={data} />
          </section>
          {slot("lms")}

          <section
            hidden={hidden.has("exam-pattern") || undefined}
            id="exam-pattern"
            ref={examPatternRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <ExamPatternSection data={data} />
          </section>
          {slot("exam-pattern")}

          <section
            hidden={hidden.has("admission-process") || undefined}
            id="admission-process"
            ref={admissionRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <AdmissionProcess data={data} />
          </section>
          {slot("admission-process")}

          <section
            hidden={hidden.has("placement") || undefined}
            id="placement"
            ref={factsRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <FactsSection data={data} />
          </section>
          {slot("placement")}

          <section
            hidden={hidden.has("faq") || undefined}
            id="faq"
            ref={faqRef}
            style={{ scrollMarginTop: `${SCROLL_OFFSET}px` }}
          >
            <FaqSection data={data} />
          </section>
          {slot("faq")}
          {slot("end")}
        </main>

        {!hidden.has("blogs") && <RelatedBlogs blogs={graph?.blogs} title={`Articles about ${data?.name}`} />}
        {slot("blogs")}
        {!hidden.has("similar") && graph?.similarUniversities?.length > 0 && (
          <section aria-labelledby="similar-unis" className="mx-auto my-8 w-full max-w-[1400px] px-5 lg:w-[90%]">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <h2 id="similar-unis" className="text-xl font-bold text-slate-900">Universities similar to {data?.name}</h2>
              <CompareButton university={{ _id: data?._id, name: data?.name, slug: data?.slug, image: data?.universityImage }} />
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {graph.similarUniversities.map((u) => (
                <li key={u.slug} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3">
                  <Link href={`/university/${u.slug}`} className="min-w-0 text-sm font-semibold text-slate-900 hover:text-[var(--cv-primary)]">
                    <span className="line-clamp-2">{u.name}</span>
                    {u.approvals?.length > 0 && <span className="block truncate text-xs font-normal text-slate-500">{u.approvals.join(", ")}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {slot("similar")}
        <CompareTray />

        <Requesttocallbackhome />

        {/* POPUPS */}

        {popupOpen && popupType === "talk" && (
          <TalkToUniversity
            open={popupOpen}
            onClose={() => setPopupOpen(false)}
            universityName={data.name}
            phone={data.contactNumber || "+919319998717"}
            whatsapp={data.whatsappNumber || "+919319998717"}
          />
        )}
      </div>

      <UniversityReviewSection />
      <Footer />
      {!preview && <DiscountPopup />}
    </>
  );
}