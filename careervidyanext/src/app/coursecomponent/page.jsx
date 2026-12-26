import { ENDPOINTS } from "@/lib/api/endpoints.js";
import { API_URL } from "@/lib/api/apiUrl.js";
import { pageMetadata } from "@/lib/seo";
import { redirect } from "next/navigation";
import Header from "@/app/layout/Header";
import JobHeader from "@/app/layout/JobHeader";
import Footer from "@/app/layout/Footer";
import TeamSection from "@/app/components/TeamSection";
import Studentimageslider from "@/app/components/Studentimageslider";
import Getcourse from "@/app/components/Getcourse";
import FAQ from "@/app/components/FAQ";
import FLOW from "@/app/components/FLOW";
import Studentstrustus from "@/app/components/Studentstrustus";
import TestimonialsSlider from "@/app/components/TestimonialsSlider";
import LogoSlider from "@/app/components/LogoSlider";
import QueryPopup from "@/app/components/QueryPopup";
import Universityimage from "@/app/components/universityimage";
import ServiceSlider from "@/app/components/ServiceSlider";
import VideoSlider from "@/app/components/VideoSlider";
import Requesttocallbackhome from "@/app/components/Requesttocallbackhome";


export const metadata = pageMetadata("/coursecomponent");

const CAREER_URL = "https://jobportal.careervidya.in/";

export default function Page() {
  const modeData = {
    career: {
      eyebrow: "💼 CAREER FOCUS • 350+ Live Jobs",
      headline: <>Are You Ready for the Opportunity You Want? </>,
      subtext:
        "Get expert support to strengthen your resume and LinkedIn profile, prepare for interviews and approach relevant job opportunities with greater confidence.",
      dropdownLabel: "CAREER GOAL",
      options: [
        "Finding jobs & internships",
        "Resume & LinkedIn Profile Review",
        "Job-Ready Skill Development",
      ],
      btnText: "Go to Job Portal →",
      url: CAREER_URL,
    },

    vidya: {
      eyebrow: "📚 VIDYA FOCUS • 500+ Top Courses",
      headline: (
        <>
          Your Future Isn’t One Decision. <br />
          <span style={{ color: "var(--cv-accent)" }}>It’s a Series of Right Ones.</span>
        </>
      ),
      subtext:
        " ",
      dropdownLabel: "COURSE GOAL",
      options: [
        "Comparing Top Universities",
        "Choosing the Right Degree Course",
        "Free University Counseling",
      ],
      btnText: "Explore Website Courses →",
      url: "/courses",
    },
  };

  // Form submit hone par pehle lead save hogi, uske baad redirect
  async function submitLead(formData) {
    "use server";

    const formMode = formData.get("mode") === "career" ? "career" : "vidya";
    const payload = {
      name: String(formData.get("name") || "").trim(),
      mobile: String(formData.get("mobile") || "").trim(),
      goal: String(formData.get("goal") || ""),
      source: formMode,
    };

    // Name ya valid mobile ke bina na save hoga, na redirect
    const mobileDigits = payload.mobile.replace(/\D/g, "").slice(-10);
    if (payload.name.length < 2 || !/^[6-9]\d{9}$/.test(mobileDigits)) return;
    payload.mobile = mobileDigits;

    try {
      await fetch(`${API_URL}${ENDPOINTS.callback.quick}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
      });
    } catch (err) {
      console.error("Lead submit failed:", err);
    }

    // redirect try/catch ke bahar hi rakho
    redirect(modeData[formMode].url);
  }

  const renderHero = (m) => {
    const active = modeData[m];

    return (
      <div className={`cv-hero-bg mode-${m}`}>
        <section className={`cv-hero-center mode-${m}`}>
          <span className="cv-hero-badge">{active.eyebrow}</span>
          <h1 className="cv-hero-headline">{active.headline}</h1>
          <p className="cv-hero-subtext">{active.subtext}</p>
        </section>

        <div className={`cv-form-card mode-${m}`}>
          {/* Sirf mode change hoga — redirect nahi */}
          <div className="cv-switcher">
            <label
              htmlFor="cv-mode-career"
              className={`cv-switch-btn ${m === "career" ? "active" : ""}`}
            >
              💼 Career Portal
            </label>

            <label
              htmlFor="cv-mode-vidya"
              className={`cv-switch-btn ${m === "vidya" ? "active" : ""}`}
            >
              📚 Vidya Courses
            </label>
          </div>

          {/* Redirect sirf submit button dabane par (name + mobile ke baad) */}
          <form action={submitLead}>
            <input type="hidden" name="mode" value={m} />

            <div className="cv-input-group cv-float">
              <input
                id={`cv-name-${m}`}
                name="name"
                type="text"
                placeholder=" "
                required
                minLength={2}
                autoComplete="name"
              />
              <label htmlFor={`cv-name-${m}`}>Your Name</label>
            </div>

            <div className="cv-input-group cv-float">
              <input
                id={`cv-mobile-${m}`}
                name="mobile"
                type="tel"
                placeholder=" "
                required
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                title="10 digit ka valid mobile number daalein"
                autoComplete="tel"
              />
              <label htmlFor={`cv-mobile-${m}`}>Mobile Number</label>
            </div>

            <div className="cv-input-group cv-float is-select">
              <select id={`cv-goal-${m}`} name="goal">
                {active.options.map((opt) => (
                  <option key={opt}>{opt}</option>
                ))}
              </select>
              <label htmlFor={`cv-goal-${m}`}>{active.dropdownLabel}</label>
            </div>

            <button type="submit" className="cv-submit-btn">
              {active.btnText}
            </button>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className="cv-root">
      {/* Radios shell ke pehle hone chahiye (CSS sibling selector ke liye) */}
      <input
        type="radio"
        name="cv-mode"
        id="cv-mode-vidya"
        className="cv-mode-radio"
        defaultChecked
      />
      <input
        type="radio"
        name="cv-mode"
        id="cv-mode-career"
        className="cv-mode-radio"
      />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&display=swap');

        * { box-sizing: border-box; }

        .cv-root {
          --ink: var(--cv-neutral-dark);
          --muted: var(--cv-neutral-mid);
          --line: var(--cv-neutral-border);
          --surface: var(--cv-neutral-light);
          --panel: #ffffff;

          font-family: var(--font-poppins), 'Poppins', sans-serif;
          color: var(--ink);
          background: var(--surface);
          overflow-x: hidden;
        }

        a { text-decoration: none; color: inherit; }
        button { font-family: inherit; }
        .cv-switch-btn { display: block; }

        /* ═══════════════ HERO BACKGROUND IMAGE ═══════════════ */

        .cv-hero-bg {
          width: 100%;
          padding: 40px 20px 40px;
          margin-bottom: 32px;
          background-image:
            linear-gradient(rgba(255, 255, 255, 0.45), rgba(255, 255, 255, 0.45)),
            url('/images/testin6.jpeg');
          background-color: #ffffff;
          background-size: 100% auto;
          background-position: center top;
          background-repeat: no-repeat;
        }

        .cv-hero-bg.mode-vidya { background-image: url('/images/testing9.jpeg'); }
        .cv-hero-bg.mode-career { background-image: url('/images/testing9.jpeg'); }

        .cv-hero-bg .cv-hero-center { margin-top: 0; }
        .cv-hero-bg .cv-form-card { margin-bottom: 0; }

        /* ═══════════════ HERO CENTER ═══════════════ */

        .cv-hero-center {
          max-width: 1420px;
          margin: 40px auto 0;
          padding: 0 20px;
          text-align: center;
        }

        .cv-hero-center.mode-vidya { max-width: 700px; }
        .cv-hero-center.mode-vidya .cv-hero-headline { font-size: 34px; }
        .cv-hero-center.mode-vidya .cv-hero-subtext {
          max-width: 600px;
          font-size: 17px;
          margin-left: auto;
          margin-right: auto;
          text-align: center;
        }

        .cv-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          background: var(--cv-primary-light);
          color: var(--cv-primary);
          border-radius: 50px;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 18px;
        }

        .cv-hero-headline {
          font-size: 38px;
          font-weight: 800;
          line-height: 1.15;
          letter-spacing: -1px;
          margin-bottom: 12px;
          color: #000000;
          animation: heroFadeIn 0.4s ease-out;
        }

        @keyframes heroFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .cv-hero-subtext {
          color: #000000;
          font-size: 19px;
          font-weight: 600;
          line-height: 1.6;
          margin-bottom: 28px;
          max-width: 1360px;
          margin-left: auto;
          margin-right: auto;
          text-wrap: balance;
        }

        /* ═══════════════ FORM CARD ═══════════════ */

        .cv-form-card {
          background: #ffffff;
          border-radius: 20px;
          padding: 22px 24px;
          box-shadow:
            0 30px 70px rgba(15, 23, 42, 0.28),
            0 10px 24px rgba(15, 23, 42, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.7);
          max-width: 540px;
          margin: 0 auto 40px;
          text-align: left;
          transition: box-shadow 0.4s ease, border-color 0.4s ease;
        }

        /* ═══════════════ SWITCHER ═══════════════ */

        .cv-switcher {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          background: var(--cv-neutral-light);
          padding: 6px;
          border-radius: 14px;
          margin-bottom: 16px;
        }

        .cv-switch-btn {
          border: 1px solid transparent;
          background: transparent;
          padding: 10px;
          border-radius: 10px;
          cursor: pointer;
          text-align: center;
          font-weight: 700;
          font-size: 14px;
          color: var(--cv-neutral-mid);
          transition: background 0.3s ease, color 0.3s ease, box-shadow 0.3s ease, transform 0.2s ease;
        }

        .cv-switch-btn.active {
          background: #ffffff;
          color: var(--cv-primary);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
        }

        /* Career mode */
        .cv-form-card.mode-career .cv-switch-btn:first-child {
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          color: #ffffff;
          box-shadow: 0 6px 16px rgba(37, 99, 235, 0.30);
        }
        .cv-form-card.mode-career .cv-switch-btn:first-child:hover {
          background: linear-gradient(135deg, #1d4ed8, var(--cv-primary));
          color: #ffffff;
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(37, 99, 235, 0.40);
        }
        .cv-form-card.mode-career .cv-switch-btn:last-child {
          background: #eff6ff;
          color: #2563eb;
        }
        .cv-form-card.mode-career .cv-switch-btn:last-child:hover {
          background: #dbeafe;
          color: #1d4ed8;
        }

        /* Vidya mode */
        .cv-form-card.mode-vidya .cv-switch-btn:last-child {
          background: linear-gradient(135deg, var(--cv-accent), var(--cv-accent-dark));
          color: #ffffff;
          box-shadow: 0 6px 16px rgba(249, 115, 22, 0.30);
        }
        .cv-form-card.mode-vidya .cv-switch-btn:last-child:hover {
          background: linear-gradient(135deg, var(--cv-accent-dark), #c2410c);
          color: #ffffff;
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(234, 88, 12, 0.40);
        }
        .cv-form-card.mode-vidya .cv-switch-btn:first-child {
          background: #fff7ed;
          color: var(--cv-accent-dark);
        }
        .cv-form-card.mode-vidya .cv-switch-btn:first-child:hover {
          background: #ffedd5;
          color: #c2410c;
        }

        /* ═══════════════ INPUTS ═══════════════ */

        .cv-input-group { margin-bottom: 16px; }

        .cv-input-group label {
          font-size: 11px;
          font-weight: 800;
          color: var(--cv-neutral-mid);
          display: block;
          margin-bottom: 6px;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }

        .cv-input-group input,
        .cv-input-group select {
          width: 100%;
          padding: 12px 14px;
          border-radius: 10px;
          border: 1.5px solid var(--cv-neutral-border);
          font-weight: 600;
          font-size: 14px;
          outline: none;
          background: #ffffff;
          color: var(--cv-neutral-dark);
          transition: all 0.2s ease;
        }

        .cv-input-group input:focus,
        .cv-input-group select:focus {
          border-color: var(--cv-primary);
          box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);
        }

        /* ═══════════════ SUBMIT BUTTON ═══════════════ */

        .cv-submit-btn {
          width: 100%;
          padding: 13px;
          background: var(--cv-grad-cta);
          color: #ffffff;
          border: none;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 800;
          cursor: pointer;
          transition: 0.3s;
          margin-top: 4px;
          box-shadow: 0 8px 20px rgba(193, 83, 4, 0.35);
        }

        .cv-submit-btn:hover {
          background: var(--cv-grad-cta-hover);
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(193, 83, 4, 0.5);
        }

        /* ═══════════════ FLOATING LABEL ═══════════════ */

        .cv-input-group.cv-float {
          position: relative;
          margin-bottom: 14px;
        }

        .cv-input-group.cv-float input,
        .cv-input-group.cv-float select { padding: 12px 14px; }

        .cv-input-group.cv-float label {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          margin: 0;
          padding: 0 6px;
          background: #ffffff;
          font-size: 14px;
          font-weight: 600;
          letter-spacing: 0;
          text-transform: none;
          color: var(--cv-neutral-mid);
          pointer-events: none;
          transition: top 0.25s ease, transform 0.25s ease, font-size 0.25s ease, color 0.25s ease;
        }

        .cv-input-group.cv-float input:focus + label,
        .cv-input-group.cv-float input:not(:placeholder-shown) + label,
        .cv-input-group.cv-float.is-select label {
          top: 0;
          transform: translateY(-50%);
          font-size: 11.5px;
          font-weight: 800;
        }

        /* ═══════════════ MODE INPUT COLORS ═══════════════ */

        .cv-form-card.mode-vidya .cv-input-group.cv-float input:focus + label,
        .cv-form-card.mode-vidya .cv-input-group.cv-float select:focus + label { color: var(--cv-accent-dark); }

        .cv-form-card.mode-career .cv-input-group.cv-float input:focus + label,
        .cv-form-card.mode-career .cv-input-group.cv-float select:focus + label { color: #1d4ed8; }

        .cv-form-card.mode-vidya .cv-input-group input:focus,
        .cv-form-card.mode-vidya .cv-input-group select:focus {
          border-color: var(--cv-accent);
          box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.15);
        }

        .cv-form-card.mode-career .cv-input-group input:focus,
        .cv-form-card.mode-career .cv-input-group select:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
        }

        /* ═══════════════ FORM GLOW ═══════════════ */

        .cv-form-card.mode-vidya {
          border-color: rgba(249, 115, 22, 0.35);
          box-shadow:
            0 0 0 4px rgba(249, 115, 22, 0.12),
            0 0 45px 8px rgba(249, 115, 22, 0.35),
            0 30px 70px rgba(15, 23, 42, 0.25);
        }

        .cv-form-card.mode-career {
          border-color: rgba(37, 99, 235, 0.35);
          box-shadow:
            0 0 0 4px rgba(37, 99, 235, 0.12),
            0 0 45px 8px rgba(37, 99, 235, 0.35),
            0 30px 70px rgba(15, 23, 42, 0.25);
        }

        /* Submit — Vidya */
        .cv-form-card.mode-vidya .cv-submit-btn {
          background: linear-gradient(135deg, var(--cv-accent), var(--cv-accent-dark));
          box-shadow: 0 8px 20px rgba(234, 88, 12, 0.4);
        }
        .cv-form-card.mode-vidya .cv-submit-btn:hover {
          background: linear-gradient(135deg, var(--cv-accent-dark), #c2410c);
          box-shadow: 0 12px 28px rgba(234, 88, 12, 0.55);
        }

        /* Submit — Career */
        .cv-form-card.mode-career .cv-submit-btn {
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          box-shadow: 0 8px 20px rgba(29, 78, 216, 0.4);
        }
        .cv-form-card.mode-career .cv-submit-btn:hover {
          background: linear-gradient(135deg, #1d4ed8, var(--cv-primary));
          box-shadow: 0 12px 28px rgba(29, 78, 216, 0.55);
        }

        /* ═══════════════ RESPONSIVE ═══════════════ */

        @media (max-width: 900px) {
          .cv-hero-center.mode-vidya .cv-hero-headline { font-size: 28px; }
          .cv-hero-center.mode-vidya .cv-hero-subtext { font-size: 14px; }
          .cv-hero-headline { font-size: 30px; letter-spacing: -0.5px; }
          .cv-hero-subtext { font-size: 14px; font-weight: 600; }
          .cv-form-card { padding: 18px; }
        }

        @media (max-width: 500px) {
          .cv-hero-headline { font-size: 26px; }
          .cv-switch-btn { padding: 12px; font-size: 12px; }
        }
      
        /* ═══════════════ MODE SWITCH (bina redirect, pure CSS) ═══════════════ */

        .cv-mode-radio {
          position: absolute;
          opacity: 0;
          pointer-events: none;
          width: 0;
          height: 0;
        }

        .cv-pane { display: none; }
        #cv-mode-vidya:checked ~ .cv-shell .cv-pane-vidya { display: block; }
        #cv-mode-career:checked ~ .cv-shell .cv-pane-career { display: block; }

        .cv-switch-btn { user-select: none; }
        .cv-mode-radio:focus-visible ~ .cv-shell .cv-switch-btn { outline: none; }
`}</style>

      <div className="cv-shell">
        {/* Header */}
        <div className="cv-pane cv-pane-vidya"><Header /></div>
        <div className="cv-pane cv-pane-career"><JobHeader /></div>

        {/* Hero + Form */}
        <div className="cv-pane cv-pane-vidya">{renderHero("vidya")}</div>
        <div className="cv-pane cv-pane-career">{renderHero("career")}</div>

        {/* Common sections (dono modes mein same) */}
        <Getcourse />
           <TeamSection />
             <Studentstrustus />
        <Universityimage />

        <TestimonialsSlider />
      
        <ServiceSlider />

        <QueryPopup />
    <FLOW />
      <Studentimageslider />
        <LogoSlider />
        <Requesttocallbackhome />
        <VideoSlider />
        <FAQ />

        <Footer />
      </div>
    </div>
  );
}