"use client";
// Sends an enquiry. Every enquiry form on the site goes through this hook.
import { useApiMutation } from "@/hooks";
import { enquiryService } from "@/services";
import { getAuthSource, trackEvent } from "@/lib/analytics.js";
import { gtm } from "@/lib/gtm.js";

export function useEnquiry({ source = "website", onSuccess } = {}) {
  return useApiMutation((values) => enquiryService.submit({ ...values, mobile: values.mobile, source: getAuthSource() }), {
    success: "Thank you! Our counsellor will contact you shortly.",
    onSuccess: (data, values) => {
      trackEvent("custom", { name: "enquiry_submit", source });
      gtm.lead(`enquiry_${source}`);
      onSuccess?.(data, values);
    },
  });
}
