"use client";
// Admin · create (/admin/career-tests/new) or edit one Career Finder test.
import { useParams } from "next/navigation";
import TestEditor from "@/features/career-finder/components/TestEditor.jsx";

export default function CareerTestEditPage() {
  const { id } = useParams();
  return <TestEditor key={id} id={id} />;
}
