"use client";
// Google Tag Manager / GA4 events. Every event is pushed to window.dataLayer
// in the shape GTM expects ({ event: "sign_up", ... }), so a GTM trigger of
// type "Custom Event" with the same name can forward it to GA4. When a GA4 ID
// is also loaded directly (NEXT_PUBLIC_GA_ID), the same event goes to GA4 via gtag.
//
// Events sent by the site (use these names in GTM):
//   page_view       every page, including in-app navigation (page_path, page_title, page_location)
//   sign_up         successful registration (method, via, page)
//   login           successful login (method, via, page)
//   generate_lead   enquiry / callback form sent (form_name, page)
//   click_call, click_whatsapp, apply_click
//
// Never put personal data (name, email, phone) in these events.

const isBrowser = () => typeof window !== "undefined";

export function gtmEvent(event, params = {}) {
  if (!isBrowser()) return;
  const page = window.location.pathname;
  const payload = { page_path: page, ...params };
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...payload });
  if (typeof window.gtag === "function" && event !== "page_view") window.gtag("event", event, payload);
}

/** Virtual page view for client-side navigation (Next.js doesn't reload the page). */
export function gtmPageView(url) {
  if (!isBrowser()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "page_view",
    page_path: url,
    page_location: window.location.href,
    page_title: document.title,
  });
}

/** Logged-in state for GA4 reports (an internal id, never personal details). */
export function gtmSetUser(user) {
  if (!isBrowser()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: "user_state", user_id: user?._id || undefined, user_type: user ? user.role || "user" : "guest" });
}

export const gtm = {
  signUp: (via) => gtmEvent("sign_up", { method: "otp", via }),
  login: (via) => gtmEvent("login", { method: "otp", via }),
  lead: (formName) => gtmEvent("generate_lead", { form_name: formName }),
  call: () => gtmEvent("click_call", { button_name: "call_now" }),
  whatsapp: () => gtmEvent("click_whatsapp", { button_name: "whatsapp" }),
  apply: (where) => gtmEvent("apply_click", { location: where }),
};
