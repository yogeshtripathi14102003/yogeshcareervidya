"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import api from "@/lib/api";
import { useT } from "@/context/PreferencesContext.jsx";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

export default function Footer() {
  const t = useT();
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  /* Newsletter State */
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  /* Courses State */
  const [pgCourses, setPgCourses] = useState([]);
  const [ugCourses, setUgCourses] = useState([]);
  const [diplomaCourses, setDiplomaCourses] = useState([]);

  useEffect(() => {
    setMounted(true);

    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();

    window.addEventListener("resize", checkMobile);

    return () => {
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  /* Fetch Courses Logic */
  useEffect(() => {
    const fetchFooterCourses = async () => {
      try {
        const res = await api.get(ENDPOINTS.course.root);

        const allCourses = (res.data?.courses || []).sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );

        setPgCourses(
          allCourses.filter(
            (c) =>
              c.category === "PG" ||
              c.level === "PG" ||
              c.programType === "PG" ||
              c.type === "PG"
          )
        );

        setUgCourses(
          allCourses.filter(
            (c) =>
              c.category === "UG" ||
              c.level === "UG" ||
              c.programType === "UG" ||
              c.type === "UG"
          )
        );

        setDiplomaCourses(
          allCourses.filter(
            (c) =>
              c.category === "Diploma" ||
              c.level === "Diploma" ||
              c.type === "Certificate" ||
              c.type === "Diploma"
          )
        );
      } catch (err) {
        console.error("Footer Course Error:", err);
      }
    };

    fetchFooterCourses();
  }, []);

  /* Newsletter Subscribe */
  const handleSubscribe = async () => {
    if (!email.trim()) {
      setMessage("Please enter your email");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(ENDPOINTS.newsletter.subscribe, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      const data = await res.json();

      setMessage(data?.msg || "Subscribed successfully!");
      setEmail("");
    } catch (error) {
      console.error("Newsletter Error:", error);
      setMessage("Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  /* Prevent Hydration Mismatch */
  if (!mounted) {
    return (
      <footer className="bg-[#000d2d] min-h-[200px]">
        &nbsp;
      </footer>
    );
  }

  /* Social Links */
  const socials = [
    {
      name: "WhatsApp",
      url: "https://wa.me/9289716667",
      img: "/images/whatshap.png",
    },
    {
      name: "LinkedIn",
      url: "https://www.linkedin.com/company/career-vidya/",
      img: "/images/i5.png",
    },
    {
      name: "X",
      url: "https://x.com/CareerVidya",
      img: "/images/i4.png",
    },
    {
      name: "Instagram",
      url: "https://www.instagram.com/career_vidya/",
      img: "/images/i3.png",
    },
    {
      name: "Facebook",
      url: "https://www.facebook.com/Career-Vidya",
      img: "/images/i2.png",
    },
    {
      name: "YouTube",
      url: "https://youtube.com/@careervidya02",
      img: "/images/i1.png",
    },
  ];

  return (
    <footer className="bg-[#000d2d] text-white pt-16 pb-8 font-sans">
      <div className="max-w-7xl mx-auto px-6">

        {/* =========================================
            TOP ROW: OFFICES + QUICK LINKS + NEWSLETTER
        ========================================== */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 mb-12">

          {/* =====================================
              OFFICE LOCATIONS
          ====================================== */}
          <div className="space-y-6">

            {/* HEAD OFFICE */}
            <div>
              <h3 className="text-lg font-bold mb-4 border-b border-gray-600 pb-2 inline-block w-full">
                {t("Head Office (Noida)")}
              </h3>

              <p className="text-gray-300 text-sm leading-relaxed">
                SF-27, 2nd Floor, Gaur City Center
                <br />
                Greater Noida, UP 201318
              </p>

              <p className="text-gray-300 text-sm mt-2">
                📞 +91 9289712364
              </p>

              {/* SOCIAL ICONS */}
              <div className="flex items-center gap-3 mt-4">
                {socials.map((item) => (
                  <Link
                    key={item.name}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.name}
                    className="
                      w-9 h-9
                      rounded-full
                      bg-white
                      border border-gray-300
                      flex items-center justify-center
                      shadow-sm
                      hover:scale-110
                      hover:bg-gray-100
                      transition-all duration-300
                    "
                  >
                    <Image
                      src={item.img}
                      alt={item.name}
                      width={19}
                      height={19}
                      className="object-contain"
                    />
                  </Link>
                ))}
              </div>
            </div>

            {/* CORPORATE OFFICE */}
            <div>
              <h3 className="text-lg font-bold mb-4 border-b border-gray-600 pb-2 inline-block w-full">
                {t("Corporate Office")}
              </h3>

              <p className="text-gray-300 text-sm leading-relaxed">
                H-160, Sector 63, Noida - 201305
              </p>

              <p className="text-gray-300 text-sm mt-2">
                📧 Info@careervidya.in
              </p>
            </div>

          </div>

          {/* =====================================
              QUICK LINKS
          ====================================== */}
          <div>
            <h3 className="text-lg font-bold mb-4 border-b border-gray-200 pb-2 inline-block w-full">
              {t("Quick Links")}
            </h3>

            <ul className="space-y-3 mt-4 text-gray-300 text-sm">
              <li>
                <Link
                  href="/about-us"
                  className="hover:text-white transition"
                >
                  {t("About Us")}
                </Link>
              </li>

              <li>
                <Link
                  href="/contact-us"
                  className="hover:text-white transition"
                >
                  {t("Contact Us")}
                </Link>
              </li>

              <li>
                <Link
                  href="/career"
                  className="hover:text-white transition"
                >
                  {t("Careers")}
                </Link>
              </li>

              <li>
                <Link
                  href="/counsellor-login"
                  className="hover:text-white transition"
                >
                  {t("Counselors Login")}
                </Link>
              </li>

              <li>
                <Link
                  href="/blog"
                  className="hover:text-white transition"
                >
                  {t("Latest Blogs")}
                </Link>
              </li>
            </ul>
          </div>

          {/* =====================================
              NEWSLETTER
          ====================================== */}
          <div>
            <h3 className="text-lg font-bold mb-4 border-b border-gray-600 pb-2 inline-block w-full">
              {t("Newsletter")}
            </h3>

            <p className="text-gray-300 text-sm mt-4 mb-6">
              {t("Subscribe to our newsletter for updates")}
            </p>

            <div className="flex flex-col gap-4">
              <input
                type="email"
                placeholder={t("Your email address")}
                className="
                  w-full
                  bg-[#001642]
                  border border-gray-700
                  rounded-md
                  py-4 px-4
                  text-white
                  focus:outline-none
                  focus:border-blue-500
                  placeholder:text-gray-500
                "
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSubscribe();
                  }
                }}
              />

              <button
                onClick={handleSubscribe}
                disabled={loading}
                className="
                  w-full
                  bg-white
                  text-black
                  font-bold
                  py-4
                  rounded-full
                  hover:bg-gray-200
                  transition
                  text-md
                  disabled:opacity-60
                  disabled:cursor-not-allowed
                "
              >
                {loading ? "..." : t("Subscribe Now")}
              </button>

              {message && (
                <p className="text-[10px] text-center text-orange-400">
                  {message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* =========================================
            MIDDLE ROW: DYNAMIC COURSES
        ========================================== */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 border-t border-gray-800 pt-10 mb-10">

          {/* PG COLUMN */}
          <div>
            <h4 className="text-white font-bold mb-4 text-md">
              {t("PG Programs")}
            </h4>

            <ul className="space-y-2 text-sm text-gray-300 max-h-52 overflow-y-auto custom-scrollbar">
              {pgCourses.map((c) => (
                <li key={c._id}>
                  <Link
                    href={`/course/${c.slug}`}
                    className="hover:text-white transition"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* UG COLUMN */}
          <div>
            <h4 className="text-white font-bold mb-4 text-md">
              {t("UG Programs")}
            </h4>

            <ul className="space-y-2 text-sm text-gray-300 max-h-52 overflow-y-auto custom-scrollbar">
              {ugCourses.map((c) => (
                <li key={c._id}>
                  <Link
                    href={`/course/${c.slug}`}
                    className="hover:text-white transition"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* DIPLOMA COLUMN */}
          <div>
            <h4 className="text-white font-bold mb-4 text-md">
              {t("Diploma & Certificates")}
            </h4>

            <ul className="space-y-2 text-sm text-gray-300 max-h-52 overflow-y-auto custom-scrollbar">
              {diplomaCourses.map((c) => (
                <li key={c._id}>
                  <Link
                    href={`/course/${c.slug}`}
                    className="hover:text-white transition"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* =========================================
            BOTTOM SECTION: DISCLAIMER
        ========================================== */}
        <div className="border-t border-gray-800 pt-10 text-center">

          <h4 className="text-[var(--cv-accent-dark)] font-bold mb-3 text-base">
            {t("Disclaimer")}
          </h4>

          <p className="text-xs text-gray-200 max-w-3xl mx-auto leading-relaxed">
            Career Vidya Edu-Tech Pvt. Ltd. provides unbiased educational
            and career guidance for informational purposes only. We do not
            guarantee admissions, placements, or job outcomes. Users should
            verify course, fee, and institution details independently.
            Career Vidya is not liable for any loss or reliance on website
            content or third-party links.
          </p>

          <p className="mt-8 text-gray-200 text-[10px] tracking-widest uppercase">
            © {new Date().getFullYear()} CAREERVIDYA.IN | {t("ALL RIGHTS RESERVED")}
          </p>
        </div>
      </div>

      {/* TOP OFFER BANNER - DESKTOP ONLY */}
      {/* {!isMobile && <TopOfferBanner />} */}
    </footer>
  );
}

