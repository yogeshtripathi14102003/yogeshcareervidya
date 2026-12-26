"use client";
import { Mail, Phone } from "lucide-react";
import { EnquiryForm } from "@/features/enquiry";

const INITIAL_FORM = { name: "", city: "", email: "", mobile: "", message: "", course: "", branch: "" };

// const FEATURES = [
//   { icon: Target, color: "orange", title: "Personalized Guidance", desc: "Expert advice tailored to your goals and interests." },
//   { icon: Zap, color: "blue", title: "Quick Response", desc: "Our team connects with you within 24 hours." },
//   { icon: CheckCircle, color: "green", title: "Trusted by Learners", desc: "Thousands of students trust us with their future." },
// ];

const inputClass = "w-full border border-gray-200 rounded-md px-3 py-2 text-sm text-gray-700 bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all appearance-none";

export default function ContactUsPage() {
  return (
    <div className="bg-[#FFF9F5] px-4 py-10 font-sans sm:px-6 lg:py-12">
      {/* 3-Column Grid Layout to match image */}
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* COLUMN 1: TEXT & FEATURES (Takes 4/12 space) */}
        <div className="lg:col-span-4 space-y-8">
          <div>
            <p className="text-[var(--cv-accent)] font-bold tracking-wider text-xs mb-2 uppercase">Have Questions?</p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-[#111827] leading-tight mb-4">
              We're Here to Help <br />You Get <span className="text-[var(--cv-accent)]">Started!</span>
            </h2>
            <p className="text-gray-500 text-sm max-w-sm">
              Connect with our counsellors to get personalized guidance for your career journey.
            </p>
          </div>

          {/* --- NEW SUPPORT & COLLABORATION SECTION START --- */}
          <div className="pt-4 space-y-6">
            <div>
              <h2 className="text-sm font-bold text-gray-800 mb-3">Student Support</h2>
              <ul className="space-y-2 text-xs text-gray-600">
                <li className="flex items-center gap-2">
                  <Mail className="text-blue-500" size={16} /> Info@careervidya.in
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="text-blue-500" size={16} /> +91 9289716667
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-bold text-gray-800 mb-3">For Collaboration</h2>
              <ul className="space-y-2 text-xs text-gray-600">
                <li className="flex items-center gap-2">
                  <Mail className="text-blue-500" size={16} /> Careervidya.edu@gmail.com
                </li>
              </ul>
            </div>
          </div>
          {/* --- NEW SUPPORT & COLLABORATION SECTION END --- */}

        </div>

        {/* COLUMN 2: ILLUSTRATION (Takes 4/12 space, centered) */}
        <div className="hidden lg:flex lg:col-span-4 justify-center">
          <img
            src="/images/inquiry.png"
            alt="Student Guidance Illustration"
            className="w-full max-w-[320px] object-contain"
          />
        </div>

        {/* COLUMN 3: FORM (Takes 4/12 space) */}
        <div className="lg:col-span-4 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.05)] p-5 border border-gray-100">
          <div className="mb-3">
            <h2 className="text-xl font-bold text-gray-900">Inquiry</h2>
            <p className="text-gray-500 text-xs mt-1">Let us know how we can assist you.</p>
          </div>

          <EnquiryForm source="get-in-touch" layout="inquiry" />
        </div>
      </div>
    </div>
  );
}