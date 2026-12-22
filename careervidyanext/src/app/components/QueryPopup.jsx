"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  X,
} from "lucide-react";
import { EnquiryForm } from "@/features/enquiry";

const SESSION_KEY = "cv_query_popup_shown";


/* Orange ring logo (desktop + mobile) */
function CircleLogo({ className = "" }) {
  return (
    <div
      className={`w-24 h-24 rounded-full bg-white flex items-center justify-center overflow-hidden ${className}`}
      style={{
        border: "3px solid var(--cv-accent)",
        boxShadow: "0 4px 14px rgba(193, 83, 4, 0.25)",
      }}
    >
      <Image
        src="/images/n12.png"
        alt="Career Vidya"
        width={120}
        height={58}
        priority
        className="object-contain w-[88%] h-auto scale-110"
      />
    </div>
  );
}

/* One reusable field: label + icon + input/select/textarea */
function Field({
  label,
  name,
  icon: Icon,
  as = "input",
  className = "",
  children,
  ...props
}) {
  const id = `qp-${name}`;
  const Tag = as;
  const isSelect = as === "select";

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="block text-[12px] font-semibold mb-1"
        style={{ color: "var(--cv-neutral-dark)" }}
      >
        {label}
        {props.required && (
          <span style={{ color: "var(--cv-accent)" }}> *</span>
        )}
      </label>

      <div className="relative">
        <Icon
          size={14}
          className={`absolute left-3 pointer-events-none z-10 ${
            as === "textarea" ? "top-3" : "top-1/2 -translate-y-1/2"
          }`}
          style={{ color: "var(--cv-neutral-mid)" }}
        />
        <Tag
          id={id}
          name={name}
          className={`qp-field w-full rounded-lg pl-9 py-2 text-[13px] outline-none transition ${
            isSelect ? "appearance-none pr-8 disabled:opacity-50" : "pr-3"
          } ${as === "textarea" ? "resize-none" : ""}`}
          {...props}
        >
          {children}
        </Tag>
        {isSelect && (
          <span
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[10px]"
            style={{ color: "var(--cv-neutral-mid)" }}
          >
            ▼
          </span>
        )}
      </div>
    </div>
  );
}

export default function QueryPopup() {
  const [showPopup, setShowPopup] = useState(false);

  /* Show once per session (flag is set only when the popup actually opens) */
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_KEY) === "true") return;

    const timer = setTimeout(() => {
      sessionStorage.setItem(SESSION_KEY, "true");
      setShowPopup(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  const handleClose = useCallback(() => setShowPopup(false), []);

  /* Close on Esc + lock background scroll while open */
  useEffect(() => {
    if (!showPopup) return;

    const onKey = (e) => e.key === "Escape" && handleClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [showPopup, handleClose]);

  if (!showPopup) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 overflow-y-auto"
      style={{
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(6px)",
      }}
      onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Share your query"
    >
      <div
        className="bg-white w-full max-w-3xl max-h-[92vh] rounded-2xl shadow-2xl flex flex-col md:flex-row relative overflow-hidden animate-slideUpMobile md:animate-fadeIn"
        style={{ border: "2px solid var(--cv-accent)" }}
      >
        {/* Close */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="qp-close cursor-pointer absolute top-2.5 right-2.5 z-[110] bg-white w-8 h-8 flex items-center justify-center rounded-full shadow-sm transition-colors"
        >
          <X size={16} />
        </button>

        {/* LEFT PANEL (desktop) */}
        <div
          className="hidden md:flex w-[38%] p-5 flex-col justify-between"
          style={{ background: "var(--cv-primary-light)" }}
        >
          <div>
            <CircleLogo className="mb-4 ml-1.5 mt-1.5" />

            <h2
              className="mt-4 text-[20px] leading-tight font-bold"
              style={{ color: "var(--cv-primary)" }}
            >
              Talk to Our
            </h2>
            <h2
              className="text-[20px] leading-tight font-bold"
              style={{ color: "var(--cv-accent)" }}
            >
              Career Advisor
            </h2>

            <p
              className="mt-2 text-[12px] leading-relaxed"
              style={{ color: "var(--cv-neutral-mid)" }}
            >
              Personalized guidance for courses, fees &amp; admissions.
            </p>
          </div>

          <div className="flex justify-center items-end mt-3">
            <Image
              src="/images/inquiry.png"
              alt="Counselling"
              width={165}
              height={165}
              className="object-contain"
            />
          </div>
        </div>

        {/* RIGHT PANEL (form) */}
        <div
          className="w-full md:w-[62%] bg-white p-4 md:p-5 overflow-y-auto"
          style={{ color: "var(--cv-neutral-dark)" }}
        >
          <div className="flex md:hidden justify-center mb-3">
            <CircleLogo />
          </div>

          <h3
            className="text-[18px] md:text-[20px] font-bold"
            style={{ color: "var(--cv-primary)" }}
          >
            Share your query
          </h3>
          <p
            className="text-[12px] mt-0.5 mb-3.5"
            style={{ color: "var(--cv-neutral-mid)" }}
          >
            Fill in your details and we will get back to you.
          </p>

          <EnquiryForm source="query-popup" compact onSuccess={() => setTimeout(handleClose, 1500)} />
        </div>
      </div>

      <style jsx global>{`
        .qp-field {
          border: 1.5px solid var(--cv-neutral-border);
          border-left: 4px solid var(--cv-primary);
          border-radius: 10px;
          color: var(--cv-neutral-dark);
          background: #fff;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
        }
        .qp-field::placeholder {
          color: #9ca3af;
          font-size: 12px;
        }
        .qp-field:hover:not(:disabled) {
          border-color: var(--cv-accent);
          border-left-color: var(--cv-accent);
        }
        .qp-field:focus {
          border-color: var(--cv-accent);
          border-left-color: var(--cv-accent);
          background: #fffaf5;
          box-shadow: 0 0 0 3px rgba(193, 83, 4, 0.15),
            0 2px 8px rgba(193, 83, 4, 0.12);
        }
        .qp-field:user-invalid {
          border-color: #dc2626;
          border-left-color: #dc2626;
          background: #fef2f2;
        }
        .qp-field:disabled {
          background: #f3f4f6;
          border-left-color: var(--cv-neutral-border);
        }
        .qp-close {
          border: 1px solid var(--cv-neutral-border);
          color: var(--cv-neutral-mid);
        }
        .qp-close:hover {
          color: var(--cv-accent);
          border-color: var(--cv-accent);
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes slideUpMobile {
          from {
            opacity: 0;
            transform: translateY(30%);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out forwards;
        }
        .animate-slideUpMobile {
          animation: slideUpMobile 0.4s ease-out forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-fadeIn,
          .animate-slideUpMobile {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}