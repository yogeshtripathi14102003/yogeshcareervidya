"use client";
import React, { useState } from "react";
import Image from "next/image";
import { SignupCard } from "@/features/auth";
import GuestOnly from "@/features/auth/GuestOnly.jsx";

// --- 1. Full Form Component (सारी Fields के साथ) ---
const SignUpFormCU = () => <SignupCard title="Apply for Online MBA" className="max-w-md" onDone={() => {}} />;

// --- 2. Main Page ---
export default function OnlineMBAPage() {
  const [showModal, setShowModal] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero Section */}
      <div className="flex-grow bg-gradient-to-br from-[#0F172A] via-[var(--cv-primary)] to-[var(--cv-accent)] text-white  text-center px-4 flex flex-col justify-center">
        <h1 className="text-4xl md:text-5xl font-bold mb-6">Online MBA – Chandigarh University</h1>
        <p className="text-lg text-gray-100 mb-10 max-w-2xl mx-auto">
          Reshape your career trajectory with an internationally recognized Online MBA Degree.
        </p>
        <GuestOnly>
        <button onClick={() => setShowModal(true)} className="bg-red-600 hover:bg-red-700 text-white text-xl font-semibold py-3 px-8 rounded-lg shadow-2xl mx-auto">
          Apply Now
        </button>
        </GuestOnly>
      </div>

      {/* Footer */}
      <footer className="py-4 bg-white text-center border-t">
        <div className="flex justify-center items-center gap-4 mb-2">
          <Image src="/images/logoUpdated.png" alt="CU" width={80} height={30} className="object-contain" />
          <Image src="/images/upgrade.png" alt="upGrad" width={80} height={30} className="object-contain" />
        </div>
        <p className="text-xs text-gray-500">© 2026 All Rights Reserved | Online MBA Portal</p>
      </footer>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="relative">
            <button onClick={() => setShowModal(false)} className="absolute -top-10 right-0 text-white font-bold">✕ Close</button>
            <SignUpFormCU />
          </div>
        </div>
      )}
    </div>
  );
}