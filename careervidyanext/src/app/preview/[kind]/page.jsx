"use client";
// /preview/course and /preview/university — renders the REAL public page with
// unsaved form data posted by the admin window (window.parent, same site only).
import { use, useEffect, useState } from "react";
import CourseDetailClient from "@/app/course/CourseDetailClient.jsx";
import UniversityDetail from "@/app/university/UniversityDetail.jsx";

export default function PreviewPage({ params }) {
  const { kind } = use(params);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || e.data?.type !== "cv-preview-data") return;
      setMsg(e.data);
    };
    window.addEventListener("message", onMessage);
    window.parent?.postMessage({ type: "cv-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!msg) return <div style={{ padding: 40, fontFamily: "sans-serif", color: "#64748b" }}>Loading preview…</div>;
  if (kind === "course") {
    // Header counts / top universities come from the universities picked in the form.
    const unis = (msg.data?.universities || []).map((u) => ({
      _id: u.universityId, name: u.name, slug: u.slug, image: u.universityImage || "",
      approvals: (u.approvals || []).map((x) => (typeof x === "string" ? x : x?.name)).filter(Boolean),
      rating: u.rating || 0, isTopRated: !!u.isTopRated, fees: { total: u.courseFees?.total || "" },
    }));
    return <CourseDetailClient course={msg.data} graph={msg.graph || { universities: unis, specializations: [] }} preview />;
  }
  if (kind === "university") return <UniversityDetail initialData={msg.data} graph={msg.graph || null} preview />;
  return <div style={{ padding: 40 }}>Unknown preview</div>;
}
