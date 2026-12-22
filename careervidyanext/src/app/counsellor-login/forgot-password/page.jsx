"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import api from "@/lib/api";
import {
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  TrendingUp,
  Calculator,
  Compass,
  Lightbulb,
  FlaskConical,
  BookOpen,
  Settings,
  Atom,
  GraduationCap,
  Rocket,
} from "lucide-react";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

// Icons positioned surrounding the central India map graphics matching the reference design
const leftIcons = [
  { Icon: TrendingUp, top: "32%", left: "8%" },
  { Icon: Calculator, top: "35%", left: "16%" },
  { Icon: Compass, top: "48%", left: "11%" },
  { Icon: Lightbulb, top: "60%", left: "15%" },
  { Icon: FlaskConical, top: "65%", left: "7%" },
];

const rightIcons = [
  { Icon: Rocket, top: "32%", left: "32%" },
  { Icon: GraduationCap, top: "36%", left: "40%" },
  { Icon: Atom, top: "50%", left: "37%" },
  { Icon: Settings, top: "61%", left: "32%" },
  { Icon: BookOpen, top: "67%", left: "39%" },
];

const BrandPanel = () => {
  return (
    <div
      className="relative hidden md:flex md:w-[62%] lg:w-[65%] items-center justify-center overflow-hidden"
      style={{
        background: "radial-gradient(circle at 25% 50%, #033f94 0%, #001f5c 60%, #000a2a 100%)",
        clipPath: "polygon(0 0, 100% 0, 80% 100%, 0% 100%)",
      }}
    >
      {/* Background Matrix Dot Pattern */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: "radial-gradient(#00d2ff 1.2px, transparent 1.2px)",
          backgroundSize: "18px 18px",
        }}
      />

      {/* Top Left Brand Header & Logo */}
      <div className="absolute top-8 left-8 flex items-center gap-3 z-20">
        <div className="bg-white rounded-xl p-2 w-14 h-14 flex items-center justify-center shadow-lg border border-white/20">
          <Image
            src="/images/n12.png"
            alt="Career Vidya"
            width={42}
            height={42}
            className="object-contain"
          />
        </div>
        <div>
          <h2 className="text-white text-lg font-bold leading-tight">Counselor Portal</h2>
          <p className="text-cyan-200 text-xs tracking-wide">Guidance &amp; Admission Console</p>
        </div>
      </div>

      {/* Top Holographic Concentric Rings */}
      <div className="absolute top-[8%] left-[25%] -translate-x-1/2 w-[380px] h-[130px] pointer-events-none">
        <div className="w-full h-full rounded-[100%] border-2 border-[#00d2ff]/60 shadow-[0_0_20px_#00d2ff_inset] flex items-center justify-center">
          <div className="w-[82%] h-[82%] rounded-[100%] border border-dashed border-[#00d2ff]/70 flex items-center justify-center">
            <div className="w-[60%] h-[60%] rounded-[100%] border border-[#00d2ff]/40" />
          </div>
        </div>
      </div>

      {/* Bottom Holographic Concentric Rings */}
      <div className="absolute bottom-[8%] left-[25%] -translate-x-1/2 w-[380px] h-[130px] pointer-events-none">
        <div className="w-full h-full rounded-[100%] border-2 border-[#00d2ff]/60 shadow-[0_0_20px_#00d2ff_inset] flex items-center justify-center">
          <div className="w-[82%] h-[82%] rounded-[100%] border border-dashed border-[#00d2ff]/70 flex items-center justify-center">
            <div className="w-[60%] h-[60%] rounded-[100%] border border-[#00d2ff]/40" />
          </div>
        </div>
      </div>

      {/* Dotted India Map Vector Graphics */}
      <div className="absolute top-1/2 left-[25%] -translate-x-1/2 -translate-y-1/2 w-[240px] h-[300px] pointer-events-none opacity-90 flex items-center justify-center">
        <svg viewBox="0 0 200 240" className="w-full h-full">
          <defs>
            <pattern id="dot-pattern-forgot-logo" x="0" y="0" width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="2.5" cy="2.5" r="1.8" fill="#00d2ff" />
            </pattern>
          </defs>
          <path
            fill="url(#dot-pattern-forgot-logo)"
            d="M 90,10 L 110,15 L 120,30 L 140,40 L 160,45 L 175,60 L 190,70 L 180,85 L 160,80 L 150,95 L 130,90 L 115,100 L 110,120 L 120,135 L 110,150 L 100,180 L 90,210 L 85,230 L 80,210 L 70,180 L 60,160 L 55,140 L 40,125 L 35,105 L 45,90 L 30,85 L 20,70 L 40,65 L 50,50 L 70,45 L 80,30 Z"
          />
        </svg>
      </div>

      {/* Left Outer Glowing Badges */}
      {leftIcons.map(({ Icon, top, left }, idx) => (
        <div
          key={`left-${idx}`}
          className="absolute w-10 h-10 rounded-full border-2 border-[#00d2ff] bg-[#001740]/90 backdrop-blur-md flex items-center justify-center text-[#00d2ff] shadow-[0_0_12px_#00d2ff] transition-transform hover:scale-110"
          style={{ top, left }}
        >
          <Icon size={18} strokeWidth={2} />
        </div>
      ))}

      {/* Right Outer Glowing Badges */}
      {rightIcons.map(({ Icon, top, left }, idx) => (
        <div
          key={`right-${idx}`}
          className="absolute w-10 h-10 rounded-full border-2 border-[#00d2ff] bg-[#001740]/90 backdrop-blur-md flex items-center justify-center text-[#00d2ff] shadow-[0_0_12px_#00d2ff] transition-transform hover:scale-110"
          style={{ top, left }}
        >
          <Icon size={18} strokeWidth={2} />
        </div>
      ))}
    </div>
  );
};

const ForgotPasswordPage = () => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post(ENDPOINTS.counselor.forgotPassword, { email });
      setSent(true);
    } catch (err) {
      setError(err?.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-white overflow-hidden font-sans">
      <BrandPanel />

      {/* Right Side Form Container */}
      <div className="w-full md:w-[38%] lg:w-[35%] flex items-center justify-center p-6 bg-white z-10">
        <div className="w-full max-w-[350px] bg-white rounded-lg shadow-[0_10px_30px_rgba(0,0,0,0.18)] border border-gray-100 p-8">

          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-[#1a1c6e] tracking-tight">Forgot Password</h1>
            <p className="text-gray-400 text-xs mt-1">
              Enter your registered email to receive a reset code.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-2.5 rounded border border-red-200 mb-4 flex gap-2 items-center text-xs">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {sent ? (
            <div className="space-y-4">
              <div className="bg-green-50 text-green-700 p-3 rounded border border-green-200 flex gap-2 items-start text-xs font-medium">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-600" />
                <span>
                  If that email is registered, a 6-digit code has been sent. It&apos;s valid for 5 minutes.
                </span>
              </div>
              <button
                onClick={() => router.push(`/counsellor-login/reset-password?email=${encodeURIComponent(email)}`)}
                className="w-full bg-[#1c1d73] hover:bg-[#121352] text-white py-2.5 rounded-none font-semibold text-xs transition-colors flex items-center justify-center gap-1 shadow-sm"
              >
                Enter Code <ArrowRight size={15} />
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <input
                  type="email"
                  placeholder="Registered Email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-gray-400 rounded-none px-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a1c6e]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#1c1d73] hover:bg-[#121352] text-white py-2.5 rounded-none font-semibold text-xs transition-colors flex items-center justify-center gap-1 mt-3 shadow-sm disabled:opacity-60"
              >
                {loading ? "Sending..." : "Send Reset Code"}
                {!loading && <ArrowRight size={15} />}
              </button>
            </form>
          )}

          <div className="text-center mt-6 space-y-2">
            <div>
              <Link
                href="/counsellor-login"
                className="text-xs text-gray-600 hover:text-[#1c1d73] font-medium inline-flex items-center gap-1 transition-colors"
              >
                <ArrowLeft size={13} /> Back to Login
              </Link>
            </div>
            <div className="text-[11px] text-gray-500 pt-1">
              Need assistance?{" "}
              <span className="text-[#d97706] font-semibold cursor-pointer hover:underline">
                Contact Support
              </span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;