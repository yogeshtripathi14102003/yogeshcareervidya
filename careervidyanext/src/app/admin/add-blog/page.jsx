"use client";
// New blog, or ?edit=<id> to edit one: the same full editor for both.
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import BlogForm from "@/features/blog/components/BlogForm.jsx";

function BlogFormPage() {
  const editId = useSearchParams().get("edit");
  return <BlogForm key={editId || "new"} editId={editId} />;
}

export default function AddBlogPage() {
  return (
    <Suspense fallback={null}>
      <BlogFormPage />
    </Suspense>
  );
}
