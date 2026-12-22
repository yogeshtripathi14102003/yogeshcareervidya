"use client";

import {
  UserRound,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

import { SignupCard } from "@/features/auth";
import Header from "../layout/Header";
import Counter from "../components/counter";
import FLOW from "../components/FLOW.jsx";
import Footer from "../layout/Footer";

const CounsellingPage = () => {
  return (
    <>
      <Header />

      <main className="w-full overflow-x-clip bg-[var(--background)] px-3 py-7 sm:px-5 sm:py-10 md:py-12">
        <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-2xl border border-[var(--cv-neutral-border)] bg-white shadow-[0_12px_45px_rgba(15,23,42,0.08)] lg:rounded-3xl">
          <div className="grid min-w-0 grid-cols-1 lg:grid-cols-[0.85fr_1.15fr]">

            {/* Left information panel */}
            <section className="relative flex flex-col justify-between overflow-hidden bg-[image:var(--cv-grad-hero)] p-5 sm:p-7 md:p-9 lg:p-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full border-[28px] border-blue-100/60"
              />

              <div className="relative z-10">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[var(--cv-primary)] shadow-sm">
                  <Sparkles size={14} className="text-[var(--cv-accent)]" />
                  Your future starts here
                </div>

                <h1 className="text-3xl font-bold leading-tight tracking-tight text-[var(--cv-neutral-dark)] sm:text-4xl">
                  Welcome to
                  <span className="mt-1 block text-[var(--cv-primary)]">
                    Career<span className="text-[var(--cv-accent)]">Vidya</span>
                  </span>
                </h1>

                <p className="mt-4 max-w-md text-sm leading-6 text-[var(--cv-neutral-mid)] sm:text-base sm:leading-7">
                  Take the next step towards your dream career with the right
                  courses, expert guidance and smarter education decisions.
                </p>

                <div className="my-6 h-1 w-16 rounded-full bg-[image:var(--cv-grad-horizontal)]" />

                <h2 className="text-base font-bold text-[var(--cv-neutral-dark)] sm:text-lg">
                  Your journey. Your goals. Your success.
                </h2>

                <div className="mt-5 space-y-4">
                  {[
                    {
                      title: "Exam Alerts",
                      description: "Stay updated with important opportunities.",
                    },
                    {
                      title: "Mock Tests",
                      description: "Practice and prepare with confidence.",
                    },
                    {
                      title: "AI Predictions",
                      description: "Discover suitable education options.",
                    },
                    {
                      title: "Expert Counselling",
                      description: "Get guidance for your next step.",
                    },
                  ].map((item) => (
                    <div key={item.title} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[var(--cv-accent)] shadow-sm ring-1 ring-orange-100">
                        <CheckCircle2 size={16} />
                      </span>

                      <div>
                        <h3 className="text-sm font-semibold text-[var(--cv-neutral-dark)]">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-xs leading-5 text-[var(--cv-neutral-mid)] sm:text-sm">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative z-10 mt-7 flex items-center gap-3 rounded-xl border border-white/80 bg-white/70 p-3.5 sm:mt-9">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--cv-primary-light)] text-[var(--cv-primary)]">
                  <ShieldCheck size={21} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-[var(--cv-neutral-dark)]">
                    Simple registration
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--cv-neutral-mid)]">
                    Verify your OTP to complete registration.
                  </p>
                </div>
              </div>
            </section>

            {/* Right signup form */}
            <section className="min-w-0 bg-white p-5 sm:p-7 md:p-9 lg:p-10">
              <div className="mx-auto w-full max-w-lg">
                <div className="mb-6">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--cv-primary-light)] text-[var(--cv-primary)]">
                    <UserRound size={22} />
                  </div>

                  <h2 className="text-2xl font-bold tracking-tight text-[var(--cv-neutral-dark)] sm:text-3xl">
                    Create your account
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-[var(--cv-neutral-mid)]">
                    Fill in your details to get started with CareerVidya.
                  </p>
                </div>

                <SignupCard title="" className="border-0 p-0 shadow-none sm:p-0" />
              </div>
            </section>
          </div>
        </div>
      </main>

      <Counter />
      <FLOW />
      <Footer />
    </>
  );
};

export default CounsellingPage;
