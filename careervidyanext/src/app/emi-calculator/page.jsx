import { Suspense } from "react";
import { pageMetadata } from "@/lib/seo";
import EmiRoiCalculator from "@/features/calculators/components/EmiRoiCalculator.jsx";

// Course EMI & ROI calculator: fees and duration come from the catalog.
export const metadata = pageMetadata("/emi-calculator");

export default function EmiCalculatorPage() {
  return (
    <Suspense fallback={<main className="min-h-[70vh]" />}>
      <EmiRoiCalculator />
    </Suspense>
  );
}
