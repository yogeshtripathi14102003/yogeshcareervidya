"use client";

import { useState } from "react";
import {
  CreditCard,
  Clock,
  Landmark,
  BadgeCheck,
  CheckCircle2,
  IndianRupee,
  ShieldCheck,
  Percent,
  Building2,
} from "lucide-react";
import { cleanHtml } from "@/lib/cleanHtml.js";

import { useAuth } from "@/context/AuthContext.jsx";
import { useApplyAction } from "@/features/auth";

export default function EmiOptions({ data }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const { isLoading: authLoading } = useAuth();
  const apply = useApplyAction();

  const emi = data?.emiOptions || {};

  const heading = emi.heading || "EMI & Education Loan Support";
  const subHeading = emi.subHeading || "";
  const description = emi.description || "";
  const lendersCount = emi.lendersCount || "";
  const approvalTime = emi.approvalTime || "";
  const noBankVisit = emi.noBankVisit === true;
  const emiStartingFrom = emi.emiStartingFrom || "";
  const points = Array.isArray(emi.points) ? emi.points : [];
  const partners = Array.isArray(emi.partners) ? emi.partners : [];

  const hasContent =
    heading ||
    description ||
    lendersCount ||
    approvalTime ||
    emiStartingFrom ||
    points.length > 0 ||
    partners.length > 0;

  const openActionPopup = () => apply();

  if (!hasContent) return null;

  const highlightCards = [
    lendersCount && {
      icon: Landmark,
      label: "Lenders",
      value: lendersCount,
    },
    approvalTime && {
      icon: Clock,
      label: "Approval Time",
      value: approvalTime,
    },
    emiStartingFrom && {
      icon: IndianRupee,
      label: "EMI Starting From",
      value: emiStartingFrom,
    },
    noBankVisit && {
      icon: ShieldCheck,
      label: "No Bank Visit",
      value: "100% Online Process",
    },
  ].filter(Boolean);

  return (
    <>
      <section
        className="rounded-2xl overflow-hidden shadow-sm"
        style={{
          background: "#fff",
          border: "1px solid var(--cv-neutral-border)",
        }}
      >
        {/* ═══════════════════════════════════════════
            HEADER — Solid Navy
        ═══════════════════════════════════════════ */}
        <div
          className="px-6 md:px-8 py-5"
          style={{ background: "var(--cv-primary)" }}
        >
          <div>
            <h2
              className="text-xl md:text-2xl font-bold"
              style={{ color: "#ffffff" }}
            >
              {heading}
            </h2>
            {subHeading && (
              <p
                className="text-sm mt-1"
                style={{ color: "rgba(255,255,255,0.85)" }}
              >
                {subHeading}
              </p>
            )}
          </div>
        </div>

        {/* ═══════════════════════════════════════════
            BODY
        ═══════════════════════════════════════════ */}
        <div className="p-6 md:p-8">
          {/* Description */}
          {description && (
            <div
              className="rich-content text-sm leading-relaxed mb-6"
              style={{ color: "var(--cv-neutral-mid)" }}
              dangerouslySetInnerHTML={{
                __html: cleanHtml(description),
              }}
            />
          )}

          {/* Highlight Cards */}
          {highlightCards.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {highlightCards.map((card, index) => {
                const Icon = card.icon;
                return (
                  <div
                    key={index}
                    className="rounded-xl p-4 shadow-sm transition-all hover:shadow-md"
                    style={{
                      background: "#fff",
                      border: "1px solid var(--cv-neutral-border)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = "var(--cv-primary)";
                      e.currentTarget.style.boxShadow =
                        "0 8px 20px rgba(30, 58, 138, 0.12)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor =
                        "var(--cv-neutral-border)";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center mb-2"
                      style={{
                        background: "var(--cv-primary-light)",
                        color: "var(--cv-primary)",
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    <p
                      className="text-[10px] uppercase font-bold tracking-wide"
                      style={{ color: "var(--cv-neutral-mid)" }}
                    >
                      {card.label}
                    </p>
                    <p
                      className="text-sm font-bold mt-0.5"
                      style={{ color: "var(--cv-neutral-dark)" }}
                    >
                      {card.value}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Partners */}
          {partners.length > 0 && (
            <div className="mb-6">
              <h3
                className="flex items-center gap-2 text-sm font-bold mb-3"
                style={{ color: "var(--cv-primary)" }}
              >
                <Building2 size={16} />
                Our Loan Partners
              </h3>
              <div className="flex flex-wrap gap-2">
                {partners.map((partner, index) => (
                  <span
                    key={index}
                    className="px-4 py-1.5 text-xs font-semibold rounded-full transition-all"
                    style={{
                      background: "var(--cv-primary-light)",
                      border: "1px solid var(--cv-primary-light)",
                      color: "var(--cv-primary)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = "var(--cv-primary)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor =
                        "var(--cv-primary-light)";
                    }}
                  >
                    {partner}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Points */}
          {points.length > 0 && (
            <div>
              <h3
                className="flex items-center gap-2 text-sm font-bold mb-3"
                style={{ color: "var(--cv-primary)" }}
              >
                <BadgeCheck size={16} />
                Key Benefits
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {points.map((point, index) => {
                  const isHovered = hoveredIndex === index;
                  return (
                    <div
                      key={index}
                      onMouseEnter={() => setHoveredIndex(index)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      className="flex items-start gap-3 p-4 rounded-xl transition-all duration-200"
                      style={{
                        background: "#fff",
                        border: `1px solid ${
                          isHovered
                            ? "var(--cv-primary)"
                            : "var(--cv-neutral-border)"
                        }`,
                        boxShadow: isHovered
                          ? "0 8px 20px rgba(30, 58, 138, 0.12)"
                          : "none",
                      }}
                    >
                      <div
                        className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center"
                        style={{
                          background: "var(--cv-primary-light)",
                          color: "var(--cv-primary)",
                        }}
                      >
                        <CheckCircle2 size={14} />
                      </div>
                      <p
                        className="text-sm leading-relaxed flex-1"
                        style={{ color: "var(--cv-neutral-dark)" }}
                      >
                        {point}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════
              CTA Buttons — Global CSS
          ═══════════════════════════════════════════ */}
          <div className="mt-6 flex flex-wrap gap-3">
            {/* Primary CTA — Orange Gradient (cv-btn-cta) */}
            <button
              onClick={() => openActionPopup("apply")}
              disabled={authLoading}
              className="cv-btn-cta cursor-pointer flex items-center gap-2 px-5 py-2.5 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <CreditCard size={16} />
              Check EMI Options
            </button>

            {/* Secondary CTA — Navy Outline */}
            <button
              onClick={() => openActionPopup("apply")}
              disabled={authLoading}
              className="cursor-pointer flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                background: "#fff",
                border: "1px solid var(--cv-primary)",
                color: "var(--cv-primary)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--cv-primary-light)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "#fff";
              }}
            >
              <Percent size={16} />
              Apply for Loan
            </button>
          </div>
        </div>
      </section>
    </>
  );
}