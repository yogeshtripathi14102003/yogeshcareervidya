"use client";

import { sendGTMEvent } from "@next/third-parties/google";

export const gtm = {
    track: (event, params = {}) => {
        if (typeof window === "undefined") return;

        sendGTMEvent({
            event,
            ...params,
        });
    },

    callClick: () => {
        gtm.track("click_call", {
            button_name: "call_now",
        });
    },

    whatsappClick: () => {
        gtm.track("click_whatsapp", {
            button_name: "whatsapp",
        });
    },

    counsellingClick: (courseName = "general") => {
        gtm.track("click_get_counselling", {
            course_name: courseName,
        });
    },

    leadCreated: (formName) => {
        gtm.track("generate_lead", {
            form_name: formName,
        });
    },
};