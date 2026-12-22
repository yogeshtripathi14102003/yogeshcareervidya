// /search?q=…&type=…&domain=… — one search over courses, universities,
// specializations, articles and domains (backend: /api/v1/catalog/search).
import { Suspense } from "react";
import SearchResults from "./SearchResults.jsx";

export default function Page() {
  return (
    <Suspense fallback={<main className="mx-auto min-h-[60vh] w-full max-w-[1400px] px-5 py-10 lg:w-[90%]" />}>
      <SearchResults />
    </Suspense>
  );
}
