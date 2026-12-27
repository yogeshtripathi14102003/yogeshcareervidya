"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Phone, Mail } from "lucide-react";

import ContactBanner from "../components/ContactBanner";

import Getintuch from "../components/getintuch";
import Header from "@/app/layout/Header.jsx";
import Footer from "@/app/layout/Footer.jsx";

export default function ContactUs() {

  return (
    <>
      <Header />

      {/* =========================================================
          HERO SECTION
      ========================================================= */}
      <section className="relative w-full overflow-hidden">

        {/* Mobile image */}
        <div className="block md:hidden relative w-full">
          <Image
            src="/images/contact1.jpeg"
            alt="Contact CareerVidya for courses, university admissions and career guidance"
            width={1600}
            height={731}
            priority
            sizes="100vw"
            className="w-full h-auto object-contain"
          />
        </div>

        {/* Desktop/Tablet image */}
        <div className="hidden md:block relative w-full">
          <Image
            src="/images/contact3.jpeg"
            alt="Contact CareerVidya for courses, university admissions and career guidance"
            width={1600}
            height={424}
            priority
            sizes="100vw"
            className="w-full h-auto object-contain"
          />
        </div>

        {/* Text readability gradient */}

        {/* Hero Content */}
      </section>

      {/* =========================================================
          MAIN CONTENT
      ========================================================= */}
      <main className="bg-gray-50">

        {/* INTRODUCTION */}
        <section
          aria-labelledby="contact-intro"
          className="py-12 md:py-14 px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-4xl mx-auto text-center">
            <h2
              id="contact-intro"
              className="text-3xl md:text-4xl font-bold text-[#05347f] mb-4"
            >
              Let’s Start a Conversation
            </h2>

            <p className="text-gray-600 text-base md:text-lg leading-relaxed max-w-3xl mx-auto">
              Our team is here to answer your questions and help you make
              informed decisions about your education and career.
            </p>
          </div>
        </section>

        {/* CONTACT INFORMATION */}
        <section
          aria-labelledby="contact-information"
          className="px-4 sm:px-6 lg:px-8 pb-14 md:pb-16"
        >
          <div className="max-w-6xl mx-auto">

            <h2 id="contact-information" className="sr-only">
              CareerVidya Contact Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">

              <ContactCard
                icon={<MapPin size={34} aria-hidden="true" />}
                title="Visit Us"
                text="H-160, Sector 63, H Block, BSI Building, Ground Floor, Office No. 7, Noida, Uttar Pradesh - 201305"
                link="https://maps.google.com/?cid=3481723661691813782"
                linkText="View on Google Maps →"
              />

              <ContactCard
                icon={<Phone size={34} aria-hidden="true" />}
                title="Call Us"
                text="Have questions about courses, admissions, or career guidance? Speak directly with our support team."
                link="tel:+919289716667"
                linkText="+91 9289716667"
              />

              <ContactCard
                icon={<Mail size={34} aria-hidden="true" />}
                title="Email Us"
                text="Have a question or partnership enquiry? Send us an email and our team will get back to you."
                link="mailto:hr@careervidya.in"
                linkText="hr@careervidya.in"
              />

            </div>
          </div>
        </section>

        {/* =======================================================
            GOOGLE MAP
        ======================================================= */}
        <section
          aria-labelledby="office-location"
          className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 md:pb-16"
        >
          <div className="text-center mb-6">
            <h2
              id="office-location"
              className="text-2xl md:text-3xl font-bold text-[#05347f] mb-2"
            >
              Our Office Location
            </h2>

            <p className="text-gray-600">
              Visit our CareerVidya office in Sector 63, Noida.
            </p>
          </div>

          <div className="w-full h-[300px] sm:h-[350px] md:h-[450px] rounded-2xl overflow-hidden shadow-md bg-gray-200">
            <iframe
              title="CareerVidya office location in Sector 63, Noida"
              src="https://www.google.com/maps?q=28.6251888,77.3777653&z=18&output=embed"
              className="w-full h-full border-0 block"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </section>

        {/* CONTACT BANNER */}
        <ContactBanner />

        {/* CONTACT FORM */}
        <Getintuch />

      </main>

      <Footer />
    </>
  );
}

/* ===============================================================
   CONTACT CARD
=============================================================== */

function ContactCard({ icon, title, text, link, linkText }) {
  return (
    <article className="group bg-white rounded-2xl border border-blue-50 shadow-md p-7 md:p-8 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">

      <div
        className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-[#FF6600] to-[#0056A4] text-white mb-5 transition-transform duration-300 group-hover:scale-105"
        aria-hidden="true"
      >
        {icon}
      </div>

      <h3 className="text-xl font-bold text-[#0056A4] mb-3">
        {title}
      </h3>

      <p className="text-gray-700 leading-relaxed mb-5">
        {text}
      </p>

      <Link
        href={link}
        className="inline-block text-[#FF6600] font-bold hover:underline focus:outline-none focus:ring-2 focus:ring-[#FF6600] focus:ring-offset-2 rounded"
      >
        {linkText}
      </Link>

    </article>
  );
}