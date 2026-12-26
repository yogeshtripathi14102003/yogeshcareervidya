import { organizationLd, websiteLd } from "@/lib/seo";
import { SITE } from "@/config/seo";
import JsonLd from "@/components/seo/JsonLd";
import localFont from "next/font/local";
import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import GtmRouteTracker from "@/components/analytics/GtmRouteTracker.jsx";

import "./globals.css";

import AutoLogout from "../app/components/AutoLogout.js";
import VisitorTracker from "@/app/components/VisitorTracker.jsx";
import CopyProtection from "./components/CopyProtection";
import ChatbotFloating from "./components/ChatbotFloating";
import FloatingButtons from "./components/FloatingButtons";
import PublicOnly from "@/components/layout/PublicOnly.jsx";

import { AuthProvider } from "@/context/AuthContext.jsx";
import { PreferencesProvider } from "@/context/PreferencesContext.jsx";
import { AuthDialogProvider } from "@/features/auth";
import { PREFERENCES_BOOT_SCRIPT } from "@/lib/i18n/index.js";
import QueryProvider from "@/providers/QueryProvider.jsx";
import { Toaster } from "sonner";

// Poppins ships with the site (src/app/fonts/poppins, Latin, SIL Open Font License), so the font is
// identical everywhere — no download from Google at build time or on a laptop that can't reach it.
const poppins = localFont({
    variable: "--font-poppins",
    display: "swap",
    src: [
        { path: "./fonts/poppins/Poppins-400.woff2", weight: "400", style: "normal" },
        { path: "./fonts/poppins/Poppins-500.woff2", weight: "500", style: "normal" },
        { path: "./fonts/poppins/Poppins-600.woff2", weight: "600", style: "normal" },
        { path: "./fonts/poppins/Poppins-700.woff2", weight: "700", style: "normal" },
        { path: "./fonts/poppins/Poppins-800.woff2", weight: "800", style: "normal" },
        { path: "./fonts/poppins/Poppins-900.woff2", weight: "900", style: "normal" },
    ],
});

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;
// Optional: load GA4 directly as well. Only set this if GA4 is NOT also added as a tag
// inside the GTM container, otherwise every page view is counted twice.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
// Google Search Console "HTML tag" verification. Accepts the code alone or the whole
// <meta name="google-site-verification" content="…"> tag pasted as-is.
const GSC_CODE = (process.env.NEXT_PUBLIC_GSC_VERIFICATION || "").replace(/^.*content=["']?([^"'\s>]+).*$/s, "$1").trim();

// Site-wide defaults only. Each page sets its own title, description and
// canonical through pageMetadata() / buildMetadata() in src/lib/seo.js; no
// canonical here, so a page can never inherit the homepage URL by mistake.
export const metadata = {
    metadataBase: new URL(SITE.url),
    applicationName: SITE.name,
    title: { default: SITE.defaultTitle, template: `%s | ${SITE.name}` },
    description: SITE.defaultDescription,
    openGraph: { siteName: SITE.name, locale: SITE.locale, type: "website", images: [SITE.ogImage] },
    twitter: { card: "summary_large_image", site: SITE.twitter, images: [SITE.ogImage] },
    icons: { icon: "/favicon.ico" },
    formatDetection: { telephone: false },
    ...(GSC_CODE && { verification: { google: GSC_CODE } }),
};

export const viewport = {
    themeColor: "#ffffff",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={poppins.variable} suppressHydrationWarning>
            <head>
                {/* Applies saved text size + language before first paint (no flash) */}
                <script dangerouslySetInnerHTML={{ __html: PREFERENCES_BOOT_SCRIPT }} />
            </head>
            <body className="antialiased">

                {/* Google Tag Manager */}
                {GTM_ID && (
                    <GoogleTagManager gtmId={GTM_ID} />
                )}
                {GA_ID && <GoogleAnalytics gaId={GA_ID} />}

                <JsonLd data={[organizationLd(), websiteLd()]} />

                <CopyProtection />

                {/* Existing Backend Analytics */}
                <VisitorTracker />

                <QueryProvider>
                  <PreferencesProvider>
                    <AuthProvider>
                      <AuthDialogProvider>

                        <AutoLogout />

                        {(GTM_ID || GA_ID) && <GtmRouteTracker />}

                        <PublicOnly>
                          <FloatingButtons
                              whatsappNumber="919289716667"
                              callNumber="919289716667"
                              videoUrl="https://www.youtube.com/embed/VIDEO_ID"
                          />
                          <ChatbotFloating />
                        </PublicOnly>

                        {children}

                        <Toaster
                            richColors
                            position="top-right"
                            closeButton
                        />

                      </AuthDialogProvider>
                    </AuthProvider>
                  </PreferencesProvider>
                </QueryProvider>

            </body>
        </html>
    );
}
