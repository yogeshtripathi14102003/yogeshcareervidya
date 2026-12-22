"use client";
// "Referral & Admission": record a new admission (with referral name).
import { PageHeader, Panel } from "@/components/dashboard";
import { AdmissionForm } from "@/features/counsellor-dashboard";

export default function CounsellorReferralPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Referral & Admission" subtitle="Record an admission. Fees fill in from the university fee table." />
      <Panel>
        <AdmissionForm withReferral />
      </Panel>
    </div>
  );
}
