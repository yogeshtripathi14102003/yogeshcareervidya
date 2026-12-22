"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  ChevronRight,
  LogIn,
  LayoutDashboard,
  ShieldCheck,
  Headphones,
  Compass,
  ArrowRight,
  PhoneCall,
} from "lucide-react";
import Header from "@/app/layout/Header";
import Getintuch from "@/app/components/getintuch";
import Footer from "@/app/layout/Footer";

export default function CareerGuidancePage() {
  const [playVideo, setPlayVideo] = useState(false);

  return (
    <>
      <Header />
      <div className="min-h-screen bg-white text-slate-900 font-sans antialiased overflow-x-hidden">
        
  {/* --- SECTION 1: HERO (All 4 Discovery Steps + Career Launch Final Outcome) --- */}
<section className="max-w-7xl mx-auto px-6 py-10 md:py-14 flex flex-col md:flex-row items-center gap-10">
  
  {/* Text Content - Left Aligned */}
  <div className="flex-1 space-y-5 text-left">
    
    {/* Compact Badge */}
    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--cv-primary-light)] text-[var(--cv-primary)] border border-blue-200 text-xs md:text-sm font-semibold shadow-sm">
      <Compass className="w-4 h-4 text-[var(--cv-accent)] animate-spin-slow" />
      <span className="font-bold text-[var(--cv-primary)]">Continuous Career Guidance</span>
    </div>

    {/* Heading */}
    <h1 className="text-2xl sm:text-xl md:text-2xl lg:text-[1.95rem] font-black text-[var(--cv-neutral-dark)] leading-[1.25] tracking-tight">
      Find The Right Course,<br />
      <span className="cv-text-gradient">
Choose The Right University, Build The Right Career.      </span>
    </h1>

    {/* Paragraph */}
    <p className="text-[var(--cv-neutral-mid)] text-sm md:text-base leading-relaxed max-w-xl">
      We understand that choosing a university is the first step. It's the next steps that are actually hard. Managing exams, deadlines, and assignments all at once gets scarier than you had imagined.
    </p>

    {/* Compact Highlight Box */}
    <div className="p-3.5 md:p-4 border-l-4 border-[var(--cv-accent)] rounded-r-xl bg-[var(--cv-accent-light)] shadow-sm max-w-xl">
      <p className="text-[var(--cv-neutral-dark)] font-bold text-xs md:text-sm leading-snug">
        ✓ Ready For What's Next. <br />
        <span className="cv-text-gradient font-extrabold uppercase tracking-wide">
          From education to employment, we're with you.
        </span>
      </p>
    </div>

    {/* CTA Buttons */}
    <div className="flex flex-wrap items-center gap-3 pt-1">
      <a
        href="#get-in-touch"
        className="cv-btn-cta px-5 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-95"
      >
        <span>Explore Guidance</span>
        <ArrowRight size={16} />
      </a>

      <a
        href="tel:+91 9319998717"
        className="flex items-center justify-center gap-2 border-2 border-[var(--cv-primary)] text-[var(--cv-primary)] hover:bg-[var(--cv-primary)] hover:text-white text-sm font-bold px-5 py-2.5 rounded-lg transition-all duration-300 shadow-sm active:scale-95"
      >
        <PhoneCall size={16} />
        <span>Speak to an Expert</span>
      </a>
    </div>
  </div>

  {/* Visual Roadmap Container - Right Side */}
  <div className="flex-1 w-full bg-white p-6 md:p-8 rounded-3xl shadow-xl border border-[var(--cv-neutral-border)] relative overflow-hidden">
    <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--cv-accent-light)] rounded-full -mr-12 -mt-12 z-0 opacity-80"></div>

    <h3 className="text-[var(--cv-primary)] font-bold text-lg md:text-xl mb-6 relative z-10">
      Confused? Let’s Find Your Right Path 🚀
    </h3>

    <div className="space-y-4 relative z-10">
      {/* Step 01 */}
      <div className="flex items-start gap-3.5">
        <div className="flex flex-col items-center">
          <div className="w-7 h-7 cv-icon-gradient font-bold text-xs shrink-0">
            01
          </div>
          <div className="w-0.5 h-6 bg-orange-100"></div>
        </div>
        <div>
          <h4 className="font-bold text-[var(--cv-neutral-dark)] text-sm md:text-base">
            What Should I Do?
          </h4>
          <p className="text-xs text-[var(--cv-neutral-mid)]">
            Discover the right career direction.
          </p>
        </div>
      </div>

      {/* Step 02 */}
      <div className="flex items-start gap-3.5">
        <div className="flex flex-col items-center">
          <div className="w-7 h-7 cv-icon-gradient font-bold text-xs shrink-0">
            02
          </div>
          <div className="w-0.5 h-6 bg-orange-100"></div>
        </div>
        <div>
          <h4 className="font-bold text-[var(--cv-neutral-dark)] text-sm md:text-base">
            What Should I Study?
          </h4>
          <p className="text-xs text-[var(--cv-neutral-mid)]">
            Choose the right course.
          </p>
        </div>
      </div>

      {/* Step 03 */}
      <div className="flex items-start gap-3.5">
        <div className="flex flex-col items-center">
          <div className="w-7 h-7 cv-icon-gradient font-bold text-xs shrink-0">
            03
          </div>
          <div className="w-0.5 h-6 bg-orange-100"></div>
        </div>
        <div>
          <h4 className="font-bold text-[var(--cv-neutral-dark)] text-sm md:text-base">
            Where Should I Study?
          </h4>
          <p className="text-xs text-[var(--cv-neutral-mid)]">
            Find the right university.
          </p>
        </div>
      </div>

      {/* Step 04 */}
      <div className="flex items-start gap-3.5">
        <div className="flex flex-col items-center">
          <div className="w-7 h-7 cv-icon-gradient font-bold text-xs shrink-0">
            04
          </div>
          <div className="w-0.5 h-6 bg-orange-100"></div>
        </div>
        <div>
          <h4 className="font-bold text-[var(--cv-neutral-dark)] text-sm md:text-base">
            How Do I Start?
          </h4>
          <p className="text-xs text-[var(--cv-neutral-mid)]">
            Get admission & continuous learning support.
          </p>
        </div>
      </div>

      {/* Final Outcome Step */}
      <div className="flex items-start gap-3.5">
        <div className="flex flex-col items-center">
          <div className="w-7 h-7 bg-emerald-600 text-white rounded-full flex items-center justify-center font-bold text-xs shadow-md shrink-0">
            ✓
          </div>
        </div>
        <div>
          <h4 className="font-bold text-[var(--cv-neutral-dark)] text-sm md:text-base">
            Career Launch
          </h4>
          <p className="text-xs text-[var(--cv-neutral-mid)]">
            Finish line with 37 LPA+ potential.
          </p>
        </div>
      </div>
    </div>

    {/* Floating Badge */}
    <div className="mt-6 bg-[var(--cv-grad-navy)] p-3.5 rounded-2xl text-white flex justify-between items-center shadow-lg">
      <div>
        <p className="text-[10px] opacity-80 uppercase tracking-wider">Highest Package</p>
        <p className="text-lg md:text-xl font-black">37 LPA+</p>
      </div>
      <div className="text-right">
        <p className="text-[10px] opacity-80 uppercase tracking-wider">Alumni Network</p>
        <p className="text-lg md:text-xl font-black">12K+</p>
      </div>
    </div>
  </div>
</section>

        {/* --- SECTION 2: GRID FEATURES --- */}
        <section className="bg-[#f8faff] py-14 px-6 font-sans">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-10 md:mb-12">
              <h2 className="text-2xl md:text-4xl font-extrabold text-[#002B5B] tracking-tight leading-tight">
                <span className="text-[#0056D2]">Career Vidya</span> stays with learners through the everyday <br className="hidden md:block" /> realities of learning.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { img: "/images/REMINDER.png", text: "We remind you about exams and important dates." },
                { img: "/images/LMS.png", text: "We guide you through LMS access and usage." },
                { img: "/images/assingments.png", text: "We help you stay on track with assignments." },
                { img: "/images/connection.png", text: "We stay connected till the program is completed." }
              ].map((item, idx) => (
                <div key={idx} className="bg-white rounded-[24px] border border-blue-50 shadow-sm overflow-hidden flex flex-col h-full hover:shadow-xl transition-all duration-300">
                  <div className="p-3">
                    <div className="bg-[#f1f5f9] rounded-[18px] border border-gray-50 aspect-[1.5/1] flex items-center justify-center overflow-hidden relative">
                      <Image 
                        src={item.img} 
                        alt="illustration" 
                        fill
                        sizes="(min-width: 1024px) 25vw, 50vw"
                        className="object-cover opacity-90 transition-opacity hover:opacity-100" 
                      />
                    </div>
                  </div>
                  <div className="px-5 pb-8 pt-2">
                    <p className="text-[#333d4e] text-[15px] md:text-[16px] font-medium md:font-semibold leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* --- SECTION 3: VIDEO OVERLAY --- */}
        <section className="py-16 md:py-20 flex justify-center px-6 bg-white">
          <div className="relative group max-w-5xl w-full aspect-video rounded-[2rem] md:rounded-[2.5rem] overflow-hidden shadow-2xl border-[6px] md:border-[10px] border-white ring-1 ring-gray-200">
            <iframe
              className="w-full h-full"
              src="https://www.youtube.com/embed/CrmDl76lpqE"
              title="YouTube video player"
              allow="autoplay; encrypted-media"
              allowFullScreen
            />
          </div>
        </section>

        {/* --- SECTION 4: SUPPORT SERVICES --- */}
        <section className="relative max-w-7xl mx-auto py-16 px-6 overflow-hidden bg-[#f8fbff] rounded-3xl my-8">
          <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:24px_24px] opacity-40 -z-10" />

          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-[#002B5B] tracking-tight">
              What <span className="text-[#007bff] relative inline-block">
                support
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 100 10" preserveAspectRatio="none">
                  <path d="M0 5 Q 25 0, 50 5 T 100 5" stroke="#007bff" strokeWidth="3" fill="transparent" />
                </svg>
              </span> do we bring to you?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {[
              { title: "Resume Builder", desc: "Build a resume that grabs attention and gets unlimited iterations.", icon: "/images/resume.png" },
              { title: "Mock Test", desc: "Practice real interview questions and polish your skills.", icon: "/images/mock.png" },
              { title: "Job Portal", desc: "Access relevant, verified job opportunities based on your degree.", icon: "/images/job.png" },
              { title: "Community Learning", desc: "Stay on track by learning with peers who have same goals.", icon: "/images/community.png" }
            ].map((card, i) => (
              <div 
                key={i} 
                className="relative bg-white rounded-2xl p-5 md:p-6 border border-gray-100 shadow-sm flex flex-row md:flex-col items-center md:items-start gap-4 md:gap-0 hover:shadow-md transition-shadow"
              >
                <div className="relative w-12 h-12 md:w-14 md:h-14 shrink-0 rounded-xl bg-blue-50 flex items-center justify-center md:mb-6 overflow-hidden">
                  <Image
                    src={card.icon}
                    alt={card.title}
                    fill
                    sizes="56px"
                    className="object-contain p-2.5"
                  />
                </div>

                <div className="flex flex-col">
                  <h4 className="font-bold text-lg md:text-xl text-[#002B5B] mb-1 md:mb-3">
                    {card.title}
                  </h4>
                  
                  <p className="text-gray-500 text-sm md:text-[15px] leading-snug md:leading-relaxed">
                    {card.desc}
                  </p>

                  <div className="hidden md:flex items-center text-[#007bff] font-bold text-sm mt-6 cursor-pointer hover:translate-x-1 transition-transform">
                    Learn more 
                    <ChevronRight size={18} className="ml-1" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* --- SECTION 5: ACCESS STEPS --- */}
        <section className="relative bg-[#f8fbff] py-16 px-6 overflow-hidden">
          <div className="max-w-7xl mx-auto relative z-10">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-[900] text-[#002B5B] mb-3">
                Your Support <span className="text-[#0056b3]">Journey</span>
              </h2>
              <p className="text-slate-500 font-medium italic">
                A premium 4-step process for your continuous career success.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { step: "01", icon: <LogIn size={26} />, title: "Secure Login", text: "Log in to your Career Vidya account securely." },
                { step: "02", icon: <LayoutDashboard size={26} />, title: "Dashboard", text: "Head over to your personalized learner space." },
                { step: "03", icon: <ShieldCheck size={26} />, title: "Verify Access", text: "Unlock your post-admission premium services." },
                { step: "04", icon: <Headphones size={26} />, title: "Live Support", text: "Connect with our experts via call or chat." }
              ].map((item, idx) => (
                <div key={idx} className="relative group">
                  <div className="absolute -top-4 right-6 z-20 w-12 h-12 bg-[#002B5B] text-white rounded-xl flex items-center justify-center text-lg font-bold shadow-lg border-2 border-white group-hover:bg-[#0056b3] transition-colors duration-300">
                    {item.step}
                  </div>

                  <div className="h-full bg-gradient-to-br from-[#002B5B] to-[#004a99] p-8 pt-10 rounded-3xl shadow-xl border border-white/10 transition-all duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl">
                    <div className="mb-6 w-14 h-14 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center text-cyan-400 border border-white/20 group-hover:bg-white group-hover:text-[#002B5B] transition-all duration-500">
                      {item.icon}
                    </div>

                    <h3 className="text-xl font-bold text-white mb-3 tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-blue-100/70 text-sm leading-relaxed group-hover:text-white transition-colors">
                      {item.text}
                    </p>

                    <div className="mt-6 h-1 w-8 bg-cyan-400 rounded-full group-hover:w-full transition-all duration-500" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* --- SECTION 6: DIFFERENTIATORS --- */}
        <section className="max-w-7xl mx-auto py-16 px-6 relative overflow-hidden">
          <div className="absolute top-1/2 left-0 -translate-y-1/2 w-64 h-64 bg-blue-100/40 rounded-full blur-[120px] -z-10" />

          <div className="text-center mb-16">
            <span className="px-4 py-1.5 bg-blue-50 text-blue-600 text-xs font-bold tracking-[0.2em] uppercase rounded-lg mb-4 inline-block border border-blue-100">
              The Career Vidya Edge
            </span>
            <h2 className="text-3xl md:text-4xl font-[900] text-[#002B5B] tracking-tight mb-4">
              How Are We <span className="text-[#007bff]">Different?</span>
            </h2>
            <p className="text-slate-500 font-medium text-lg max-w-2xl mx-auto">
              We don't just provide support; we provide a <span className="text-blue-600 font-bold underline decoration-2 underline-offset-4">safety net</span> for your journey.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 relative group">
              <div className="h-full bg-gradient-to-br from-[#002B5B] to-[#0056b3] rounded-[2rem] p-8 md:p-12 overflow-hidden relative shadow-2xl">
                <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-[60px] group-hover:scale-150 transition-transform duration-700" />
                
                <div className="relative z-10 h-full flex flex-col justify-between">
                  <div>
                    <h3 className="text-2xl md:text-3xl font-bold text-white mb-6 leading-tight">
                      Why settle for <br /> <span className="text-cyan-400">fragmented</span> help?
                    </h3>
                    <p className="text-blue-100/80 text-base md:text-lg leading-relaxed mb-8">
                      Most platforms leave you with messy emails. We offer a unified experience that guides you to the finish line without the stress.
                    </p>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 px-6 py-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10">
                      <div className="w-10 h-10 rounded-full bg-cyan-400 flex items-center justify-center text-[#002B5B] font-bold shrink-0">
                        ✓
                      </div>
                      <span className="text-white font-semibold">Unified Guidance Dashboard</span>
                    </div>
                    <p className="text-blue-200/60 text-sm pl-2 italic">Trusted by 5000+ Active Learners</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { 
                  icon: "/images/anti-overwhelm.png", 
                  title: "Anti-Overwhelm", 
                  desc: "We break complex mountains into manageable molehills." 
                },
                { 
                  icon: "/images/seamless-flow.png", 
                  title: "Seamless Flow", 
                  desc: "Step-by-step walkthroughs instead of messy instructions." 
                },
                { 
                  icon: "/images/proactive-nudges.png", 
                  title: "Proactive Nudges", 
                  desc: "Alerts before deadlines strike, keeping you ahead." 
                },
                { 
                  icon: "/images/safety.png", 
                  title: "Premium Safety", 
                  desc: "Your data and progress are always secure with us." 
                }
              ].map((item, idx) => (
                <div 
                  key={idx} 
                  className="p-6 md:p-8 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="relative w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-6 overflow-hidden">
                    <Image
                      src={item.icon}
                      alt={item.title}
                      fill
                      sizes="48px"
                      className="object-contain p-2.5"
                    />
                  </div>
                  <h4 className="font-bold text-[#002B5B] text-lg mb-2">
                    {item.title}
                  </h4>
                  <p className="text-slate-500 text-sm leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div id="get-in-touch">
          <Getintuch />
        </div>
        <Footer />
      </div>
    </>
  );
}